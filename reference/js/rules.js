/**
 * 预约规则引擎（纯函数，零 DOM 依赖）。
 * 规则见 spec.md S2.1–S2.5；错误码文案与 assets/data/copy.json → errors 逐条一致。
 *
 * 所有对外函数返回 {ok, code, message, conflicts[]}（成功时 code = "OK"）。
 */

import { validateIdCard, validateName, validatePhone } from "./idcard.js";
import { findSlot, slotStatus } from "./slots.js";

/** 20 条错误码文案（与 assets/data/copy.json → errors 一致；verify.py 逐条比对）。 */
export const ERROR_TEXT = {
  INVALID_NAME: "就诊人姓名需为 2–20 个字符",
  INVALID_IDCARD: "身份证号校验未通过（需 18 位且校验位正确）",
  INVALID_PHONE: "手机号需为 11 位中国大陆号码",
  PATIENT_NOT_FOUND: "未找到该就诊人，请先在「就诊人」中添加",
  PATIENT_DUPLICATE: "该身份证号已存在，请勿重复添加",
  SLOT_NOT_FOUND: "未找到该号源",
  SLOT_SUSPENDED: "该半天停诊，无法预约",
  SLOT_EXPIRED: "该号源已过时（含当日 07:30 后停约）",
  SLOT_FULL: "该号源已被约满",
  SAME_SLOT: "该就诊人当日该时段已有有效预约，请勿重复预约",
  DEPT_DAILY_LIMIT: "该就诊人同一亚科同日最多 2 个有效预约",
  LIMITED_CONFIRM_REQUIRED: "该就诊人近 30 天内退号已达 3 次，进入限约名单，需二次确认后才能预约",
  APPT_NOT_FOUND: "未找到该预约单",
  APPT_NOT_ACTIVE: "该预约单不是待就诊状态，无法操作",
  REFUND_WINDOW_CLOSED: "已超过退号截止时间（就诊日前 1 天 16:00）",
  CHANGE_SAME_SLOT: "改约不能选择原号源",
  WAITLIST_NOT_FULL: "该半天仍有可约号源，无需候补",
  WAITLIST_DUPLICATE: "该就诊人在此医生处已有 1 条待候补记录",
  WAITLIST_CONFLICT: "该就诊人当日该时段已有有效预约，不能候补",
  WAITLIST_NOT_FOUND: "未找到该候补记录",
  WAITLIST_NOT_WAITING: "该候补记录已不在等待中",
};

export function fail(code, conflicts = [], extra = {}) {
  return { ok: false, code, message: ERROR_TEXT[code] || code, conflicts, ...extra };
}

export function okResult(extra = {}) {
  return { ok: true, code: "OK", message: "", conflicts: [], ...extra };
}

/** 预约单冲突摘要（用于界面上提示冲突单号）。 */
export function toConflict(appt) {
  return {
    appointmentId: appt.id,
    no: appt.no,
    doctorId: appt.doctorId,
    date: appt.date,
    half: appt.half,
    time: appt.time,
  };
}

/**
 * 校验并规范化新就诊人输入（S2.1）。
 * @returns {{ok: boolean, code: string, message: string, conflicts: Array, patient?: {name, id_card, phone}}}
 */
export function validatePatient(input, existingPatients = []) {
  const name = validateName(input?.name);
  if (!name.ok) return fail("INVALID_NAME");
  const idc = validateIdCard(input?.id_card);
  if (!idc.ok) return fail("INVALID_IDCARD");
  const phone = validatePhone(input?.phone);
  if (!phone.ok) return fail("INVALID_PHONE");
  const dup = existingPatients.find(
    (p) => String(p.id_card).toUpperCase() === idc.value,
  );
  if (dup) return fail("PATIENT_DUPLICATE", [{ patientId: dup.id, name: dup.name }]);
  return okResult({ patient: { name: name.value, id_card: idc.value, phone: phone.value } });
}

/** 近 N 天（默认 30）内退号次数（按 refundedAt 计，退号时间不晚于 now）。 */
export function recentRefundCount(state, patientId, now, params) {
  const windowMs = params.limited_window_days * 86400000;
  const t = now.getTime();
  let n = 0;
  for (const a of state.appointments) {
    if (a.patientId !== patientId || a.status !== "refunded" || !a.refundedAt) continue;
    const rt = Date.parse(a.refundedAt);
    if (rt <= t && t - rt <= windowMs) n += 1;
  }
  return n;
}

/** 是否处于限约名单（S2.4）。 */
export function isLimited(state, patientId, now, params) {
  return recentRefundCount(state, patientId, now, params) >= params.limited_cancel_threshold;
}

/**
 * 预约前置校验（S2.2 / S2.3 / S2.4 与号源状态）。
 * @param {object} state 当前状态
 * @param {{patientId: string, slotKey: string, confirmLimited?: boolean}} input
 * @param {{slots: Array, params: object, now: Date}} ctx
 */
export function checkBooking(state, input, ctx) {
  const { slots, params, now } = ctx;
  const patient = state.patients.find((p) => p.id === input?.patientId);
  if (!patient) return fail("PATIENT_NOT_FOUND");

  const slot = findSlot(slots, input?.slotKey);
  if (!slot) return fail("SLOT_NOT_FOUND");

  const st = slotStatus(slot, state, now, params);
  if (st === "suspended") return fail("SLOT_SUSPENDED");
  if (st === "expired") return fail("SLOT_EXPIRED");
  if (st === "full") return fail("SLOT_FULL");

  const actives = state.appointments.filter(
    (a) => a.patientId === patient.id && a.status === "booked",
  );

  // S2.2 同一时段 = 同一天 + 同一 30 分钟号序时刻（跨医生、跨半天均视为同一时段）。
  const sameSlot = actives.filter((a) => a.date === slot.date && a.time === slot.time);
  if (sameSlot.length > 0) return fail("SAME_SLOT", sameSlot.map(toConflict));

  const sameDept = actives.filter((a) => a.date === slot.date && a.subId === slot.subId);
  if (sameDept.length >= params.same_dept_daily_limit) {
    return fail("DEPT_DAILY_LIMIT", sameDept.map(toConflict), {
      limit: { max: params.same_dept_daily_limit, current: sameDept.length },
    });
  }

  if (!input.confirmLimited && isLimited(state, patient.id, now, params)) {
    return fail("LIMITED_CONFIRM_REQUIRED", [], {
      limit: {
        count: recentRefundCount(state, patient.id, now, params),
        threshold: params.limited_cancel_threshold,
        windowDays: params.limited_window_days,
      },
    });
  }

  return okResult();
}
