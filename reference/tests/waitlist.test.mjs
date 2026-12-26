import test from "node:test";
import assert from "node:assert/strict";
import SEED from "../js/seed.js";
import { buildSlots, makeSlotKey, slotStatus } from "../js/slots.js";
import { bookAppointment, refundAppointment } from "../js/appointments.js";
import {
  joinWaitlist, cancelWaitlist, promoteWaitlistForSlot, waitlistPosition, waitingQueue,
  waitlistEstimate, refundAndPromote,
} from "../js/waitlist.js";
import { emptyState } from "../js/storage.js";

const doctors = SEED.doctors.doctors;
const params = SEED.rule_params;
const NOW = new Date(2026, 11, 26, 9, 0); // 2026-12-26 周六 09:00
const slots = buildSlots(doctors, params, NOW);
const ctx = { slots, params, now: NOW };
const K = (doc, date, half, seq) => makeSlotKey(doc, date, half, seq);
const base = () => emptyState(SEED);

/** 用 8 位就诊人把 D001 12-28 上午 8 个号源全部占满，返回 {state, appts}。 */
function fillHalfday() {
  let st = base();
  for (let i = 0; i < 8; i += 1) {
    const pid = `PX0${i + 1}`;
    st.patients.push({ id: pid, name: `占位患者${i + 1}`, id_card: "610113198603120018", phone: "13900000000" });
    const r = bookAppointment(st, { patientId: pid, slotKey: K("D001", "2026-12-28", "am", i + 1) }, ctx);
    assert.equal(r.ok, true, `占位 ${i + 1} 应成功`);
    st = r.state;
  }
  return st;
}

test("候补准入：半天未满返回 WAITLIST_NOT_FULL；停诊半天返回 SLOT_SUSPENDED；不存在就诊人/号源有对应错误码", () => {
  const st = base();
  const notFull = joinWaitlist(st, { patientId: "P001", doctorId: "D001", date: "2026-12-28", half: "am" }, ctx);
  assert.equal(notFull.ok, false);
  assert.equal(notFull.code, "WAITLIST_NOT_FULL");

  const susp = joinWaitlist(st, { patientId: "P001", doctorId: "D006", date: "2026-12-29", half: "pm" }, ctx);
  assert.equal(susp.code, "SLOT_SUSPENDED");

  const noDoc = joinWaitlist(st, { patientId: "P001", doctorId: "D001", date: "2026-12-27", half: "am" }, ctx);
  assert.equal(noDoc.code, "SLOT_NOT_FOUND");

  const noPatient = joinWaitlist(st, { patientId: "P999", doctorId: "D001", date: "2026-12-28", half: "am" }, ctx);
  assert.equal(noPatient.code, "PATIENT_NOT_FOUND");
});

test("半天满号后可加入候补：同患者同医生限 1 条（WAITLIST_DUPLICATE），位次按提交顺序", () => {
  let st = fillHalfday();
  const j1 = joinWaitlist(st, { patientId: "P001", doctorId: "D001", date: "2026-12-28", half: "am" }, ctx);
  assert.equal(j1.ok, true);
  assert.equal(j1.entry.id, "W0001");
  assert.equal(j1.entry.status, "waiting");
  st = j1.state;
  const j2 = joinWaitlist(st, { patientId: "P002", doctorId: "D001", date: "2026-12-28", half: "am" }, ctx);
  assert.equal(j2.ok, true);
  assert.equal(j2.entry.id, "W0002");
  st = j2.state;
  const dup = joinWaitlist(st, { patientId: "P001", doctorId: "D001", date: "2026-12-28", half: "am" }, ctx);
  assert.equal(dup.ok, false);
  assert.equal(dup.code, "WAITLIST_DUPLICATE");
  assert.equal(dup.conflicts[0].waitlistId, "W0001");

  assert.equal(waitlistPosition(st, "W0001"), 1);
  assert.equal(waitlistPosition(st, "W0002"), 2);
  assert.deepEqual(waitingQueue(st, "D001", "2026-12-28", "am").map((w) => w.id), ["W0001", "W0002"]);
  assert.equal(waitlistEstimate(1, params), "24 小时内");
  assert.equal(waitlistEstimate(2, params), "24 小时内");
  assert.equal(waitlistEstimate(3, params), "3 天内");
  assert.equal(waitlistEstimate(5, params), "3 天内");
  assert.equal(waitlistEstimate(6, params), "7 天内");
});

test("退号触发队首自动补位：生成 waitlist 来源预约单、队首出队、第二位升为第 1 位", () => {
  let st = fillHalfday();
  st = joinWaitlist(st, { patientId: "P001", doctorId: "D001", date: "2026-12-28", half: "am" }, ctx).state;
  st = joinWaitlist(st, { patientId: "P002", doctorId: "D001", date: "2026-12-28", half: "am" }, ctx).state;

  // 找到占用 D001 12-28 am-03 的预约并退号
  const holder = st.appointments.find((a) => a.slotKey === K("D001", "2026-12-28", "am", 3));
  assert.ok(holder);
  const r = refundAppointment(st, holder.id, ctx);
  assert.equal(r.ok, true);
  assert.equal(r.released, K("D001", "2026-12-28", "am", 3));

  const p = promoteWaitlistForSlot(r.state, r.released, ctx);
  assert.equal(p.promoted.length, 1);
  assert.equal(p.promoted[0].waitlistId, "W0001");
  const appt = p.promoted[0].appointment;
  assert.equal(appt.patientId, "P001");
  assert.equal(appt.source, "waitlist");
  assert.equal(appt.slotKey, K("D001", "2026-12-28", "am", 3));
  assert.equal(appt.status, "booked");
  assert.match(appt.no, /^YY20261226\d{4}$/);

  const w1 = p.state.waitlist.find((w) => w.id === "W0001");
  assert.equal(w1.status, "promoted");
  assert.equal(w1.apptId, appt.id);
  assert.equal(slotStatus(slots.find((s) => s.key === r.released), p.state, NOW, params), "full");
  assert.equal(waitlistPosition(p.state, "W0002"), 1);
  assert.equal(waitlistPosition(p.state, "W0001"), 0);
});

test("队首不满足预约规则（同号序时刻冲突）→ 标记 dropped 并顺延下一位", () => {
  // 构造：先让 P001 / P002 依次候补，再让 P001 另约骨科 12-28 08:00（与待释放的心内科 08:00 同一时段）
  const st0 = fillHalfday();
  let s2 = joinWaitlist(st0, { patientId: "P001", doctorId: "D001", date: "2026-12-28", half: "am" }, ctx).state;
  s2 = joinWaitlist(s2, { patientId: "P002", doctorId: "D001", date: "2026-12-28", half: "am" }, ctx).state;
  const extra = bookAppointment(s2, { patientId: "P001", slotKey: K("D013", "2026-12-28", "am", 1) }, ctx);
  assert.equal(extra.ok, true, `P001 另约骨科 08:00 应成功：${extra.code || ""}`);
  s2 = extra.state;

  const holder = s2.appointments.find((a) => a.slotKey === K("D001", "2026-12-28", "am", 1));
  const r = refundAppointment(s2, holder.id, ctx);
  assert.equal(r.ok, true);
  const p = promoteWaitlistForSlot(r.state, r.released, ctx);

  assert.equal(p.promoted.length, 1);
  assert.equal(p.promoted[0].appointment.patientId, "P002");
  const w1 = p.state.waitlist.find((w) => w.id === "W0001");
  assert.equal(w1.status, "dropped");
  assert.match(w1.note, /^SAME_SLOT：/);
  assert.equal(p.state.waitlist.find((w) => w.id === "W0002").status, "promoted");
});

test("取消候补释放位次；已取消不可再取消；一个号源只补位 1 人（未释放后不再补位）", () => {
  let st = fillHalfday();
  st = joinWaitlist(st, { patientId: "P001", doctorId: "D001", date: "2026-12-28", half: "am" }, ctx).state;
  st = joinWaitlist(st, { patientId: "P002", doctorId: "D001", date: "2026-12-28", half: "am" }, ctx).state;

  const c = cancelWaitlist(st, "W0001", ctx);
  assert.equal(c.ok, true);
  assert.equal(c.entry.status, "cancelled");
  assert.equal(c.entry.resolvedAt, NOW.toISOString());
  assert.equal(waitlistPosition(c.state, "W0001"), 0);
  assert.equal(waitlistPosition(c.state, "W0002"), 1);
  assert.equal(cancelWaitlist(c.state, "W0001", ctx).code, "WAITLIST_NOT_WAITING");
  assert.equal(cancelWaitlist(c.state, "W9999", ctx).code, "WAITLIST_NOT_FOUND");

  // 退掉一个号源 → 队首 P002 补位成功；同一号源再次 promote（已满）不再补位
  const holder = c.state.appointments.find((a) => a.slotKey === K("D001", "2026-12-28", "am", 5));
  const first = refundAndPromote(c.state, holder.id, ctx);
  assert.equal(first.ok, true);
  assert.equal(first.promoted.length, 1);
  assert.equal(first.promoted[0].appointment.patientId, "P002");
  const again = promoteWaitlistForSlot(first.state, K("D001", "2026-12-28", "am", 5), ctx);
  assert.equal(again.promoted.length, 0);
});
