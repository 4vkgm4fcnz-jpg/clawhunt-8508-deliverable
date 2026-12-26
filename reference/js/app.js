/**
 * 浔川大学附属医院 · 预约挂号模拟系统 —— 界面控制器。
 * 零依赖、零外链、零网络请求：数据来自 seed.js（与 assets/data/*.json 一致），持久化单键 localStorage。
 * 视图：预约挂号（首页/号源/确认）、我的预约、候补队列、统计对账、就诊人。
 */

import SEED from "./seed.js";
import { maskIdCard, maskPhone } from "./idcard.js";
import {
  WEEKDAY_NAMES, HALF_NAMES, SLOT_STATE_TEXT, buildSlots, isoDate, pad2, parseIsoDate,
  windowDates, findSlot, halfdaySummary, slotStatus,
} from "./slots.js";
import { isLimited, recentRefundCount, validatePatient } from "./rules.js";
import {
  bookAppointment, deriveStatus, refundCutoff, canRefund, visitDateTime, cancelBySuspension,
} from "./appointments.js";
import {
  joinWaitlist, cancelWaitlist, refundAndPromote, rescheduleAndPromote,
  waitlistPosition, waitlistEstimate, waitingQueue,
} from "./waitlist.js";
import { computeStats, pctText } from "./stats.js";
import { emptyState, loadState, saveState, clearState } from "./storage.js";
import { h, clear, byId } from "./dom.js";

/* ------------------------------------------------------------------ 常量与工具 */

const params = SEED.rule_params;
const copy = SEED.copy;
const doctors = SEED.doctors.doctors;
const doctorById = new Map(doctors.map((d) => [d.id, d]));
const majors = SEED.departments.majors;
const majorById = new Map(majors.map((m) => [m.id, m]));
const subs = majors.flatMap((m) => m.subs.map((s) => ({ ...s, majorId: m.id })));
const subById = new Map(subs.map((s) => [s.id, s]));
const JS_WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const VIEWS = ["home", "slot", "confirm", "appointments", "waitlist", "stats", "patients"];
const STATUS_TEXT = { pending: "待就诊", completed: "已完成", refunded: "已退号", cancelled: "已取消" };
const SAMPLE_IDS = new Set(SEED.patients.patients.map((p) => p.id));

const wdOf = (dateStr) => JS_WEEKDAYS[parseIsoDate(dateStr).getDay()];
const subName = (id) => subById.get(id)?.name || id;
const majorName = (id) => majorById.get(id)?.name || id;
const patientName = (id) => state.patients.find((p) => p.id === id)?.name || id;
const fmtDateTime = (d) => `${isoDate(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

/* ------------------------------------------------------------------ 启动：时钟 / 状态 / 号源 */

function readClock() {
  const q = new URLSearchParams(location.search);
  if (q.get("reset") === "1") clearState(window.localStorage);
  const c = q.get("clock");
  if (c) {
    const d = new Date(c);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

let now = readClock();
let slots = buildSlots(doctors, params, now);
let state = loadState(SEED, window.localStorage);

const ctx = () => ({ slots, params, now });
const persist = () => saveState(state, window.localStorage);

{
  // 载入时自动取消落在停诊半天的有效预约（幂等）
  const res = cancelBySuspension(state, params, now);
  if (res.cancelled.length) {
    state = res.state;
    persist();
  }
}

const ui = {
  filters: { major: "all", sub: "all", title: "all", date: "all", onlyAvailable: false },
  slot: { doctorId: null, date: null, half: null, waitlistPatient: null, rescheduleId: null },
  confirm: { routeKey: null, slotKey: null, rescheduleId: null, patientId: null, limitedChecked: false, error: null, result: null },
  apptTab: "all",
};

/* ------------------------------------------------------------------ 轻提示与确认弹窗 */

let toastTimer = null;
function toast(msg, kind = "info") {
  const el = byId("toast");
  el.textContent = msg;
  el.dataset.kind = kind;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
}

let modalOnOk = null;
function openModal({ title, body, okText, onOk }) {
  byId("modal-title").textContent = title;
  byId("modal-body").textContent = body;
  byId("modal-ok").textContent = okText || "确认";
  modalOnOk = onOk;
  const m = byId("modal");
  if (typeof m.showModal === "function") {
    if (!m.open) m.showModal();
  } else {
    m.setAttribute("open", "");
  }
}

function closeModal() {
  const m = byId("modal");
  if (typeof m.close === "function") {
    if (m.open) m.close();
  } else {
    m.removeAttribute("open");
  }
  modalOnOk = null;
}

/* ------------------------------------------------------------------ 路由 */

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [pathRaw, qs] = raw.split("?");
  const path = VIEWS.includes(pathRaw) ? pathRaw : "home";
  return { path, q: Object.fromEntries(new URLSearchParams(qs || "")) };
}

function showView(name) {
  for (const v of VIEWS) {
    const el = byId(`view-${v}`);
    if (el) el.hidden = v !== name;
  }
  for (const a of document.querySelectorAll("#nav a")) {
    if (a.dataset.nav === name) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

function renderClock() {
  byId("clock").textContent = `${isoDate(now)} ${pad2(now.getHours())}:${pad2(now.getMinutes())} ${WEEKDAY_NAMES[JS_WEEKDAYS[now.getDay()]]}`;
}

function renderRoute(focus) {
  const route = parseRoute();
  showView(route.path);
  renderClock();
  if (route.path === "home") renderHome();
  else if (route.path === "slot") renderSlot(route);
  else if (route.path === "confirm") renderConfirm(route);
  else if (route.path === "appointments") renderAppointments();
  else if (route.path === "waitlist") renderWaitlist();
  else if (route.path === "stats") renderStats();
  else if (route.path === "patients") renderPatients();
  if (focus) {
    window.scrollTo(0, 0);
    const main = byId("main");
    if (main) main.focus({ preventScroll: true });
  }
}

/* ------------------------------------------------------------------ 首页：筛选 + 医生卡 */

function remainingFor(doctorId, dateObj) {
  let n = 0;
  for (const s of slots) {
    if (s.doctorId !== doctorId) continue;
    if (dateObj && s.date !== isoDate(dateObj)) continue;
    if (slotStatus(s, state, now, params) === "available") n += 1;
  }
  return n;
}

function clinicText(doc) {
  const order = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  return order
    .filter((d) => (doc.schedule[d] || []).length)
    .map((d) => `${WEEKDAY_NAMES[d]}${doc.schedule[d].map((x) => HALF_NAMES[x]).join("/")}`)
    .join(" · ");
}

function filterDoctors() {
  const f = ui.filters;
  const dateObj = f.date !== "all" ? parseIsoDate(f.date) : null;
  const wd = dateObj ? JS_WEEKDAYS[dateObj.getDay()] : null;
  return doctors.filter((doc) => {
    if (f.major !== "all" && doc.major_id !== f.major) return false;
    if (f.sub !== "all" && doc.sub_id !== f.sub) return false;
    if (f.title !== "all" && doc.title !== f.title) return false;
    if (wd && !(doc.schedule[wd] || []).length) return false;
    if (f.onlyAvailable && remainingFor(doc.id, dateObj) === 0) return false;
    return true;
  });
}

function filterSummary(dates) {
  const f = ui.filters;
  const parts = [];
  parts.push(f.major === "all" ? "全部大科" : majorName(f.major));
  if (f.sub !== "all") parts.push(subName(f.sub));
  if (f.title !== "all") parts.push(f.title);
  if (f.date !== "all") {
    const d = dates.find((x) => x.date === f.date);
    parts.push(d ? `${d.date.slice(5)} ${d.weekdayName}` : f.date);
  }
  if (f.onlyAvailable) parts.push("只看有号");
  return parts.join(" / ");
}

function doctorCard(doc) {
  const left = remainingFor(doc.id, null);
  const href = `#/slot?doctor=${doc.id}`;
  return h("article", { class: "doctor-card", dataset: { doctorId: doc.id } },
    h("div", { class: "doctor-card__head" },
      h("h2", { class: "doctor-card__name" }, h("a", { href }, doc.name)),
      h("span", { class: "tag tag--title" }, doc.title)
    ),
    h("p", { class: "doctor-card__dept" }, `${subName(doc.sub_id)} · ${majorName(doc.major_id)}`),
    h("p", { class: "doctor-card__clinic" }, `出诊：${clinicText(doc)}`),
    h("p", { class: "doctor-card__fee" }, `医事服务费 ¥${doc.fee_yuan}`),
    h("div", { class: "doctor-card__foot" },
      h("span", { class: "doctor-card__left" }, "近 7 天余号 ", h("strong", {}, String(left))),
      h("a", { class: "btn btn--small btn--primary", href, "aria-label": `查看${doc.name}的号源` }, "查看号源")
    )
  );
}

function renderHome() {
  const dates = windowDates(now, params.release_window_days);
  const f = ui.filters;
  byId("window-range").textContent = `${dates[0].date}（${dates[0].weekdayName}）至 ${dates[dates.length - 1].date}（${dates[dates.length - 1].weekdayName}），共 ${dates.length} 天`;

  const mkChip = (label, pressed, onclick) =>
    h("button", { type: "button", class: "chip", "aria-pressed": pressed ? "true" : "false", onclick }, label);

  const majorBox = clear(byId("filter-major"));
  majorBox.append(mkChip("全部", f.major === "all", () => { f.major = "all"; f.sub = "all"; renderHome(); }));
  for (const m of majors) {
    majorBox.append(mkChip(m.name, f.major === m.id, () => { f.major = m.id; f.sub = "all"; renderHome(); }));
  }

  const subBox = clear(byId("filter-sub"));
  subBox.append(mkChip("全部", f.sub === "all", () => { f.sub = "all"; renderHome(); }));
  const subList = f.major === "all" ? subs : subs.filter((s) => s.majorId === f.major);
  for (const s of subList) {
    subBox.append(mkChip(s.name, f.sub === s.id, () => { f.sub = s.id; renderHome(); }));
  }

  const titleSel = byId("filter-title");
  if (!titleSel.dataset.built) {
    titleSel.append(new Option("全部", "all"));
    for (const t of ["主任医师", "副主任医师", "主治医师"]) titleSel.append(new Option(t, t));
    titleSel.dataset.built = "1";
  }
  titleSel.value = f.title;
  titleSel.onchange = () => { f.title = titleSel.value; renderHome(); };

  const dateSel = byId("filter-date");
  clear(dateSel);
  dateSel.append(new Option("全部", "all"));
  for (const d of dates) dateSel.append(new Option(`${d.date.slice(5)} ${d.weekdayName}`, d.date));
  dateSel.value = f.date;
  dateSel.onchange = () => { f.date = dateSel.value; renderHome(); };

  const only = byId("only-available");
  only.checked = f.onlyAvailable;
  only.onchange = () => { f.onlyAvailable = only.checked; renderHome(); };

  const list = filterDoctors();
  const grid = clear(byId("doctor-grid"));
  for (const doc of list) grid.append(doctorCard(doc));
  byId("home-empty").hidden = list.length > 0;
  byId("result-count").textContent = `当前显示 ${list.length} 位医生（全部 ${doctors.length} 位；筛选：${filterSummary(dates)}）`;
}

/* ------------------------------------------------------------------ 号源页 */

function dayInfo(doc, dstr) {
  const halves = doc.schedule[wdOf(dstr)] || [];
  const info = { halves, remaining: 0, total: 0, suspended: 0, full: 0, expired: 0 };
  for (const half of halves) {
    const sm = halfdaySummary(slots, state, now, params, doc.id, dstr, half);
    info.remaining += sm.remaining;
    info.total += sm.list.length;
    info.suspended += sm.counts.suspended;
    info.full += sm.counts.full;
    info.expired += sm.counts.expired;
  }
  return info;
}

function pickDefaultDate(doc, dates) {
  const withClinic = dates.filter((d) => (doc.schedule[d.weekday] || []).length);
  const avail = withClinic.find((d) => dayInfo(doc, d.date).remaining > 0);
  if (avail) return avail.date;
  if (withClinic.length) return withClinic[withClinic.length - 1].date;
  return null;
}

function setSlotState(docId, date, half, rescheduleId) {
  const qs = new URLSearchParams();
  qs.set("doctor", docId);
  if (date) qs.set("date", date);
  if (half) qs.set("half", half);
  if (rescheduleId) qs.set("reschedule", rescheduleId);
  history.replaceState(null, "", `#/slot?${qs.toString()}`);
  const route = parseRoute();
  renderSlot(route);
}

function goConfirm(slotKey, rescheduleId) {
  const qs = new URLSearchParams();
  qs.set("slot", slotKey);
  if (rescheduleId) qs.set("reschedule", rescheduleId);
  location.hash = `#/confirm?${qs.toString()}`;
}

function renderSlot(route) {
  const q = route.q || {};
  const doc = doctorById.get(q.doctor || ui.slot.doctorId);
  if (!doc) {
    location.hash = "#/home";
    return;
  }
  const rescheduleId = q.reschedule || null;
  const rAppt = rescheduleId
    ? state.appointments.find((a) => a.id === rescheduleId && a.status === "booked")
    : null;
  if (rescheduleId && !rAppt) {
    toast("原预约单不可改约，已返回我的预约", "danger");
    location.hash = "#/appointments";
    return;
  }
  ui.slot.doctorId = doc.id;
  ui.slot.rescheduleId = rAppt ? rAppt.id : null;

  const banner = byId("reschedule-banner");
  if (rAppt) {
    banner.hidden = false;
    banner.textContent = `改约模式：原预约单 ${rAppt.no}（${rAppt.doctorName} · ${rAppt.date} ${HALF_NAMES[rAppt.half]} ${rAppt.time}）。请选择新号源；新号源校验失败将整体回滚，原单不受影响。`;
  } else {
    banner.hidden = true;
    banner.textContent = "";
  }

  // 医生抬头
  const db = clear(byId("slot-doctor"));
  db.append(
    h("span", { class: "doctor-banner__name" }, doc.name),
    h("span", { class: "tag tag--title" }, doc.title),
    h("span", { class: "doctor-banner__item" }, "科室 ", h("strong", {}, `${subName(doc.sub_id)} · ${majorName(doc.major_id)}`)),
    h("span", { class: "doctor-banner__item" }, "医事服务费 ", h("strong", {}, `¥${doc.fee_yuan}`)),
    h("span", { class: "doctor-banner__item" }, "出诊 ", h("strong", {}, clinicText(doc)))
  );

  const dates = windowDates(now, params.release_window_days);
  let date = q.date || ui.slot.date || null;
  if (!date || !dates.some((d) => d.date === date) || !(doc.schedule[wdOf(date)] || []).length) {
    date = pickDefaultDate(doc, dates);
  }
  const halvesToday = date ? (doc.schedule[wdOf(date)] || []) : [];
  let half = q.half || ui.slot.half || null;
  if (!half || !halvesToday.includes(half)) half = halvesToday.includes("am") ? "am" : (halvesToday[0] || "am");
  ui.slot.date = date;
  ui.slot.half = half;

  // 日期页签（7 天）
  const dateTabs = clear(byId("slot-date-tabs"));
  for (const d of dates) {
    const info = dayInfo(doc, d.date);
    const disabled = info.halves.length === 0;
    let meta = `余 ${info.remaining}`;
    if (disabled) meta = "休";
    else if (info.suspended === info.total) meta = "停诊";
    dateTabs.append(h("button", {
      type: "button",
      role: "tab",
      class: "date-tab",
      "aria-selected": d.date === date ? "true" : "false",
      "aria-disabled": disabled ? "true" : "false",
      disabled,
      dataset: { date: d.date },
      "aria-label": `${d.date} ${d.weekdayName} ${disabled ? "不出诊" : `余号 ${info.remaining}`}`,
      onclick: () => setSlotState(doc.id, d.date, null, ui.slot.rescheduleId),
    },
      h("span", { class: "date-tab__date" }, d.date.slice(5)),
      h("span", { class: "date-tab__wd" }, d.weekdayName),
      h("span", { class: "date-tab__meta" }, meta)
    ));
  }

  // 半天切换
  const halfTabs = clear(byId("slot-half-tabs"));
  let sm = { list: [], counts: { available: 0, full: 0, suspended: 0, expired: 0 }, remaining: 0 };
  if (date) {
    for (const hf of halvesToday) {
      const s2 = halfdaySummary(slots, state, now, params, doc.id, date, hf);
      halfTabs.append(h("button", {
        type: "button",
        role: "tab",
        class: "seg-btn",
        "aria-selected": hf === half ? "true" : "false",
        dataset: { half: hf },
        onclick: () => setSlotState(doc.id, date, hf, ui.slot.rescheduleId),
      }, `${HALF_NAMES[hf]}（余 ${s2.remaining}）`));
    }
    sm = halfdaySummary(slots, state, now, params, doc.id, date, half);
  }
  byId("half-summary").textContent = date
    ? `${date} ${WEEKDAY_NAMES[wdOf(date)]} · ${HALF_NAMES[half]} · 余号 ${sm.remaining}/${sm.list.length}（普通号 6 + 加号 2）`
    : "";

  // 号序网格
  const grid = clear(byId("slot-grid"));
  for (const s of sm.list) {
    const st = s.status;
    const base = {
      type: "button",
      class: `slot-btn slot-btn--${st}`,
      dataset: { slotKey: s.key, status: st, seq: String(s.seq) },
      "aria-label": `${s.date} ${HALF_NAMES[s.half]} ${s.time} 第 ${s.seq} 号 ${s.kind === "addon" ? "加号" : "普通号"} ${SLOT_STATE_TEXT[st]}`,
    };
    const inner = [
      h("span", { class: "slot-btn__seq" }, `第 ${pad2(s.seq)} 号`),
      h("span", { class: "slot-btn__time" }, s.time),
      h("span", { class: "slot-btn__state" },
        s.kind === "addon" ? h("span", { class: "tag tag--addon" }, "加") : null,
        SLOT_STATE_TEXT[st]
      ),
    ];
    if (st === "available") {
      grid.append(h("button", { ...base, onclick: () => goConfirm(s.key, ui.slot.rescheduleId) }, ...inner));
    } else {
      grid.append(h("button", { ...base, disabled: true }, ...inner));
    }
  }

  const note = byId("slot-daynote");
  if (!date) {
    note.hidden = false;
    note.textContent = "该医生在放号窗口内没有出诊安排。";
  } else {
    note.hidden = true;
  }

  // 候补区
  const bar = clear(byId("waitlist-bar"));
  if (sm.list.length === 0) return;
  if (sm.counts.available > 0) {
    bar.append(h("p", { class: "note" }, "该半天尚有可约号源，无需候补（8 个号源全部约满后才可加入候补）。"));
    return;
  }
  if (sm.counts.full === sm.list.length) {
    const qlen = waitingQueue(state, doc.id, date, half).length;
    const current = ui.slot.waitlistPatient || state.patients[0]?.id || "";
    const sel = h("select", { id: "waitlist-patient", "aria-label": "选择候补就诊人" },
      ...state.patients.map((p) => h("option", { value: p.id, selected: p.id === current }, `${p.name}（${maskPhone(p.phone)}）`)));
    sel.onchange = () => { ui.slot.waitlistPatient = sel.value; };
    const btn = h("button", {
      type: "button", id: "waitlist-join", class: "btn btn--primary", dataset: { action: "join-waitlist" },
      onclick: () => onJoinWaitlist(doc.id, date, half, sel.value),
    }, `加入候补（当前第 ${qlen + 1} 位）`);
    bar.append(h("div", { class: "waitlist-bar__row" },
      h("span", { class: "waitlist-bar__text" }, "该半天 8 个号源已满：候补中 ", h("strong", {}, String(qlen)), " 人；加入后位次为第 ", h("strong", {}, String(qlen + 1)), " 位"),
      sel, btn
    ));
  } else if (sm.counts.suspended === sm.list.length) {
    bar.append(h("p", { class: "note" }, "该半天停诊，不可预约也不可候补。"));
  } else if (sm.counts.expired === sm.list.length) {
    bar.append(h("p", { class: "note" }, "该半天号源已过时（当日 07:30 后停约），不可预约也不可候补。"));
  } else {
    bar.append(h("p", { class: "note" }, `该半天余号 ${sm.counts.available} / ${sm.list.length}，暂不可候补。`));
  }
}

function onJoinWaitlist(doctorId, date, half, patientId) {
  const res = joinWaitlist(state, { patientId, doctorId, date, half }, ctx());
  if (!res.ok) {
    toast(`[${res.code}] ${res.message}`, "danger");
    return;
  }
  state = res.state;
  persist();
  const pos = waitlistPosition(state, res.entry.id);
  toast(`已加入候补，当前第 ${pos} 位（候补号 ${res.entry.id}）`, "success");
  setSlotState(doctorId, date, half, ui.slot.rescheduleId);
}

/* ------------------------------------------------------------------ 确认页 */

function ensureConfirmRoute(q) {
  const key = `${q.slot || ""}|${q.reschedule || ""}`;
  if (ui.confirm.routeKey !== key) {
    ui.confirm.routeKey = key;
    ui.confirm.slotKey = q.slot || null;
    ui.confirm.rescheduleId = q.reschedule || null;
    ui.confirm.patientId = null;
    ui.confirm.limitedChecked = false;
    ui.confirm.error = null;
    ui.confirm.result = null;
  }
}

function currentConfirmQ() {
  const q = { slot: ui.confirm.slotKey || "" };
  if (ui.confirm.rescheduleId) q.reschedule = ui.confirm.rescheduleId;
  return q;
}

function conflictText(c) {
  if (c.no) return `预约单 ${c.no}（${c.date || ""} ${HALF_NAMES[c.half] || ""} ${c.time || ""}）`.replace(/\s+/g, " ");
  return JSON.stringify(c);
}

function renderConfirm(route) {
  ensureConfirmRoute(route.q || {});
  const slot = findSlot(slots, ui.confirm.slotKey);
  if (!slot) {
    location.hash = "#/home";
    return;
  }
  const formCard = byId("confirm-form-card");
  const success = byId("confirm-success");
  const title = byId("confirm-title");

  if (ui.confirm.result) {
    formCard.hidden = true;
    success.hidden = false;
    title.textContent = ui.confirm.result.rescheduled ? "改约成功" : "预约成功";
    const a = ui.confirm.result.appointment;
    byId("success-no").textContent = a.no;
    byId("success-detail").textContent =
      `${a.doctorName} · ${a.title} · ${subName(a.subId)}；${a.date} ${WEEKDAY_NAMES[wdOf(a.date)]} ${HALF_NAMES[a.half]} ${a.time} 第 ${pad2(a.seq)} 号；就诊人 ${patientName(a.patientId)}；医事服务费 ¥${a.fee_yuan}`
      + (ui.confirm.result.previous ? `；原预约单 ${ui.confirm.result.previous} 已退号` : "") + "。请于就诊当日提前 30 分钟到院。";
    const prom = byId("success-promoted");
    const pr = ui.confirm.result.promoted || [];
    if (pr.length) {
      prom.hidden = false;
      prom.textContent = `原号源已由候补患者 ${patientName(pr[0].appointment.patientId)} 自动补位（预约单 ${pr[0].appointment.no}）。`;
    } else {
      prom.hidden = true;
      prom.textContent = "";
    }
    return;
  }

  const rAppt = ui.confirm.rescheduleId
    ? state.appointments.find((a) => a.id === ui.confirm.rescheduleId && a.status === "booked")
    : null;
  if (ui.confirm.rescheduleId && !rAppt) {
    location.hash = "#/appointments";
    return;
  }

  formCard.hidden = false;
  success.hidden = true;
  title.textContent = rAppt ? "确认改约信息" : "确认预约信息";

  // 明细
  const dl = clear(byId("confirm-summary"));
  const add = (k, v) => { dl.append(h("dt", {}, k), h("dd", {}, v)); };
  add("医生", `${slot.doctorName} · ${slot.title}`);
  add("科室", `${subName(slot.subId)} · ${majorName(slot.majorId)}`);
  add("就诊时间", `${slot.date} ${WEEKDAY_NAMES[slot.weekday]} · ${HALF_NAMES[slot.half]} ${slot.time}`);
  add("号序", `第 ${pad2(slot.seq)} 号（${slot.kind === "addon" ? "加号" : "普通号"}）`);
  add("医事服务费", `¥${slot.fee_yuan}`);
  if (rAppt) add("原预约", `${rAppt.no}（${rAppt.doctorName} ${rAppt.date} ${HALF_NAMES[rAppt.half]} ${rAppt.time}）`);

  // 就诊人
  const sel = clear(byId("confirm-patient"));
  for (const p of state.patients) {
    sel.append(new Option(`${p.name} · ${maskPhone(p.phone)} · ${maskIdCard(p.id_card)}`, p.id));
  }
  if (rAppt) {
    ui.confirm.patientId = rAppt.patientId;
    sel.value = rAppt.patientId;
    sel.disabled = true;
  } else {
    sel.disabled = false;
    if (!ui.confirm.patientId || !state.patients.some((p) => p.id === ui.confirm.patientId)) {
      ui.confirm.patientId = state.patients[0]?.id || "";
    }
    sel.value = ui.confirm.patientId;
  }
  sel.onchange = () => {
    ui.confirm.patientId = sel.value;
    ui.confirm.error = null;
    renderConfirm({ path: "confirm", q: currentConfirmQ() });
  };

  // 限约名单提示
  const pid = ui.confirm.patientId;
  const limited = pid ? isLimited(state, pid, now, params) : false;
  const box = byId("confirm-limited");
  box.hidden = !limited;
  if (limited) {
    byId("confirm-limited-text").textContent =
      `该就诊人近 ${params.limited_window_days} 天内已退号 ${recentRefundCount(state, pid, now, params)} 次（达到 ${params.limited_cancel_threshold} 次），处于限约名单；仍要预约为其保留号源，请勾选确认后提交。`;
  }
  const chk = byId("confirm-limited-check");
  chk.checked = Boolean(ui.confirm.limitedChecked);
  chk.onchange = () => { ui.confirm.limitedChecked = chk.checked; };

  // 就诊须知
  const ul = byId("confirm-notice-list");
  if (!ul.dataset.built) {
    for (const t of copy.confirm.notices) ul.append(h("li", {}, t));
    ul.dataset.built = "1";
  }

  // 错误提示
  const errBox = byId("confirm-error");
  if (ui.confirm.error) {
    const e = ui.confirm.error;
    clear(errBox);
    errBox.dataset.code = e.code || "";
    errBox.append(h("strong", {}, `[${e.code}] ${e.message}`));
    if (e.conflicts && e.conflicts.length) {
      errBox.append(h("ul", {}, ...e.conflicts.map((c) => h("li", {}, conflictText(c)))));
    }
    errBox.hidden = false;
  } else {
    errBox.hidden = true;
    clear(errBox);
    delete errBox.dataset.code;
  }

  byId("confirm-submit").textContent = rAppt ? "提交改约" : "提交预约";
}

function onConfirmSubmit() {
  const slotKey = ui.confirm.slotKey;
  const rAppt = ui.confirm.rescheduleId
    ? state.appointments.find((a) => a.id === ui.confirm.rescheduleId && a.status === "booked")
    : null;
  const confirmLimited = Boolean(byId("confirm-limited-check").checked);
  let res;
  if (rAppt) res = rescheduleAndPromote(state, rAppt.id, slotKey, ctx());
  else res = bookAppointment(state, { patientId: ui.confirm.patientId, slotKey, confirmLimited }, ctx());

  if (!res.ok) {
    ui.confirm.error = { code: res.code, message: res.message, conflicts: res.conflicts || [], limit: res.limit || null };
    renderConfirm({ path: "confirm", q: currentConfirmQ() });
    return;
  }
  state = res.state;
  persist();
  ui.confirm.error = null;
  ui.confirm.result = {
    rescheduled: Boolean(rAppt),
    previous: rAppt ? rAppt.no : null,
    appointment: res.appointment,
    promoted: res.promoted || [],
  };
  renderConfirm({ path: "confirm", q: currentConfirmQ() });
  const pr = res.promoted || [];
  if (pr.length) {
    toast(`改约成功；原号源已由候补患者 ${patientName(pr[0].appointment.patientId)} 自动补位（${pr[0].appointment.no}）`, "success");
  } else {
    toast(rAppt ? `改约成功，新预约单 ${res.appointment.no}` : `预约成功，预约单号 ${res.appointment.no}`, "success");
  }
}

/* ------------------------------------------------------------------ 我的预约 */

function apptCard(a, st) {
  const canR = canRefund(a, now, params);
  const main = h("div", { class: "appt-card__main" },
    h("div", { class: "appt-card__head" },
      h("span", { class: "appt-card__no" }, a.no),
      h("span", { class: `tag tag--${st}` }, STATUS_TEXT[st]),
      a.source === "waitlist" ? h("span", { class: "tag" }, "候补补位") : null,
      a.rescheduledFrom ? h("span", { class: "tag" }, `改约自 ${a.rescheduledFrom}`) : null
    ),
    h("p", { class: "appt-card__doctor" }, `${a.doctorName} · ${a.title}`),
    h("p", { class: "appt-card__meta" }, `${subName(a.subId)} · ${majorName(a.majorId)}`),
    h("p", { class: "appt-card__meta" }, `${a.date} ${WEEKDAY_NAMES[wdOf(a.date)]} · ${HALF_NAMES[a.half]} ${a.time} · 第 ${pad2(a.seq)} 号${a.kind === "addon" ? "（加号）" : ""}`),
    h("p", { class: "appt-card__meta" }, `就诊人 ${patientName(a.patientId)} · 医事服务费 ¥${a.fee_yuan}`),
    st === "pending" ? h("p", { class: "appt-card__hint" }, `退号截止：${fmtDateTime(refundCutoff(a, params))}${canR ? "" : "（已截止）"}`) : null,
    a.refundReason ? h("p", { class: "appt-card__meta" }, `退号原因：${a.refundReason}${a.refundedAt ? ` · ${fmtDateTime(new Date(a.refundedAt))}` : ""}`) : null,
    a.cancelReason ? h("p", { class: "appt-card__meta" }, a.cancelReason) : null
  );
  const actions = st === "pending"
    ? h("div", { class: "row appt-card__actions" },
      h("button", {
        type: "button", class: "btn btn--small", dataset: { action: "reschedule", apptId: a.id },
        onclick: () => { location.hash = `#/slot?doctor=${a.doctorId}&reschedule=${a.id}`; },
      }, "改约"),
      h("button", {
        type: "button", class: "btn btn--small btn--danger-ghost", dataset: { action: "refund", apptId: a.id },
        disabled: !canR, onclick: () => openRefundModal(a),
      }, "退号")
    )
    : null;
  return h("article", { class: "appt-card", dataset: { apptId: a.id, status: st } }, main, actions);
}

function renderAppointments() {
  const rows = state.appointments.map((a) => ({ a, st: deriveStatus(a, now) }));
  const counts = { all: rows.length, pending: 0, completed: 0, refunded: 0, cancelled: 0 };
  for (const r of rows) counts[r.st] += 1;

  const tabs = clear(byId("appt-tabs"));
  for (const key of ["all", "pending", "completed", "refunded", "cancelled"]) {
    tabs.append(h("button", {
      type: "button", role: "tab", class: "pill-tab",
      "aria-selected": ui.apptTab === key ? "true" : "false",
      dataset: { tab: key },
      onclick: () => { ui.apptTab = key; renderAppointments(); },
    }, copy.appointments.tabs[key], " ", h("span", { class: "pill-tab__count" }, String(counts[key]))));
  }

  const filtered = rows
    .filter((r) => ui.apptTab === "all" || r.st === ui.apptTab)
    .sort((x, y) => (visitDateTime(y.a) - visitDateTime(x.a)) || y.a.createdAt.localeCompare(x.a.createdAt));

  const list = clear(byId("appt-list"));
  byId("appt-empty").hidden = filtered.length > 0;
  for (const { a, st } of filtered) list.append(apptCard(a, st));
}

function openRefundModal(a) {
  openModal({
    title: "确认退号",
    body: `${a.no} · ${a.doctorName} · ${a.date} ${HALF_NAMES[a.half]} ${a.time}。退号后号源立即释放；若该号源有人候补，队首将自动补位且不可撤回。`,
    okText: "确认退号",
    onOk: () => executeRefund(a.id),
  });
}

function executeRefund(apptId) {
  const res = refundAndPromote(state, apptId, ctx());
  if (!res.ok) {
    toast(`[${res.code}] ${res.message}`, "danger");
    return;
  }
  state = res.state;
  persist();
  const pr = res.promoted || [];
  if (pr.length) {
    const p = pr[0].appointment;
    toast(`已退号；候补患者 ${patientName(p.patientId)} 已自动补位（预约单 ${p.no}）`, "success");
  } else {
    toast("已退号，号源已释放", "success");
  }
  renderRoute(false);
}

/* ------------------------------------------------------------------ 候补队列 */

function waitlistCard(w) {
  const doc = doctorById.get(w.doctorId);
  const pos = w.status === "waiting" ? waitlistPosition(state, w.id) : 0;
  const appt = w.apptId ? state.appointments.find((a) => a.id === w.apptId) : null;
  return h("article", { class: "wl-card", dataset: { waitlistId: w.id, status: w.status } },
    h("div", { class: "wl-card__main" },
      h("p", { class: "wl-card__title" }, `${w.id} · ${doc ? `${doc.name} · ${doc.title}` : w.doctorId}`),
      h("p", { class: "wl-card__meta" }, `${subName(w.subId)} · ${majorName(w.majorId)} · ${w.date} ${WEEKDAY_NAMES[wdOf(w.date)]} ${HALF_NAMES[w.half]}`),
      h("p", { class: "wl-card__meta" }, `就诊人 ${patientName(w.patientId)} · 提交 ${fmtDateTime(new Date(w.createdAt))}${w.resolvedAt ? ` · 处理 ${fmtDateTime(new Date(w.resolvedAt))}` : ""}`),
      w.status === "waiting" ? h("p", { class: "wl-card__pos" }, `第 ${pos} 位 · 预估 ${waitlistEstimate(pos, params)}`) : null,
      w.status === "promoted" && appt ? h("p", { class: "wl-card__meta" }, `已自动补位生成预约单 ${appt.no}（${appt.date} ${HALF_NAMES[appt.half]} ${appt.time}）`) : null,
      w.note ? h("p", { class: "wl-card__meta" }, `放弃原因：${w.note}`) : null
    ),
    h("div", { class: "row" },
      h("span", { class: `tag tag--${w.status}` }, copy.waitlist.status[w.status] || w.status),
      w.status === "waiting"
        ? h("button", {
          type: "button", class: "btn btn--small", dataset: { action: "cancel-waitlist", waitlistId: w.id },
          onclick: () => openCancelWaitlist(w),
        }, "取消候补")
        : null
    )
  );
}

function renderWaitlist() {
  const entries = state.waitlist.slice().sort((x, y) => {
    const xw = x.status === "waiting";
    const yw = y.status === "waiting";
    if (xw !== yw) return xw ? -1 : 1;
    if (xw) return x.createdAt === y.createdAt ? x.id.localeCompare(y.id) : x.createdAt.localeCompare(y.createdAt);
    return (y.resolvedAt || "").localeCompare(x.resolvedAt || "");
  });
  const list = clear(byId("waitlist-list"));
  byId("waitlist-empty").hidden = entries.length > 0;
  for (const w of entries) list.append(waitlistCard(w));
}

function openCancelWaitlist(w) {
  openModal({
    title: "确认取消候补",
    body: `候补号 ${w.id}（${w.date} ${HALF_NAMES[w.half]}）。取消后位次释放给后面的人，不可撤回。`,
    okText: "取消候补",
    onOk: () => executeCancelWaitlist(w.id),
  });
}

function executeCancelWaitlist(entryId) {
  const res = cancelWaitlist(state, entryId, ctx());
  if (!res.ok) {
    toast(`[${res.code}] ${res.message}`, "danger");
    return;
  }
  state = res.state;
  persist();
  toast("已取消候补，位次已释放", "success");
  renderRoute(false);
}

/* ------------------------------------------------------------------ 统计对账 */

function fillTable(id, firstHeader, rows, totals) {
  const tbl = clear(byId(id));
  tbl.append(h("thead", {}, h("tr", {},
    h("th", { scope: "col" }, firstHeader),
    h("th", { scope: "col" }, "可放号数"),
    h("th", { scope: "col" }, "已约号数"),
    h("th", { scope: "col" }, "使用率"))));
  const tb = h("tbody");
  for (const r of rows) {
    tb.append(h("tr", {},
      h("td", {}, r.label),
      h("td", { class: "num" }, String(r.bookable)),
      h("td", { class: "num" }, String(r.booked)),
      h("td", { class: "num", dataset: { rateKey: r.key } }, r.rate.toFixed(2))));
  }
  tbl.append(tb);
  tbl.append(h("tfoot", {}, h("tr", {},
    h("td", {}, "合计"),
    h("td", { class: "num" }, String(totals.bookable)),
    h("td", { class: "num" }, String(totals.booked)),
    h("td", { class: "num" }, totals.rate.toFixed(2)))));
}

function renderStats() {
  const s = computeStats(state, slots, SEED, now);
  const cards = clear(byId("stats-cards"));
  const card = (label, value, sub) => h("div", { class: "stat-card" },
    h("p", { class: "stat-card__label" }, label),
    h("p", { class: "stat-card__value" }, value),
    h("p", { class: "stat-card__sub" }, sub));
  cards.append(
    card("号源使用率", s.totals.rate.toFixed(2), `${pctText(s.totals.rate)} · 已约 ${s.totals.booked} / 可放号 ${s.totals.bookable}`),
    card("候补成功率", s.waitlist.successRate.toFixed(2), `${pctText(s.waitlist.successRate)} · 补位 ${s.waitlist.promoted} / 候补 ${s.waitlist.total}`),
    card("停诊号源", String(s.totals.suspended), `全部号源 ${s.totals.slots}（分母已排除停诊）`),
    card("待就诊 / 已完成", `${s.appts.pending} / ${s.appts.completed}`, `已退号 ${s.appts.refunded} · 已取消 ${s.appts.cancelled}`)
  );

  fillTable("stats-major", "大科", s.byMajor, s.totals);
  fillTable("stats-title-tbl", "职称", s.byTitle, s.totals);
  fillTable("stats-half", "半天", s.byHalf, s.totals);

  const allOk = Object.values(s.reconciled).every(Boolean);
  const recon = byId("stats-recon");
  recon.classList.toggle("recon--bad", !allOk);
  recon.textContent = allOk
    ? `Σ 分组 = 合计，已对账：大科 / 职称 / 半天三组已约之和 = ${s.totals.booked}，可放号数之和 = ${s.totals.bookable}。`
    : "对账不一致：分组之和与合计不相等，请检查。";

  const small = clear(byId("stats-appts"));
  small.append(
    card("候补队列", `${s.waitlist.waiting} 等待`, `已补位 ${s.waitlist.promoted} · 已取消 ${s.waitlist.cancelled} · 已放弃 ${s.waitlist.dropped} · 总数 ${s.waitlist.total}`),
    card("全部号源", String(s.totals.slots), `停诊 ${s.totals.suspended} · 可放号 ${s.totals.bookable}`),
    card("已约号数", String(s.totals.booked), "状态为 booked 的预约单占用的号源数"),
    card("号源窗口", `${s.window.from} 至 ${s.window.to}`, `放号窗口 ${params.release_window_days} 天，今天 07:30 后当日号已过时`)
  );
}

/* ------------------------------------------------------------------ 就诊人 */

function renderPatients() {
  const ul = clear(byId("patient-list"));
  for (const p of state.patients) {
    ul.append(h("li", { class: "patient-item", dataset: { patientId: p.id } },
      h("span", { class: "patient-item__name" }, p.name, " ", SAMPLE_IDS.has(p.id) ? h("span", { class: "tag" }, "示例") : null),
      h("span", { class: "patient-item__meta" }, `${maskIdCard(p.id_card)} · ${maskPhone(p.phone)}`)
    ));
  }
}

function onPatientSubmit(ev) {
  ev.preventDefault();
  const name = byId("pf-name").value;
  const id_card = byId("pf-id").value;
  const phone = byId("pf-phone").value;
  const box = byId("pf-errors");
  const res = validatePatient({ name, id_card, phone }, state.patients);
  if (!res.ok) {
    box.hidden = false;
    box.dataset.code = res.code;
    clear(box).append(h("strong", {}, `[${res.code}] ${res.message}`));
    const fieldId = { INVALID_NAME: "pf-name", INVALID_IDCARD: "pf-id", PATIENT_DUPLICATE: "pf-id", INVALID_PHONE: "pf-phone" }[res.code];
    for (const id of ["pf-name", "pf-id", "pf-phone"]) byId(id).removeAttribute("aria-invalid");
    if (fieldId) byId(fieldId).setAttribute("aria-invalid", "true");
    return;
  }
  for (const id of ["pf-name", "pf-id", "pf-phone"]) byId(id).removeAttribute("aria-invalid");
  box.hidden = true;
  delete box.dataset.code;
  clear(box);

  const next = JSON.parse(JSON.stringify(state));
  const id = `P${String(next.nextPatientSeq || 1).padStart(3, "0")}`;
  next.nextPatientSeq = (next.nextPatientSeq || 1) + 1;
  next.patients.push({ id, ...res.patient });
  state = next;
  persist();
  ui.confirm.patientId = id;
  byId("pf-name").value = "";
  byId("pf-id").value = "";
  byId("pf-phone").value = "";
  toast(`已保存就诊人 ${res.patient.name}（${id}）`, "success");
  renderPatients();
}

/* ------------------------------------------------------------------ 测试辅助接口（非必做） */

function commit(res) {
  if (!res.ok) return { ok: false, code: res.code, message: res.message, conflicts: res.conflicts || [] };
  state = res.state;
  persist();
  renderRoute(false);
  const out = { ok: true, code: "OK" };
  if (res.appointment) { out.appointment = res.appointment; out.no = res.appointment.no; }
  if (res.entry) out.entry = res.entry;
  if (res.promoted) out.promoted = res.promoted.map((p) => ({ waitlistId: p.waitlistId, appointment: p.appointment, no: p.appointment.no }));
  if (res.released) out.released = res.released;
  return out;
}

function resolvePatient(ref) {
  if (typeof ref === "number") return state.patients[ref];
  return state.patients.find((p) => p.id === ref);
}

window.__XC__ = {
  version: "1.0",
  state: () => state,
  slots: () => slots,
  stats: () => computeStats(state, slots, SEED, now),
  now: () => now.toISOString(),
  resolvePatient,
  book(patientRef, slotKey, opts = {}) {
    const p = resolvePatient(patientRef);
    return commit(bookAppointment(state, { patientId: p ? p.id : patientRef, slotKey, ...opts }, ctx()));
  },
  refund(apptId) { return commit(refundAndPromote(state, apptId, ctx())); },
  reschedule(apptId, slotKey) { return commit(rescheduleAndPromote(state, apptId, slotKey, ctx())); },
  joinWaitlist(patientRef, doctorId, date, half) {
    const p = resolvePatient(patientRef);
    return commit(joinWaitlist(state, { patientId: p ? p.id : patientRef, doctorId, date, half }, ctx()));
  },
  cancelWaitlist(entryId) { return commit(cancelWaitlist(state, entryId, ctx())); },
  addPatient(input) {
    const res = validatePatient(input, state.patients);
    if (!res.ok) return { ok: false, code: res.code, message: res.message };
    const next = JSON.parse(JSON.stringify(state));
    const id = `P${String(next.nextPatientSeq || 1).padStart(3, "0")}`;
    next.nextPatientSeq = (next.nextPatientSeq || 1) + 1;
    next.patients.push({ id, ...res.patient });
    state = next;
    persist();
    renderRoute(false);
    return { ok: true, code: "OK", patient: { id, ...res.patient } };
  },
  reset() {
    state = emptyState(SEED);
    persist();
    ui.confirm.routeKey = null;
    renderRoute(false);
    return true;
  },
  setClock(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    now = d;
    slots = buildSlots(doctors, params, now);
    ui.slot.date = null;
    ui.slot.half = null;
    renderRoute(false);
    return now.toISOString();
  },
  setFilter(f) {
    Object.assign(ui.filters, f);
    renderRoute(false);
    return { ...ui.filters };
  },
  goto(hash) { location.hash = hash; },
  refresh() { renderRoute(false); },
};

/* ------------------------------------------------------------------ 启动 */

function init() {
  byId("confirm-submit").addEventListener("click", onConfirmSubmit);
  byId("patient-form").addEventListener("submit", onPatientSubmit);
  byId("modal-cancel").addEventListener("click", closeModal);
  byId("modal-ok").addEventListener("click", () => {
    const fn = modalOnOk;
    closeModal();
    if (fn) fn();
  });
  byId("modal").addEventListener("close", () => { modalOnOk = null; });
  byId("modal").addEventListener("click", (ev) => { if (ev.target === byId("modal")) closeModal(); });
  window.addEventListener("hashchange", () => renderRoute(true));
  if (!location.hash) history.replaceState(null, "", "#/home");
  renderRoute(false);
}

init();
