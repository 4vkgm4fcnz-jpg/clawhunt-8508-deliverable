/**
 * 身份证 / 手机号 / 姓名校验（纯函数，零 DOM 依赖）。
 * 规则见 spec.md S2.1；错误码文案与 assets/data/copy.json → errors 一致。
 */

export const ID_WEIGHTS = Object.freeze([7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]);
export const ID_CHECK_MAP = "10X98765432";

const PHONE_RE = /^1[3-9]\d{9}$/;
const NAME_RE = /^[\u4e00-\u9fa5A-Za-z·]{2,20}$/;
const ID_RE = /^\d{17}[\dX]$/;

/** 计算 18 位身份证的校验位（GB 11643 加权 mod 11）。 */
export function idCheckDigit(first17) {
  if (!/^\d{17}$/.test(String(first17))) return "";
  let sum = 0;
  for (let i = 0; i < 17; i += 1) sum += Number(first17[i]) * ID_WEIGHTS[i];
  return ID_CHECK_MAP[sum % 11];
}

function isRealDate(y, m, d) {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/**
 * 校验 18 位身份证号。
 * @returns {{ok: boolean, code: string, message: string, value?: string, birth?: string, gender?: "male"|"female"}}
 */
export function validateIdCard(raw) {
  const value = String(raw ?? "").trim().toUpperCase();
  const bad = (message) => ({ ok: false, code: "INVALID_IDCARD", message });
  if (!ID_RE.test(value)) return bad("身份证号校验未通过（需 18 位且校验位正确）");
  const y = Number(value.slice(6, 10));
  const m = Number(value.slice(10, 12));
  const d = Number(value.slice(12, 14));
  if (y < 1900 || y > 2100 || !isRealDate(y, m, d)) {
    return bad("身份证号校验未通过（需 18 位且校验位正确）");
  }
  if (idCheckDigit(value.slice(0, 17)) !== value[17]) {
    return bad("身份证号校验未通过（需 18 位且校验位正确）");
  }
  const gender = Number(value[16]) % 2 === 1 ? "male" : "female";
  return {
    ok: true,
    code: "OK",
    message: "",
    value,
    birth: `${value.slice(6, 10)}-${value.slice(10, 12)}-${value.slice(12, 14)}`,
    gender,
  };
}

export function validatePhone(raw) {
  const value = String(raw ?? "").replace(/[\s-]/g, "");
  if (!PHONE_RE.test(value)) {
    return { ok: false, code: "INVALID_PHONE", message: "手机号需为 11 位中国大陆号码" };
  }
  return { ok: true, code: "OK", message: "", value };
}

export function validateName(raw) {
  const value = String(raw ?? "").trim();
  if (!NAME_RE.test(value)) {
    return { ok: false, code: "INVALID_NAME", message: "就诊人姓名需为 2–20 个字符" };
  }
  return { ok: true, code: "OK", message: "", value };
}

/** 脱敏：保留前 4 位与后 4 位。 */
export function maskIdCard(id) {
  const s = String(id ?? "");
  if (s.length < 8) return s;
  return `${s.slice(0, 4)}${"*".repeat(s.length - 8)}${s.slice(-4)}`;
}

export function maskPhone(phone) {
  const s = String(phone ?? "");
  if (s.length < 7) return s;
  return `${s.slice(0, 3)}****${s.slice(-4)}`;
}
