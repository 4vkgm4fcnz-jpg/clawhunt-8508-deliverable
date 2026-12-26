import test from "node:test";
import assert from "node:assert/strict";
import SEED from "../js/seed.js";
import { buildSlots, makeSlotKey, findSlot } from "../js/slots.js";
import {
  checkBooking, validatePatient, recentRefundCount, isLimited, ERROR_TEXT,
} from "../js/rules.js";
import { bookAppointment } from "../js/appointments.js";
import { emptyState } from "../js/storage.js";

const doctors = SEED.doctors.doctors;
const params = SEED.rule_params;
const NOW = new Date(2026, 11, 26, 9, 0); // 2026-12-26 周六 09:00
const slots = buildSlots(doctors, params, NOW);
const ctx = { slots, params, now: NOW };
const base = () => emptyState(SEED);

test("合法预约通过校验：{ok:true, code:'OK'} 且 conflicts 为空", () => {
  const r = checkBooking(base(), { patientId: "P001", slotKey: makeSlotKey("D001", "2026-12-28", "am", 1) }, ctx);
  assert.equal(r.ok, true);
  assert.equal(r.code, "OK");
  assert.deepEqual(r.conflicts, []);
});

test("同一时段（同一天 + 同一号序时刻）再约返回 SAME_SLOT，跨医生也命中", () => {
  const s1 = bookAppointment(base(), { patientId: "P001", slotKey: makeSlotKey("D001", "2026-12-28", "am", 1) }, ctx);
  assert.equal(s1.ok, true);
  // 同一医生同一号源：已满
  const r1 = checkBooking(s1.state, { patientId: "P001", slotKey: s1.appointment.slotKey }, ctx);
  assert.equal(r1.code, "SLOT_FULL");
  // 跨医生但同一时刻 08:00（D013 普通外科 12-28 上午 08:00）
  const r2 = checkBooking(s1.state, { patientId: "P001", slotKey: makeSlotKey("D013", "2026-12-28", "am", 1) }, ctx);
  assert.equal(r2.ok, false);
  assert.equal(r2.code, "SAME_SLOT");
  assert.equal(r2.conflicts.length, 1);
  assert.equal(r2.conflicts[0].no, s1.appointment.no);
  assert.equal(r2.message, ERROR_TEXT.SAME_SLOT);
});

test("同一亚科同日第 3 个有效预约返回 DEPT_DAILY_LIMIT；退号后释放名额", () => {
  let st = base();
  const a = bookAppointment(st, { patientId: "P001", slotKey: makeSlotKey("D001", "2026-12-28", "am", 1) }, ctx);
  assert.equal(a.ok, true);
  const b = bookAppointment(a.state, { patientId: "P001", slotKey: makeSlotKey("D001", "2026-12-28", "am", 2) }, ctx);
  assert.equal(b.ok, true);
  const c = checkBooking(b.state, { patientId: "P001", slotKey: makeSlotKey("D001", "2026-12-28", "am", 3) }, ctx);
  assert.equal(c.ok, false);
  assert.equal(c.code, "DEPT_DAILY_LIMIT");
  assert.equal(c.conflicts.length, 2);
  assert.equal(c.limit.max, 2);

  // 把第 1 个单改为已退号 → 有效预约只剩 1 个，可再约
  const refunded = JSON.parse(JSON.stringify(b.state));
  refunded.appointments[0].status = "refunded";
  refunded.appointments[0].refundedAt = NOW.toISOString();
  const again = checkBooking(refunded, { patientId: "P001", slotKey: makeSlotKey("D001", "2026-12-28", "am", 3) }, ctx);
  assert.equal(again.ok, true);
  // 不同亚科同日不受该上限约束
  const other = checkBooking(b.state, { patientId: "P001", slotKey: makeSlotKey("D013", "2026-12-28", "am", 3) }, ctx);
  assert.equal(other.ok, true);
});

test("近 30 天内退号满 3 次进入限约名单：未确认返回 LIMITED_CONFIRM_REQUIRED，确认后通过", () => {
  const st = base();
  for (let i = 1; i <= 3; i += 1) {
    st.appointments.push({
      id: `A000${i}`, no: `YY20261225000${i}`, patientId: "P002", status: "refunded",
      refundedAt: new Date(NOW.getTime() - i * 86400000).toISOString(),
    });
  }
  assert.equal(recentRefundCount(st, "P002", NOW, params), 3);
  assert.equal(isLimited(st, "P002", NOW, params), true);
  assert.equal(isLimited(st, "P001", NOW, params), false);

  const slotKey = makeSlotKey("D001", "2026-12-28", "am", 1);
  const blocked = checkBooking(st, { patientId: "P002", slotKey }, ctx);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, "LIMITED_CONFIRM_REQUIRED");
  assert.equal(blocked.limit.count, 3);
  assert.equal(blocked.limit.threshold, 3);

  const confirmed = checkBooking(st, { patientId: "P002", slotKey, confirmLimited: true }, ctx);
  assert.equal(confirmed.ok, true);
});

test("退号 2 次、或超出 30 天窗口的退号不计入限约", () => {
  const st = base();
  const mk = (id, daysAgo) => ({
    id, no: `YY${id}`, patientId: "P003", status: "refunded",
    refundedAt: new Date(NOW.getTime() - daysAgo * 86400000).toISOString(),
  });
  st.appointments.push(mk("A1", 1), mk("A2", 2), mk("A3", 31), mk("A4", 45));
  assert.equal(recentRefundCount(st, "P003", NOW, params), 2);
  assert.equal(isLimited(st, "P003", NOW, params), false);
  const ok = checkBooking(st, { patientId: "P003", slotKey: makeSlotKey("D001", "2026-12-28", "am", 1) }, ctx);
  assert.equal(ok.ok, true);
});

test("就诊人校验：姓名 / 身份证 / 手机号 / 重复身份证号", () => {
  const existing = SEED.patients.patients;
  assert.equal(validatePatient({ name: "陈", id_card: existing[0].id_card, phone: "13900010009" }, existing).code, "INVALID_NAME");
  assert.equal(validatePatient({ name: "测试人", id_card: "610113198603120019", phone: "13900010009" }, existing).code, "INVALID_IDCARD");
  assert.equal(validatePatient({ name: "测试人", id_card: existing[0].id_card, phone: "12345" }, existing).code, "INVALID_PHONE");
  assert.equal(validatePatient({ name: "陈砚舟", id_card: existing[0].id_card, phone: "13900010009" }, existing).code, "PATIENT_DUPLICATE");
  const good = validatePatient({ name: "新就诊人", id_card: existing[1].id_card.toLowerCase(), phone: "139-0001-0009" }, []);
  assert.equal(good.ok, true);
  assert.equal(good.patient.id_card, existing[1].id_card);
  assert.equal(good.patient.phone, "13900010009");
});

test("停诊 / 已过时 / 号源不存在 / 就诊人不存在 分别返回对应错误码", () => {
  const st = base();
  assert.equal(checkBooking(st, { patientId: "P999", slotKey: makeSlotKey("D001", "2026-12-28", "am", 1) }, ctx).code, "PATIENT_NOT_FOUND");
  assert.equal(checkBooking(st, { patientId: "P001", slotKey: "S-NOPE" }, ctx).code, "SLOT_NOT_FOUND");
  assert.equal(checkBooking(st, { patientId: "P001", slotKey: makeSlotKey("D006", "2026-12-29", "pm", 1) }, ctx).code, "SLOT_SUSPENDED");
  assert.equal(checkBooking(st, { patientId: "P001", slotKey: makeSlotKey("D003", "2026-12-26", "am", 1) }, ctx).code, "SLOT_EXPIRED");
  const good = findSlot(slots, makeSlotKey("D001", "2026-12-28", "am", 1));
  assert.ok(good);
});

test("错误码枚举不少于 8 种，且 ERROR_TEXT 与 rule_params.error_code_list 双向一致", () => {
  const list = params.error_code_list;
  assert.ok(list.length >= 8);
  assert.equal(list.length, Object.keys(ERROR_TEXT).length);
  for (const code of list) assert.ok(ERROR_TEXT[code], `缺文案：${code}`);
  for (const code of Object.keys(ERROR_TEXT)) assert.ok(list.includes(code), `枚举缺：${code}`);
});
