/**
 * 预约单生命周期（纯函数，零 DOM 依赖）。
 * 规则见 spec.md S3.1–S3.4。所有写操作先克隆状态、失败时返回原状态（不产生半成品）。
 */

import { checkBooking, fail } from "./rules.js";
import { WEEKDAY_KEYS, findSlot, parseIsoDate, suspensionFor } from "./slots.js";

/** 日期串 "YYYY-MM-DD" 的星期键（mon..sun）。 */
function weekdayOf(dateStr) {
  return WEEKDAY_KEYS[parseIsoDate(dateStr).getDay()];
}

export function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

/** 预约单号：「YY + YYYYMMDD + 4 位流水」，流水按「下单日」独立编号，从 0001 起、不回收。 */
export function appointmentNoFor(state, now) {
  const key = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const seq = (state.nextApptSeqByDate[key] || 0) + 1;
  return { key, seq, no: `YY${key}${String(seq).padStart(4, "0")}` };
}

/** 就诊开始时刻（本地时区）。 */
export function visitDateTime(appt) {
  const [y, m, d] = appt.date.split("-").map(Number);
  const [hh, mm] = appt.time.split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

/** 退号截止时刻：就诊日前 1 天 16:00。 */
export function refundCutoff(appt, params) {
  const d = parseIsoDate(appt.date);
  const [hh, mm] = params.refund_cutoff_time.split(":").map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - params.refund_cutoff_days_before, hh, mm, 0, 0);
}

/** 在退号窗口内（now < 截止时刻 才可退）。 */
export function canRefund(appt, now, params) {
  if (appt.status !== "booked") return false;
  return now.getTime() < refundCutoff(appt, params).getTime();
}

/** 展示态：pending（待就诊）/ completed（已完成）/ refunded（已退号）/ cancelled（已取消）。 */
export function deriveStatus(appt, now) {
  if (appt.status === "refunded") return "refunded";
  if (appt.status === "cancelled") return "cancelled";
  return now.getTime() >= visitDateTime(appt).getTime() ? "completed" : "pending";
}

/**
 * 提交预约（S3.1）。
 * @returns {{ok, code, message, conflicts, state, appointment?}}
 */
export function bookAppointment(state, input, ctx) {
  const chk = checkBooking(state, input, ctx);
  if (!chk.ok) return { ...chk, state };

  const slot = findSlot(ctx.slots, input.slotKey);
  const next = cloneState(state);
  const { key, seq, no } = appointmentNoFor(next, ctx.now);
  next.nextApptSeqByDate[key] = seq;
  const idSeq = next.nextApptIdSeq || 1;
  next.nextApptIdSeq = idSeq + 1;

  const appointment = {
    id: `A${String(idSeq).padStart(4, "0")}`,
    no,
    patientId: input.patientId,
    doctorId: slot.doctorId,
    doctorName: slot.doctorName,
    title: slot.title,
    subId: slot.subId,
    majorId: slot.majorId,
    slotKey: slot.key,
    date: slot.date,
    half: slot.half,
    seq: slot.seq,
    time: slot.time,
    kind: slot.kind,
    fee_yuan: slot.fee_yuan,
    status: "booked",
    source: input.source === "waitlist" ? "waitlist" : "self",
    createdAt: ctx.now.toISOString(),
    createdDate: key,
    refundedAt: null,
    refundReason: null,
    cancelledAt: null,
    cancelReason: null,
    rescheduledFrom: input.rescheduledFrom || null,
  };
  next.appointments.push(appointment);
  return { ok: true, code: "OK", message: "预约成功", conflicts: [], state: next, appointment };
}

/**
 * 退号（S3.2）：仅释放号源，不在此处做候补补位（补位见 waitlist.js）。
 */
export function refundAppointment(state, apptId, ctx, options = {}) {
  const appt = state.appointments.find((a) => a.id === apptId);
  if (!appt) return { ...fail("APPT_NOT_FOUND"), state };
  if (appt.status !== "booked") return { ...fail("APPT_NOT_ACTIVE"), state };
  if (ctx.now.getTime() >= refundCutoff(appt, ctx.params).getTime()) {
    return { ...fail("REFUND_WINDOW_CLOSED"), state, cutoff: refundCutoff(appt, ctx.params).toISOString() };
  }

  const next = cloneState(state);
  const target = next.appointments.find((a) => a.id === apptId);
  target.status = "refunded";
  target.refundedAt = ctx.now.toISOString();
  target.refundReason = options.reason || "患者退号";
  return { ok: true, code: "OK", message: "已退号", conflicts: [], state: next, released: appt.slotKey, appointment: target };
}

/**
 * 改约（S3.3）= 退旧 + 约新，整体原子：新号源校验失败则原状态原样返回。
 */
export function rescheduleAppointment(state, apptId, toSlotKey, ctx) {
  const appt = state.appointments.find((a) => a.id === apptId);
  if (!appt) return { ...fail("APPT_NOT_FOUND"), state };
  if (appt.status !== "booked") return { ...fail("APPT_NOT_ACTIVE"), state };
  if (toSlotKey === appt.slotKey) return { ...fail("CHANGE_SAME_SLOT"), state };
  if (ctx.now.getTime() >= refundCutoff(appt, ctx.params).getTime()) {
    return { ...fail("REFUND_WINDOW_CLOSED"), state, cutoff: refundCutoff(appt, ctx.params).toISOString() };
  }

  // 在副本上先把旧单置为已退（释放原号源、不计入冲突与同科上限），再校验新号源。
  const sim = cloneState(state);
  const oldSim = sim.appointments.find((a) => a.id === apptId);
  oldSim.status = "refunded";
  oldSim.refundedAt = ctx.now.toISOString();
  oldSim.refundReason = "改约";

  const chk = checkBooking(sim, { patientId: appt.patientId, slotKey: toSlotKey, confirmLimited: true }, ctx);
  if (!chk.ok) return { ...chk, state };

  const booked = bookAppointment(sim, {
    patientId: appt.patientId,
    slotKey: toSlotKey,
    confirmLimited: true,
    rescheduledFrom: appt.no,
  }, ctx);
  if (!booked.ok) return { ...booked, state };

  return {
    ok: true,
    code: "OK",
    message: "改约成功",
    conflicts: [],
    state: booked.state,
    appointment: booked.appointment,
    released: appt.slotKey,
    previous: appt.no,
  };
}

/**
 * 医生停诊时自动取消受影响的有效预约（S3.4 的「已取消」来源）。
 * 返回 {state, cancelled: string[]}。
 */
export function cancelBySuspension(state, params, now) {
  const next = cloneState(state);
  const cancelled = [];
  for (const a of next.appointments) {
    if (a.status !== "booked") continue;
    const wd = weekdayOf(a.date);
    const susp = suspensionFor(a.doctorId, wd, a.half, params);
    if (!susp) continue;
    a.status = "cancelled";
    a.cancelledAt = now.toISOString();
    a.cancelReason = `医生停诊（${susp.reason}），系统自动取消`;
    cancelled.push(a.id);
  }
  return { state: next, cancelled };
}
