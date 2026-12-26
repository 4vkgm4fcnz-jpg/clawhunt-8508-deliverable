import test from "node:test";
import assert from "node:assert/strict";
import SEED from "../js/seed.js";
import {
  buildSlots, windowDates, slotTimes, makeSlotKey, findSlot, slotStatus, halfdaySummary, slotStatus as status,
} from "../js/slots.js";

const doctors = SEED.doctors.doctors;
const params = SEED.rule_params;
const NOW = new Date(2026, 11, 26, 9, 0); // 2026-12-26 周六 09:00
const slots = buildSlots(doctors, params, NOW);
const emptyState = (extra = {}) => ({ patients: [], appointments: [], waitlist: [], ...extra });

test("放号窗口 7 天：从今天（2026-12-26 周六）到 2027-01-01 周五", () => {
  const dates = windowDates(NOW, params.release_window_days);
  assert.equal(dates.length, 7);
  assert.equal(dates[0].date, "2026-12-26");
  assert.equal(dates[0].weekday, "sat");
  assert.equal(dates[6].date, "2027-01-01");
  assert.equal(dates[6].weekday, "fri");
  assert.equal(dates[0].isToday, true);
  assert.equal(dates[1].isToday, false);
});

test("48 位医生 × 32 个号源 = 1536，每位医生恰好 32 个", () => {
  assert.equal(slots.length, 1536);
  const per = new Map();
  for (const s of slots) per.set(s.doctorId, (per.get(s.doctorId) || 0) + 1);
  assert.equal(per.size, 48);
  for (const [, n] of per) assert.equal(n, 32);
});

test("停诊号源 32 个，落在 4 位医生（D006 / D017 / D033 / D042）", () => {
  const susp = slots.filter((s) => s.suspended);
  assert.equal(susp.length, 32);
  assert.deepEqual([...new Set(susp.map((s) => s.doctorId))].sort(), ["D006", "D017", "D033", "D042"]);
  for (const s of susp) {
    const rule = params.suspensions.find((x) => x.doctor_id === s.doctorId);
    assert.equal(s.weekday, rule.weekday);
    assert.equal(s.half, rule.half);
    assert.ok(s.suspendReason);
  }
});

test("每半天 8 个号序：上午 08:00–11:30、下午 14:00–17:30，步长 30 分钟", () => {
  assert.deepEqual(slotTimes("am", params), ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30"]);
  assert.deepEqual(slotTimes("pm", params), ["14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30"]);
  for (const list of [slotTimes("am", params), slotTimes("pm", params)]) assert.equal(list.length, 8);
});

test("前 6 个为普通号、后 2 个为加号；号源键 S-<医生>-<YYYYMMDD>-<半天>-<序号>", () => {
  const day = slots.filter((s) => s.doctorId === "D001" && s.date === "2026-12-28" && s.half === "am");
  assert.equal(day.length, 8);
  assert.deepEqual(day.map((s) => s.kind), ["normal", "normal", "normal", "normal", "normal", "normal", "addon", "addon"]);
  assert.equal(day[0].key, "S-D001-20261228-am-01");
  assert.equal(day[7].key, "S-D001-20261228-am-08");
  assert.equal(day[0].time, "08:00");
  assert.equal(day[7].time, "11:30");
  assert.equal(makeSlotKey("D001", "2026-12-28", "am", 3), "S-D001-20261228-am-03");
});

test("当日 07:30 前当日号可约、07:30 起当日号记为已过时", () => {
  const s = findSlot(slots, makeSlotKey("D003", "2026-12-26", "am", 1)); // D003 周六上午出诊
  assert.ok(s);
  assert.equal(status(s, emptyState(), new Date(2026, 11, 26, 7, 29), params), "available");
  assert.equal(status(s, emptyState(), new Date(2026, 11, 26, 7, 30), params), "expired");
  assert.equal(status(s, emptyState(), NOW, params), "expired");
});

test("停诊号源四态为 suspended；未来号源为 available", () => {
  const susp = findSlot(slots, makeSlotKey("D006", "2026-12-29", "pm", 1)); // D006 周二下午停诊
  assert.ok(susp);
  assert.equal(slotStatus(susp, emptyState(), NOW, params), "suspended");
  const normal = findSlot(slots, makeSlotKey("D001", "2026-12-28", "am", 1));
  assert.equal(slotStatus(normal, emptyState(), NOW, params), "available");
});

test("号源被预约后置为 full，半天小结余量 7/8", () => {
  const s = findSlot(slots, makeSlotKey("D001", "2026-12-28", "am", 1));
  const state = emptyState({
    appointments: [{ id: "A0001", patientId: "P001", slotKey: s.key, date: s.date, half: s.half, time: s.time, status: "booked" }],
  });
  assert.equal(slotStatus(s, state, NOW, params), "full");
  const summary = halfdaySummary(slots, state, NOW, params, "D001", "2026-12-28", "am");
  assert.equal(summary.list.length, 8);
  assert.equal(summary.remaining, 7);
  assert.deepEqual(summary.counts, { available: 7, full: 1, suspended: 0, expired: 0 });
});
