/**
 * 候补队列与自动补位（纯函数，零 DOM 依赖）。
 * 规则见 spec.md S4.1–S4.4。
 *
 * 粒度：候补针对「医生 + 日期 + 半天」；该半天 8 个号源全部已满时方可加入。
 * 队列：按提交时间 FIFO（createdAt 相同按候补号升序）。
 */

import { checkBooking, fail } from "./rules.js";
import { findSlot, slotStatus } from "./slots.js";
import {
  bookAppointment, cloneState, refundAppointment, rescheduleAppointment,
} from "./appointments.js";

/** 定位预估口径（S4.3）：位次 ≤2 → 24 小时内；≤5 → 3 天内；其余 → 7 天内。 */
export function waitlistEstimate(position, params) {
  const rule = params.waitlist_estimate_rules || { within24h_max_position: 2, within3d_max_position: 5 };
  if (position <= rule.within24h_max_position) return "24 小时内";
  if (position <= rule.within3d_max_position) return "3 天内";
  return "7 天内";
}

/** 某医生某日某半天的等待队列（FIFO）。 */
export function waitingQueue(state, doctorId, date, half) {
  return state.waitlist
    .filter((w) => w.status === "waiting" && w.doctorId === doctorId && w.date === date && w.half === half)
    .slice()
    .sort((a, b) => {
      if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
      return a.id < b.id ? -1 : 1;
    });
}

/** 候补位次（1 起）；非等待中返回 0。 */
export function waitlistPosition(state, entryId) {
  const e = state.waitlist.find((w) => w.id === entryId);
  if (!e || e.status !== "waiting") return 0;
  const q = waitingQueue(state, e.doctorId, e.date, e.half);
  return q.findIndex((w) => w.id === entryId) + 1;
}

/**
 * 加入候补（S4.1）。
 * @returns {{ok, code, message, conflicts, state, entry?}}
 */
export function joinWaitlist(state, input, ctx) {
  const { patientId, doctorId, date, half } = input || {};
  const patient = state.patients.find((p) => p.id === patientId);
  if (!patient) return { ...fail("PATIENT_NOT_FOUND"), state };

  const day = ctx.slots.filter((s) => s.doctorId === doctorId && s.date === date && s.half === half);
  if (day.length === 0) return { ...fail("SLOT_NOT_FOUND"), state };
  if (day.every((s) => s.suspended)) return { ...fail("SLOT_SUSPENDED"), state };

  const statuses = day.map((s) => slotStatus(s, state, ctx.now, ctx.params));
  if (statuses.every((st) => st === "expired")) return { ...fail("SLOT_EXPIRED"), state };
  if (statuses.some((st) => st === "available")) return { ...fail("WAITLIST_NOT_FULL"), state };

  const dup = state.waitlist.find(
    (w) => w.patientId === patientId && w.doctorId === doctorId && w.status === "waiting",
  );
  if (dup) {
    return {
      ...fail("WAITLIST_DUPLICATE", [{
        waitlistId: dup.id, doctorId: dup.doctorId, date: dup.date, half: dup.half, position: waitlistPosition(state, dup.id),
      }]),
      state,
    };
  }

  const conflict = state.appointments.find(
    (a) => a.patientId === patientId && a.status === "booked" && a.date === date && a.half === half,
  );
  if (conflict) {
    return {
      ...fail("WAITLIST_CONFLICT", [{ appointmentId: conflict.id, no: conflict.no }]),
      state,
    };
  }

  const next = cloneState(state);
  const seq = next.nextWaitlistSeq || 1;
  next.nextWaitlistSeq = seq + 1;
  const entry = {
    id: `W${String(seq).padStart(4, "0")}`,
    patientId,
    doctorId,
    subId: day[0].subId,
    majorId: day[0].majorId,
    date,
    half,
    status: "waiting",
    createdAt: ctx.now.toISOString(),
    resolvedAt: null,
    apptId: null,
    note: null,
  };
  next.waitlist.push(entry);
  return { ok: true, code: "OK", message: "已加入候补", conflicts: [], state: next, entry };
}

/** 取消候补（S4.4）。 */
export function cancelWaitlist(state, entryId, ctx) {
  const e = state.waitlist.find((w) => w.id === entryId);
  if (!e) return { ...fail("WAITLIST_NOT_FOUND"), state };
  if (e.status !== "waiting") return { ...fail("WAITLIST_NOT_WAITING"), state };
  const next = cloneState(state);
  const target = next.waitlist.find((w) => w.id === entryId);
  target.status = "cancelled";
  target.resolvedAt = ctx.now.toISOString();
  return { ok: true, code: "OK", message: "已取消候补", conflicts: [], state: next, entry: target };
}

/**
 * 号源释放后的自动补位（S4.2）：给该号源（医生+日期+半天）的队首补位。
 * - 补位预约来源记为 waitlist，预约单号照常发放；
 * - 队首不符合预约规则（如已有同时段预约、同科超限）→ 标记 dropped 并顺延下一位；
 * - 一个号源最多补位 1 人。
 * @returns {{state: object, promoted: Array<{waitlistId, appointment}>}}
 */
export function promoteWaitlistForSlot(state, slotKey, ctx) {
  let cur = state;
  const promoted = [];
  const slot = findSlot(ctx.slots, slotKey);
  if (!slot) return { state: cur, promoted };

  for (;;) {
    if (slotStatus(slot, cur, ctx.now, ctx.params) !== "available") break;
    const queue = waitingQueue(cur, slot.doctorId, slot.date, slot.half);
    if (queue.length === 0) break;
    const head = queue[0];

    const chk = checkBooking(cur, { patientId: head.patientId, slotKey, confirmLimited: true }, ctx);
    if (!chk.ok) {
      const nxt = cloneState(cur);
      const h = nxt.waitlist.find((w) => w.id === head.id);
      h.status = "dropped";
      h.resolvedAt = ctx.now.toISOString();
      h.note = `${chk.code}：${chk.message}`;
      cur = nxt;
      continue;
    }

    const booked = bookAppointment(cur, {
      patientId: head.patientId, slotKey, confirmLimited: true, source: "waitlist",
    }, ctx);
    if (!booked.ok) break;

    const nxt = booked.state;
    const h = nxt.waitlist.find((w) => w.id === head.id);
    h.status = "promoted";
    h.resolvedAt = ctx.now.toISOString();
    h.apptId = booked.appointment.id;
    h.note = null;
    cur = nxt;
    promoted.push({ waitlistId: head.id, appointment: booked.appointment });
    break;
  }
  return { state: cur, promoted };
}

/** 退号 + 自动补位（界面层使用的组合入口，S3.2 + S4.2）。 */
export function refundAndPromote(state, apptId, ctx, options = {}) {
  const r = refundAppointment(state, apptId, ctx, options);
  if (!r.ok) return { ...r, promoted: [] };
  const p = promoteWaitlistForSlot(r.state, r.released, ctx);
  return { ...r, state: p.state, promoted: p.promoted };
}

/** 改约 + 旧号释放后自动补位（S3.3 + S4.2）。 */
export function rescheduleAndPromote(state, apptId, toSlotKey, ctx) {
  const r = rescheduleAppointment(state, apptId, toSlotKey, ctx);
  if (!r.ok) return { ...r, promoted: [] };
  const p = promoteWaitlistForSlot(r.state, r.released, ctx);
  return { ...r, state: p.state, promoted: p.promoted };
}
