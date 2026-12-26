import test from "node:test";
import assert from "node:assert/strict";
import SEED from "../js/seed.js";
import { buildSlots, makeSlotKey } from "../js/slots.js";
import { bookAppointment } from "../js/appointments.js";
import { computeStats, r2, rateOf } from "../js/stats.js";
import { emptyState } from "../js/storage.js";

const doctors = SEED.doctors.doctors;
const params = SEED.rule_params;
const NOW = new Date(2026, 11, 26, 9, 0); // 2026-12-26 周六 09:00
const slots = buildSlots(doctors, params, NOW);
const ctx = { slots, params, now: NOW };
const base = () => emptyState(SEED);
const K = (doc, date, half, seq) => makeSlotKey(doc, date, half, seq);

test("分母 = 全部号源 − 停诊号源：1536 / 32 / 1504，空状态各比率为 0.00", () => {
  const s = computeStats(base(), slots, SEED, NOW);
  assert.equal(s.totals.slots, 1536);
  assert.equal(s.totals.suspended, 32);
  assert.equal(s.totals.bookable, 1504);
  assert.equal(s.totals.booked, 0);
  assert.equal(s.totals.rate, 0);
  assert.equal(s.byMajor.length, 4);
  assert.equal(s.byTitle.length, 3);
  assert.equal(s.byHalf.length, 2);
  assert.deepEqual(s.byHalf.map((r) => [r.key, r.label, r.bookable]), [["am", "上午", 936], ["pm", "下午", 568]]);
  assert.deepEqual(s.byTitle.map((r) => [r.label, r.bookable]), [["主任医师", 368], ["副主任医师", 752], ["主治医师", 384]]);
  assert.deepEqual(s.byMajor.map((r) => [r.label, r.bookable]), [["内科", 376], ["外科", 376], ["妇儿", 376], ["医技", 376]]);
  for (const flag of Object.values(s.reconciled)) assert.equal(flag, true);
});

test("使用率保留 2 位小数（0–1），三类分组与总计逐项对账", () => {
  let st = base();
  const orders = [
    ["P001", K("D001", "2026-12-28", "am", 1)],
    ["P002", K("D001", "2026-12-28", "am", 2)],
    ["P003", K("D017", "2026-12-28", "am", 1)], // 主任医师 · 骨科
    ["P004", K("D034", "2026-12-28", "pm", 1)], // 副主任医师 · 儿科
    ["P005", K("D033", "2026-12-28", "pm", 1)], // 主任医师 · 儿科
    ["P006", K("D036", "2026-12-31", "pm", 1)], // 主治医师 · 儿科
    ["P001", K("D001", "2026-12-28", "pm", 1)], // P001 同日第二单（同科 2/2）
  ];
  for (const [pid, key] of orders) {
    const r = bookAppointment(st, { patientId: pid, slotKey: key }, ctx);
    assert.equal(r.ok, true, `${pid} ${key} 应预约成功：${r.code || ""}`);
    st = r.state;
  }
  const s = computeStats(st, slots, SEED, NOW);
  assert.equal(s.totals.booked, 7);
  assert.equal(s.totals.rate, r2(7 / 1504));
  assert.equal(typeof s.totals.rate, "number");
  assert.ok(s.totals.rate >= 0 && s.totals.rate <= 1);
  assert.equal(s.totals.rate.toFixed(2), "0.00");

  // 分组明细
  assert.deepEqual(s.byMajor.map((r) => r.booked), [3, 1, 3, 0]);
  assert.deepEqual(s.byTitle.map((r) => r.booked), [5, 1, 1]);
  assert.deepEqual(s.byHalf.map((r) => r.booked), [3, 4]);
  const sum = (rows, f) => rows.reduce((a, r) => a + r[f], 0);
  assert.equal(sum(s.byMajor, "booked"), s.totals.booked);
  assert.equal(sum(s.byTitle, "booked"), s.totals.booked);
  assert.equal(sum(s.byHalf, "booked"), s.totals.booked);
  assert.equal(sum(s.byMajor, "bookable"), s.totals.bookable);
  assert.equal(sum(s.byHalf, "bookable"), s.totals.bookable);
  for (const flag of Object.values(s.reconciled)) assert.equal(flag, true);
  // 每组 rate 均等于 r2(booked / bookable)
  for (const rows of [s.byMajor, s.byTitle, s.byHalf]) {
    for (const r of rows) assert.equal(r.rate, r.bookable ? r2(r.booked / r.bookable) : 0);
  }

  // 退号后已约数下降
  const appt = st.appointments[0];
  const refunded = JSON.parse(JSON.stringify(st));
  refunded.appointments[0].status = "refunded";
  refunded.appointments[0].refundedAt = NOW.toISOString();
  const s2 = computeStats(refunded, slots, SEED, NOW);
  assert.equal(s2.totals.booked, 6);
  assert.equal(s2.appts.refunded, 1);
  assert.ok(appt);
});

test("候补成功率 = 补位成功数 ÷ 候补总数（含等待/取消/放弃）；候补为 0 时记 0.00", () => {
  const st = base();
  assert.equal(computeStats(st, slots, SEED, NOW).waitlist.successRate, 0);
  st.waitlist.push(
    { id: "W0001", patientId: "P001", doctorId: "D001", date: "2026-12-28", half: "am", status: "promoted" },
    { id: "W0002", patientId: "P002", doctorId: "D001", date: "2026-12-28", half: "am", status: "waiting" },
    { id: "W0003", patientId: "P003", doctorId: "D001", date: "2026-12-28", half: "am", status: "cancelled" },
    { id: "W0004", patientId: "P004", doctorId: "D001", date: "2026-12-28", half: "am", status: "dropped" },
  );
  const s = computeStats(st, slots, SEED, NOW);
  assert.equal(s.waitlist.total, 4);
  assert.equal(s.waitlist.promoted, 1);
  assert.equal(s.waitlist.waiting, 1);
  assert.equal(s.waitlist.cancelled, 1);
  assert.equal(s.waitlist.dropped, 1);
  assert.equal(s.waitlist.successRate, 0.25);
});

test("辅助：r2 四舍五入到 2 位（0.125→0.13、无 -0）；rateOf 分母为 0 记 0", () => {
  assert.equal(r2(0.125), 0.13);
  assert.equal(r2(2 / 3), 0.67);
  assert.equal(r2(-0.001), 0);
  assert.equal(r2(1), 1);
  assert.equal(rateOf(0, 0), 0);
  assert.equal(rateOf(3, 8), 0.38);
  const s = computeStats(base(), slots, SEED, NOW);
  for (const rows of [s.byMajor, s.byTitle, s.byHalf]) {
    for (const r of rows) {
      assert.ok(r.rate >= 0 && r.rate <= 1);
      assert.equal(Math.round(r.rate * 100) / 100, r.rate);
    }
  }
});
