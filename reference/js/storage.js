/**
 * localStorage 持久化（S3.5）：单键 xunchuan.yy.v1，写入失败不抛出。
 * 其余模块不得直接访问 localStorage。
 */

export const STORAGE_KEY = "xunchuan.yy.v1";

/** 全新状态：6 位示例就诊人 + 空预约 + 空候补 + 计数器。 */
export function emptyState(seed) {
  const sample = (seed?.patients?.patients) || [];
  return {
    version: 1,
    nextApptSeqByDate: {},
    nextApptIdSeq: 1,
    nextWaitlistSeq: 1,
    nextPatientSeq: sample.length + 1,
    patients: sample.map((p) => ({ ...p })),
    appointments: [],
    waitlist: [],
  };
}

/** 形状校验；不合法返回 null（调用方回退到全新状态）。 */
export function normalizeState(raw) {
  if (!raw || typeof raw !== "object" || raw.version !== 1) return null;
  if (!Array.isArray(raw.patients) || !Array.isArray(raw.appointments) || !Array.isArray(raw.waitlist)) return null;
  if (!raw.nextApptSeqByDate || typeof raw.nextApptSeqByDate !== "object") raw.nextApptSeqByDate = {};
  raw.nextApptIdSeq = Number(raw.nextApptIdSeq) || 1;
  raw.nextWaitlistSeq = Number(raw.nextWaitlistSeq) || 1;
  raw.nextPatientSeq = Number(raw.nextPatientSeq) || raw.patients.length + 1;
  return raw;
}

export function loadState(seed, storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = normalizeState(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch (_err) {
    /* 损坏或不可用 → 全新状态 */
  }
  return emptyState(seed);
}

export function saveState(state, storage = globalThis.localStorage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (_err) {
    return false;
  }
}

export function clearState(storage = globalThis.localStorage) {
  try {
    storage.removeItem(STORAGE_KEY);
    return true;
  } catch (_err) {
    return false;
  }
}
