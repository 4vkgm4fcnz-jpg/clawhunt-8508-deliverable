import test from "node:test";
import assert from "node:assert/strict";
import SEED from "../js/seed.js";
import { buildSlots, makeSlotKey, findSlot, slotStatus } from "../js/slots.js";
import {
  bookAppointment, refundAppointment, rescheduleAppointment, deriveStatus,
  refundCutoff, canRefund, cancelBySuspension, visitDateTime,
} from "../js/appointments.js";
import { emptyState } from "../js/storage.js";

const doctors = SEED.doctors.doctors;
const params = SEED.rule_params;
const NOW = new Date(2026, 11, 26, 9, 0); // 2026-12-26 周六 09:00
const slots = buildSlots(doctors, params, NOW);
const ctxAt = (now) => ({ slots, params, now });
const base = () => emptyState(SEED);
const K = (doc, date, half, seq) => makeSlotKey(doc, date, half, seq);

test("预约单号 = YY + 下单日 YYYYMMDD + 4 位流水，按日从 0001 递增", () => {
  const a = bookAppointment(base(), { patientId: "P001", slotKey: K("D001", "2026-12-28", "am", 1) }, ctxAt(NOW));
  assert.equal(a.ok, true);
  assert.equal(a.appointment.no, "YY202612260001");
  assert.equal(a.appointment.id, "A0001");
  const b = bookAppointment(a.state, { patientId: "P002", slotKey: K("D001", "2026-12-28", "am", 2) }, ctxAt(NOW));
  assert.equal(b.appointment.no, "YY202612260002");
  // 次日下单重新从 0001 起
  const nextDay = new Date(2026, 11, 28, 9, 0);
  const c = bookAppointment(b.state, { patientId: "P003", slotKey: K("D004", "2026-12-31", "am", 1) }, ctxAt(nextDay));
  assert.equal(c.ok, true, `跨日下单应成功：${c.code || ""}`);
  assert.equal(c.appointment.no, "YY202612280001");
});

test("预约单字段齐全：来源 self、状态 booked、医事服务费取自医生、号源变为 full", () => {
  const r = bookAppointment(base(), { patientId: "P001", slotKey: K("D001", "2026-12-28", "am", 1) }, ctxAt(NOW));
  const a = r.appointment;
  assert.equal(a.status, "booked");
  assert.equal(a.source, "self");
  assert.equal(a.doctorId, "D001");
  assert.equal(a.doctorName, "顾承岳");
  assert.equal(a.subId, "S101");
  assert.equal(a.majorId, "M1");
  assert.equal(a.title, "主任医师");
  assert.equal(a.fee_yuan, 50);
  assert.equal(a.amount_yuan, undefined);
  assert.equal(a.time, "08:00");
  assert.equal(a.seq, 1);
  assert.equal(a.rescheduledFrom, null);
  const slot = findSlot(slots, K("D001", "2026-12-28", "am", 1));
  assert.equal(slotStatus(slot, r.state, NOW, params), "full");
  assert.equal(r.state.appointments.length, 1);
  // 原状态未被修改（纯函数）
  assert.equal(base().appointments.length, 0);
});

test("退号成功：状态 refunded、记录退号时间，号源重新可约", () => {
  const a = bookAppointment(base(), { patientId: "P001", slotKey: K("D001", "2026-12-28", "am", 1) }, ctxAt(NOW));
  const r = refundAppointment(a.state, a.appointment.id, ctxAt(NOW));
  assert.equal(r.ok, true);
  assert.equal(r.released, K("D001", "2026-12-28", "am", 1));
  assert.equal(r.appointment.status, "refunded");
  assert.equal(r.appointment.refundReason, "患者退号");
  assert.equal(r.appointment.refundedAt, NOW.toISOString());
  const slot = findSlot(slots, r.released);
  assert.equal(slotStatus(slot, r.state, NOW, params), "available");
  // 已退号的单不可再退
  assert.equal(refundAppointment(r.state, a.appointment.id, ctxAt(NOW)).code, "APPT_NOT_ACTIVE");
  assert.equal(refundAppointment(r.state, "A9999", ctxAt(NOW)).code, "APPT_NOT_FOUND");
});

test("退号窗口：就诊日前 1 天 16:00 前可退，15:59 可退、16:00 整不可退", () => {
  const now0 = new Date(2026, 11, 26, 9, 0);
  const a = bookAppointment(base(), { patientId: "P001", slotKey: K("D001", "2026-12-28", "am", 1) }, ctxAt(now0));
  // 就诊日 12-28 → 截止 12-27 16:00
  assert.equal(refundCutoff(a.appointment, params).getTime(), new Date(2026, 11, 27, 16, 0).getTime());
  const okAt = new Date(2026, 11, 27, 15, 59);
  const lateAt = new Date(2026, 11, 27, 16, 0);
  assert.equal(canRefund(a.appointment, okAt, params), true);
  assert.equal(canRefund(a.appointment, lateAt, params), false);
  assert.equal(refundAppointment(a.state, a.appointment.id, ctxAt(okAt)).ok, true);
  const late = refundAppointment(a.state, a.appointment.id, ctxAt(lateAt));
  assert.equal(late.ok, false);
  assert.equal(late.code, "REFUND_WINDOW_CLOSED");
  assert.equal(late.state.appointments[0].status, "booked");
});

test("改约成功：旧单退号（原因「改约」）、新单生成并记录 rescheduledFrom，号源互换", () => {
  const a = bookAppointment(base(), { patientId: "P001", slotKey: K("D001", "2026-12-28", "am", 1) }, ctxAt(NOW));
  const r = rescheduleAppointment(a.state, a.appointment.id, K("D001", "2026-12-28", "pm", 1), ctxAt(NOW));
  assert.equal(r.ok, true);
  assert.equal(r.previous, "YY202612260001");
  assert.equal(r.released, K("D001", "2026-12-28", "am", 1));
  assert.equal(r.appointment.no, "YY202612260002");
  assert.equal(r.appointment.rescheduledFrom, "YY202612260001");
  assert.equal(r.appointment.time, "14:00");
  assert.equal(r.state.appointments.length, 2);
  const old = r.state.appointments[0];
  assert.equal(old.status, "refunded");
  assert.equal(old.refundReason, "改约");
  assert.equal(slotStatus(findSlot(slots, K("D001", "2026-12-28", "am", 1)), r.state, NOW, params), "available");
  assert.equal(slotStatus(findSlot(slots, K("D001", "2026-12-28", "pm", 1)), r.state, NOW, params), "full");
});

test("改约原子性：改到原号源返回 CHANGE_SAME_SLOT；目标已满返回 SLOT_FULL 且原状态不变", () => {
  const a = bookAppointment(base(), { patientId: "P001", slotKey: K("D001", "2026-12-28", "am", 1) }, ctxAt(NOW));
  const b = bookAppointment(a.state, { patientId: "P002", slotKey: K("D001", "2026-12-28", "pm", 1) }, ctxAt(NOW));
  const same = rescheduleAppointment(b.state, a.appointment.id, K("D001", "2026-12-28", "am", 1), ctxAt(NOW));
  assert.equal(same.code, "CHANGE_SAME_SLOT");
  const full = rescheduleAppointment(b.state, a.appointment.id, K("D001", "2026-12-28", "pm", 1), ctxAt(NOW));
  assert.equal(full.ok, false);
  assert.equal(full.code, "SLOT_FULL");
  // 回滚：原状态原样返回
  assert.equal(full.state, b.state);
  assert.equal(full.state.appointments.find((x) => x.id === a.appointment.id).status, "booked");
  assert.equal(full.state.appointments.length, 2);
  // 超过退号窗口的改约同样被拒
  const late = rescheduleAppointment(b.state, a.appointment.id, K("D001", "2026-12-28", "pm", 2), ctxAt(new Date(2026, 11, 27, 16, 30)));
  assert.equal(late.code, "REFUND_WINDOW_CLOSED");
});

test("状态派生与停诊取消：时刻前待就诊、时刻后已完成；停诊半天的预约置为已取消", () => {
  const a = bookAppointment(base(), { patientId: "P001", slotKey: K("D001", "2026-12-28", "am", 1) }, ctxAt(NOW));
  const appt = a.appointment;
  assert.equal(visitDateTime(appt).getTime(), new Date(2026, 11, 28, 8, 0).getTime());
  assert.equal(deriveStatus(appt, new Date(2026, 11, 28, 7, 59)), "pending");
  assert.equal(deriveStatus(appt, new Date(2026, 11, 28, 8, 0)), "completed");
  assert.equal(deriveStatus({ ...appt, status: "refunded" }, new Date(2026, 11, 28, 9, 0)), "refunded");

  // 伪造一张落在停诊半天的预约（D006 周二下午停诊），载入时应被系统自动取消
  const st = base();
  st.appointments.push({
    ...appt, id: "A0009", no: "YY202612260009", doctorId: "D006", slotKey: K("D006", "2026-12-29", "pm", 1),
    date: "2026-12-29", half: "pm", time: "14:00",
  });
  const res = cancelBySuspension(st, params, NOW);
  assert.deepEqual(res.cancelled, ["A0009"]);
  const c = res.state.appointments[0];
  assert.equal(c.status, "cancelled");
  assert.match(c.cancelReason, /医生停诊（进修学习）/);
  assert.equal(deriveStatus(c, NOW), "cancelled");
});
