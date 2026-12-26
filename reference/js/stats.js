/**
 * 统计与对账（纯函数，零 DOM 依赖）。
 * 口径见 spec.md S5.1–S5.3：
 *   号源使用率 = 已约号数 ÷ 可放号数（分母 = 全部号源 − 停诊号源，含已过时号源）；保留 2 位小数（0.00–1.00）。
 *   候补成功率 = 补位成功数 ÷ 候补总数（含等待中/已补位/已取消/已放弃；分母为 0 记 0.00）。
 */

import { deriveStatus } from "./appointments.js";

/** 四舍五入到 2 位小数（避免 -0 与浮点尾差）。 */
export function r2(x) {
  const v = Math.round((Number(x) + Number.EPSILON) * 100) / 100;
  return Object.is(v, -0) ? 0 : v;
}

export function rateOf(numerator, denominator) {
  return denominator > 0 ? r2(numerator / denominator) : 0;
}

export function pctText(rate) {
  return `${(rate * 100).toFixed(2)}%`;
}

/**
 * 计算统计面板全部数字。
 * @param {object} state
 * @param {Array} slots 当前窗口全部号源（buildSlots 结果）
 * @param {object} seed  SEED（用于大科名称与 rule_params）
 * @param {Date} now
 */
export function computeStats(state, slots, seed, now) {
  const bookedKeys = new Set(
    state.appointments.filter((a) => a.status === "booked").map((a) => a.slotKey),
  );
  const bookable = slots.filter((s) => !s.suspended);

  const majors = seed.departments.majors.map((m) => ({ key: m.id, label: m.name }));
  const titles = ["主任医师", "副主任医师", "主治医师"].map((t) => ({ key: t, label: t }));
  const halves = [{ key: "am", label: "上午" }, { key: "pm", label: "下午" }];

  const group = (defs, keyOf) =>
    defs.map((d) => {
      const list = bookable.filter((s) => keyOf(s) === d.key);
      const b = list.filter((s) => bookedKeys.has(s.key)).length;
      return {
        key: d.key,
        label: d.label,
        bookable: list.length,
        booked: b,
        rate: rateOf(b, list.length),
      };
    });

  const byMajor = group(majors, (s) => s.majorId);
  const byTitle = group(titles, (s) => s.title);
  const byHalf = group(halves, (s) => s.half);

  const totals = {
    slots: slots.length,
    suspended: slots.length - bookable.length,
    bookable: bookable.length,
    booked: bookedKeys.size,
    rate: rateOf(bookedKeys.size, bookable.length),
  };

  const sum = (rows, field) => rows.reduce((acc, r) => acc + r[field], 0);
  const reconciled = {
    byMajorBooked: sum(byMajor, "booked") === totals.booked,
    byMajorBookable: sum(byMajor, "bookable") === totals.bookable,
    byTitleBooked: sum(byTitle, "booked") === totals.booked,
    byHalfBooked: sum(byHalf, "booked") === totals.booked,
    byHalfBookable: sum(byHalf, "bookable") === totals.bookable,
  };

  const waitlistCount = (status) => state.waitlist.filter((w) => w.status === status).length;
  const waitlist = {
    total: state.waitlist.length,
    waiting: waitlistCount("waiting"),
    promoted: waitlistCount("promoted"),
    cancelled: waitlistCount("cancelled"),
    dropped: waitlistCount("dropped"),
    successRate: rateOf(waitlistCount("promoted"), state.waitlist.length),
  };

  const appts = { pending: 0, completed: 0, refunded: 0, cancelled: 0 };
  for (const a of state.appointments) appts[deriveStatus(a, now)] += 1;

  let from = null;
  let to = null;
  for (const s of slots) {
    if (from === null || s.date < from) from = s.date;
    if (to === null || s.date > to) to = s.date;
  }

  return { window: { from, to }, totals, byMajor, byTitle, byHalf, reconciled, waitlist, appts };
}
