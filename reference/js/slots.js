/**
 * 号源模型与生成（纯函数，零 DOM 依赖）。
 * 规则见 spec.md S1.2–S1.4；参数见 assets/data/rule_params.json。
 */

export const WEEKDAY_KEYS = Object.freeze(["sun", "mon", "tue", "wed", "thu", "fri", "sat"]);
export const WEEKDAY_NAMES = Object.freeze({
  sun: "周日", mon: "周一", tue: "周二", wed: "周三", thu: "周四", fri: "周五", sat: "周六",
});
export const HALF_KEYS = Object.freeze(["am", "pm"]);
export const HALF_NAMES = Object.freeze({ am: "上午", pm: "下午" });
export const SLOT_STATE_TEXT = Object.freeze({
  available: "可约", full: "已满", suspended: "停诊", expired: "已过时",
});

export function pad2(n) {
  return String(n).padStart(2, "0");
}

/** Date → "YYYYMMDD"（本地时区）。 */
export function ymd(date) {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
}

/** Date → "YYYY-MM-DD"（本地时区）。 */
export function isoDate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** "YYYY-MM-DD" → 本地 0 点的 Date。 */
export function parseIsoDate(iso) {
  const [y, m, d] = String(iso).split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
}

export function hhmmToMinutes(text) {
  const [h, m] = String(text).split(":").map(Number);
  return h * 60 + m;
}

/** 放号窗口：今天起 N 天（默认 7），返回 [{date, ymd, weekday, weekdayName, isToday}]。 */
export function windowDates(now, days) {
  const today = isoDate(now);
  const out = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const weekday = WEEKDAY_KEYS[d.getDay()];
    out.push({
      date: isoDate(d),
      ymd: ymd(d),
      weekday,
      weekdayName: WEEKDAY_NAMES[weekday],
      isToday: isoDate(d) === today,
    });
  }
  return out;
}

/** 某个半天的 8 个起号时刻：按 sessions[half].first..last 每 step 分钟一个。 */
export function slotTimes(half, params) {
  const s = params.sessions[half];
  const start = hhmmToMinutes(s.first);
  const end = hhmmToMinutes(s.last);
  const step = params.slot_step_minutes;
  const out = [];
  for (let m = start; m <= end; m += step) {
    out.push(`${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`);
  }
  return out;
}

/** 号源键：S-<医生>-<YYYYMMDD>-<am|pm>-<01..08>。 */
export function makeSlotKey(doctorId, date, half, seq) {
  return `S-${doctorId}-${String(date).replace(/-/g, "")}-${half}-${pad2(seq)}`;
}

/** 该医生该星期几该半天是否停诊（命中 rule_params.suspensions）。 */
export function suspensionFor(doctorId, weekday, half, params) {
  const list = params.suspensions || [];
  return list.find((s) => s.doctor_id === doctorId && s.weekday === weekday && s.half === half) || null;
}

/**
 * 生成整个放号窗口的号源（纯函数）。
 * 每位医生：窗口内每个出诊半天 8 个号序，前 normal 个为普通号，其余为加号。
 */
export function buildSlots(doctors, params, now) {
  const dates = windowDates(now, params.release_window_days);
  const slots = [];
  for (const doc of doctors) {
    for (const d of dates) {
      const halves = doc.schedule[d.weekday] || [];
      for (const half of halves) {
        const times = slotTimes(half, params);
        const susp = suspensionFor(doc.id, d.weekday, half, params);
        for (let seq = 1; seq <= times.length; seq += 1) {
          slots.push({
            key: makeSlotKey(doc.id, d.date, half, seq),
            doctorId: doc.id,
            doctorName: doc.name,
            subId: doc.sub_id,
            majorId: doc.major_id,
            title: doc.title,
            fee_yuan: doc.fee_yuan,
            date: d.date,
            weekday: d.weekday,
            half,
            seq,
            kind: seq <= params.normal_per_halfday ? "normal" : "addon",
            time: times[seq - 1],
            suspended: Boolean(susp),
            suspendReason: susp ? susp.reason : null,
          });
        }
      }
    }
  }
  return slots;
}

export function findSlot(slots, slotKey) {
  return slots.find((s) => s.key === slotKey) || null;
}

export function isSlotBooked(slotKey, state) {
  return state.appointments.some((a) => a.slotKey === slotKey && a.status === "booked");
}

/**
 * 号源四态：suspended（停诊）/ full（已满）/ expired（已过时）/ available（可约）。
 * 判定顺序：停诊 → 已满 → 已过时（日期早于今天，或今天且已过当日 07:30 停约时刻）→ 可约。
 */
export function slotStatus(slot, state, now, params) {
  if (slot.suspended) return "suspended";
  if (isSlotBooked(slot.key, state)) return "full";
  const today = isoDate(now);
  if (slot.date < today) return "expired";
  if (slot.date === today) {
    const nowMin = now.getHours() * 60 + now.getMinutes();
    if (nowMin >= hhmmToMinutes(params.today_cutoff)) return "expired";
  }
  return "available";
}

/** 某医生某日某半天的 8 个号源，附带状态，按号序升序。 */
export function halfdaySlots(slots, state, now, params, doctorId, date, half) {
  return slots
    .filter((s) => s.doctorId === doctorId && s.date === date && s.half === half)
    .sort((a, b) => a.seq - b.seq)
    .map((s) => ({ ...s, status: slotStatus(s, state, now, params) }));
}

/** 某医生某日某半天的小结：{list, counts, remaining}。 */
export function halfdaySummary(slots, state, now, params, doctorId, date, half) {
  const list = halfdaySlots(slots, state, now, params, doctorId, date, half);
  const counts = { available: 0, full: 0, suspended: 0, expired: 0 };
  for (const s of list) counts[s.status] += 1;
  return { list, counts, remaining: counts.available };
}

/** 某医生在窗口内可约的号源总数（仅 available）。 */
export function availableCountForDoctor(slots, state, now, params, doctorId) {
  let n = 0;
  for (const s of slots) {
    if (s.doctorId !== doctorId) continue;
    if (slotStatus(s, state, now, params) === "available") n += 1;
  }
  return n;
}

/** 某医生在窗口内某天是否有出诊（含停诊半天）。 */
export function doctorWorksOn(doctor, date, weekday) {
  return (doctor.schedule[weekday] || []).length > 0;
}
