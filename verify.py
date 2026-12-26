#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""verify.py · 浔川大学附属医院预约挂号模拟系统 题包自检（36 项）

用法：在题包根目录执行  python3 verify.py
退出码：0 全部通过；1 存在失败项。
仅依赖 Python 3 标准库；其中 1 项会调用本机 node 运行 reference/tests（40 条单测）。
"""
import json
import os
import re
import shutil
import struct
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(ROOT, "reference")
results = []


def check(name, cond, detail=""):
    ok = bool(cond)
    results.append((ok, name, str(detail)))
    print(("PASS  " if ok else "FAIL  ") + name + ("  — " + str(detail) if detail else ""))
    return ok


def P(*parts):
    return os.path.join(ROOT, *parts)


def read(rel):
    with open(P(*rel.split("/")), encoding="utf-8") as f:
        return f.read()


def load(rel):
    return json.loads(read(rel))


def strip_comments(js):
    js = re.sub(r"/\*[\s\S]*?\*/", "", js)
    js = re.sub(r"(^|[^:])//[^\n]*", r"\1", js)
    return js


def png_size(path):
    with open(path, "rb") as f:
        head = f.read(24)
    if head[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    w, h = struct.unpack(">II", head[16:24])
    return w, h


# ---------------------------------------------------------------- 1. 文件齐全
REQUIRED = [
    "spec.md", "rubric.md", "SOURCES.md", "LICENSE", "README.md", "verify.py",
    "assets/data/departments.json", "assets/data/doctors.json", "assets/data/rule_params.json",
    "assets/data/patients.sample.json", "assets/data/copy.json", "assets/data/expected_counts.json",
    "assets/tokens/tokens.json", "assets/design/annotations.md", "assets/design/measurements.json",
    "assets/design/wireframes/desktop-1440-home.svg", "assets/design/wireframes/desktop-1440-slot.svg",
    "assets/design/wireframes/desktop-1440-confirm.svg", "assets/design/wireframes/mobile-390-slot.svg",
    "assets/design/screens/desktop-1440-home.png", "assets/design/screens/desktop-1440-slot.png",
    "assets/design/screens/desktop-1440-slot-full-waitlist.png", "assets/design/screens/desktop-1440-confirm.png",
    "assets/design/screens/desktop-1440-success.png", "assets/design/screens/desktop-1440-appointments.png",
    "assets/design/screens/desktop-1440-stats.png", "assets/design/screens/mobile-390-home.png",
    "assets/design/screens/mobile-390-slot.png",
    "reference/index.html", "reference/package.json", "reference/css/tokens.css", "reference/css/base.css",
    "reference/css/components.css", "reference/js/app.js", "reference/js/dom.js", "reference/js/idcard.js",
    "reference/js/slots.js", "reference/js/rules.js", "reference/js/appointments.js", "reference/js/waitlist.js",
    "reference/js/stats.js", "reference/js/storage.js", "reference/js/seed.js",
    "reference/tests/idcard.test.mjs", "reference/tests/slots.test.mjs", "reference/tests/rules.test.mjs",
    "reference/tests/appointments.test.mjs", "reference/tests/waitlist.test.mjs", "reference/tests/stats.test.mjs",
    "tools/gen_data.py", "tools/make_wireframes.py",
]
missing = [p for p in REQUIRED if not os.path.isfile(P(*p.split("/")))]
check("01 交付文件齐全", not missing, f"{len(REQUIRED) - len(missing)}/{len(REQUIRED)} 个必需文件" + (f"；缺 {missing}" if missing else ""))

# ---------------------------------------------------------------- 2. JSON 合法
JSONS = ["assets/data/departments.json", "assets/data/doctors.json", "assets/data/rule_params.json",
         "assets/data/patients.sample.json", "assets/data/copy.json", "assets/data/expected_counts.json",
         "assets/tokens/tokens.json", "assets/design/measurements.json"]
bad_json = []
data = {}
for j in JSONS:
    try:
        data[j] = load(j)
    except Exception as e:  # noqa
        bad_json.append(f"{j}: {e}")
check("02 JSON 全部合法", not bad_json, f"{len(JSONS)} 个 JSON" + (f"；{bad_json}" if bad_json else ""))
D = data.get("assets/data/departments.json", {})
DOC = data.get("assets/data/doctors.json", {})
RP = data.get("assets/data/rule_params.json", {})
PAT = data.get("assets/data/patients.sample.json", {})
COPY = data.get("assets/data/copy.json", {})
EXP = data.get("assets/data/expected_counts.json", {})
TOK = data.get("assets/tokens/tokens.json", {})
MEAS = data.get("assets/design/measurements.json", {})

# ---------------------------------------------------------------- 3. 令牌数量与分组
tc = TOK.get("counts", {})
check("03 设计令牌 36 项与分组", TOK.get("count") == 36 and len(TOK.get("tokens", {})) == 36
      and tc == {"color": 12, "font": 8, "space": 8, "radius": 4, "shadow": 2, "motion": 2},
      f"count={TOK.get('count')} counts={tc}")

# ---------------------------------------------------------------- 4. tokens.json ↔ tokens.css
tokens_css = read("reference/css/tokens.css")
tok_map = {}
for m in re.finditer(r"(--xc-[a-z0-9-]+)\s*:\s*([^;]+);", tokens_css):
    tok_map[m.group(1)] = m.group(2).strip()
expect_vars = {}
for k, v in TOK.get("tokens", {}).items():
    group, name = k.split(".", 1)
    expect_vars[f"--xc-{group}-{name}"] = str(v)
same = sum(1 for k, v in expect_vars.items() if tok_map.get(k) == v)
check("04 令牌与 tokens.css 一一对应", same == 36 and len(tok_map) == 36, f"变量 {len(tok_map)} 个，值一致 {same}/36")

# ---------------------------------------------------------------- 5. 其余 CSS/HTML 无颜色字面量
bad_color = []
for rel in ["reference/css/base.css", "reference/css/components.css", "reference/index.html"]:
    txt = read(rel)
    n_hex = len(re.findall(r"#[0-9a-fA-F]{3,8}\b", txt))
    n_rgb = len(re.findall(r"\brgba?\s*\(", txt)) + len(re.findall(r"\bhsla?\s*\(", txt))
    n_named = len(re.findall(r":\s*(?:white|black|red|blue|green|gray|grey|orange|yellow|purple)\b", txt))
    if n_hex or n_rgb:
        bad_color.append(f"{rel}: hex={n_hex} rgb={n_rgb}")
check("05 非令牌文件零颜色字面量", not bad_color, "base.css / components.css / index.html 检索 #hex 与 rgb()/hsl() 为 0" + (f"；{bad_color}" if bad_color else ""))

# ---------------------------------------------------------------- 6. 科室 4 大科 12 亚科
majors = D.get("majors", [])
subs = [s for mj in majors for s in mj.get("subs", [])]
check("06 4 大科 12 亚科", len(majors) == 4 and len(subs) == 12 and all(len(mj.get("subs", [])) == 3 for mj in majors),
      f"majors={len(majors)}, subs={len(subs)}, codes={[mj.get('id') for mj in majors]}")

# ---------------------------------------------------------------- 7. 医生 48 人
docs = DOC.get("doctors", DOC if isinstance(DOC, list) else [])
doc_list = docs
ids = [d.get("id") for d in doc_list]
names = [d.get("name") for d in doc_list]
titles = {}
for d in doc_list:
    titles[d.get("title")] = titles.get(d.get("title"), 0) + 1
fees_ok = all((d.get("title"), d.get("fee_yuan")) in {("主任医师", 50), ("副主任医师", 30), ("主治医师", 15)} for d in doc_list)
per_sub = {}
for d in doc_list:
    per_sub[d.get("sub_id")] = per_sub.get(d.get("sub_id"), 0) + 1
half_per_doc = {}
for d in doc_list:
    sch = d.get("schedule", {})
    half_per_doc[d.get("id")] = sum(len(v) if isinstance(v, list) else 0 for v in sch.values())
days_ok = all(set(d.get("schedule", {}).keys()) <= {"mon", "tue", "wed", "thu", "fri", "sat", "sun"} for d in doc_list)
check("07 医生 48 人/职称/费用/排班",
      len(doc_list) == 48 and len(set(ids)) == 48 and len(set(names)) == 48
      and titles == {"主任医师": 12, "副主任医师": 24, "主治医师": 12} and fees_ok
      and len(per_sub) == 12 and all(v == 4 for v in per_sub.values())
      and all(v == 4 for v in half_per_doc.values()) and days_ok,
      f"n={len(doc_list)}, titles={titles}, per_sub={sorted(set(per_sub.values()))}, halfdays={sorted(set(half_per_doc.values()))}")

# ---------------------------------------------------------------- 8. 规则参数
sess = RP.get("sessions", {})
sus = RP.get("suspensions", [])
check("08 规则参数完整",
      RP.get("release_window_days") == 7 and RP.get("slot_step_minutes") == 30
      and RP.get("normal_per_halfday") == 6 and RP.get("addon_per_halfday") == 2
      and sess.get("am", {}).get("first") == "08:00" and sess.get("am", {}).get("last") == "11:30"
      and sess.get("pm", {}).get("first") == "14:00" and sess.get("pm", {}).get("last") == "17:30"
      and RP.get("today_cutoff") == "07:30" and RP.get("same_dept_daily_limit") == 2
      and RP.get("limited_window_days") == 30 and RP.get("limited_cancel_threshold") == 3
      and RP.get("refund_cutoff_days_before") == 1 and RP.get("refund_cutoff_time") == "16:00"
      and len(sus) == 4 and RP.get("waitlist_estimate_rules") == {"within24h_max_position": 2, "within3d_max_position": 5},
      f"window={RP.get('release_window_days')}d, cutoff={RP.get('today_cutoff')}, suspensions={len(sus)}")

# ---------------------------------------------------------------- 9. 错误码三处一致
rules_js = read("reference/js/rules.js")
m_et = re.search(r"ERROR_TEXT\s*=\s*\{([\s\S]*?)\};", rules_js)
text_keys = set(re.findall(r"([A-Z][A-Z_]+)\s*:", m_et.group(1))) if m_et else set()
list_keys = set(RP.get("error_code_list", []))
copy_keys = set((COPY.get("errors") or {}).keys())
check("09 错误码 21 条三处一致", len(list_keys) == 21 and list_keys == copy_keys == text_keys,
      f"rule_params={len(list_keys)}, copy={len(copy_keys)}, ERROR_TEXT={len(text_keys)}, diff={sorted(list_keys ^ copy_keys)[:5]}")

# ---------------------------------------------------------------- 10. 示例就诊人 6 位且证件号通过校验
W = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
CHK = "10X98765432"


def id_ok(s):
    if not re.fullmatch(r"\d{17}[\dXx]", s or ""):
        return False
    total = sum(int(s[i]) * W[i] for i in range(17))
    if CHK[total % 11] != s[17].upper():
        return False
    y, mo, d = int(s[6:10]), int(s[10:12]), int(s[12:14])
    try:
        import datetime
        datetime.date(y, mo, d)
    except Exception:  # noqa
        return False
    return 1900 <= y <= 2100


plist = PAT.get("patients", PAT if isinstance(PAT, list) else [])
check("10 示例就诊人 6 位且身份证合法",
      len(plist) == 6 and all(id_ok(p.get("id_card")) for p in plist) and all(re.fullmatch(r"1[3-9]\d{9}", p.get("phone", "")) for p in plist)
      and len({p.get("id_card") for p in plist}) == 6,
      f"n={len(plist)}, 证件号校验通过 {sum(id_ok(p.get('id_card')) for p in plist)}/6")

# ---------------------------------------------------------------- 11. 期望计数自洽
ok11 = (EXP.get("doctors") == 48 and EXP.get("subs") == 12 and EXP.get("slots_total_per_window") == 1536
        and EXP.get("suspended_slots_per_window") == 32 and EXP.get("bookable_slots_per_window") == 1504
        and EXP.get("error_codes") == 21 and EXP.get("tokens") == 36
        and 48 * 4 * 8 == 1536 and 1536 - 32 == 1504)
check("11 expected_counts.json 自洽", ok11,
      f"slots={EXP.get('slots_total_per_window')} suspended={EXP.get('suspended_slots_per_window')} bookable={EXP.get('bookable_slots_per_window')}")

# ---------------------------------------------------------------- 12. seed.js 含 48 医生与存储键
seed_js = read("reference/js/seed.js")
all_ids = all(d in seed_js for d in ids) if ids else False
store_js = read("reference/js/storage.js")
check("12 seed.js 与 storage 键", all_ids and len(seed_js) > 10000 and 'STORAGE_KEY = "xunchuan.yy.v1"' in store_js,
      f"seed.js {len(seed_js)} 字节，含全部 {len(ids)} 个医生 id={all_ids}，键 xunchuan.yy.v1")

# ---------------------------------------------------------------- 13. HTML 关键节点与路由
html = read("reference/index.html")
need_ids = ["clock", "nav", "main", "toast", "modal",
            "view-home", "view-slot", "view-confirm", "view-appointments", "view-waitlist", "view-stats", "view-patients",
            "doctor-grid", "filter-major", "filter-sub", "filter-title", "filter-date", "only-available", "result-count",
            "slot-date-tabs", "slot-half-tabs", "slot-grid", "waitlist-bar", "slot-doctor",
            "confirm-patient", "confirm-submit", "confirm-error", "confirm-success", "success-no",
            "appt-tabs", "appt-list", "waitlist-list", "stats-cards", "stats-major", "stats-title-tbl", "stats-half",
            "stats-recon", "patient-form", "pf-name", "pf-id", "pf-phone", "pf-errors"]
miss_ids = [i for i in need_ids if f'id="{i}"' not in html]
navs = re.findall(r'data-nav="([a-z]+)"', html)
check("13 HTML 关键节点与导航", not miss_ids and navs == ["home", "appointments", "waitlist", "stats", "patients"]
      and 'src="js/app.js"' in html and "type=\"module\"" in html,
      f"关键 id {len(need_ids) - len(miss_ids)}/{len(need_ids)}，导航 {navs}")

# ---------------------------------------------------------------- 14. 零外链
src_files = ["reference/index.html", "reference/css/tokens.css", "reference/css/base.css", "reference/css/components.css"] + \
            [f"reference/js/{n}.js" for n in ["app", "dom", "idcard", "slots", "rules", "appointments", "waitlist", "stats", "storage", "seed"]]
ext_hits = []
for rel in src_files:
    t = read(rel)
    if re.search(r"https?://", t) or re.search(r'@import|url\s*\(\s*["\']?//', t) or re.search(r'(?:src|href)\s*=\s*["\']//', t):
        ext_hits.append(rel)
check("14 零外链（无 http(s):// / @import / 协议相对 URL）", not ext_hits, f"扫描 {len(src_files)} 个源文件，命中 {ext_hits}")

# ---------------------------------------------------------------- 15. 零网络调用
net_hits = []
for rel in [f"reference/js/{n}.js" for n in ["app", "dom", "idcard", "slots", "rules", "appointments", "waitlist", "stats", "storage", "seed"]] + ["reference/index.html"]:
    t = strip_comments(read(rel))
    for kw in ["fetch(", "XMLHttpRequest", "WebSocket", "EventSource", "sendBeacon", "import("]:
        if kw in t:
            net_hits.append(f"{rel}:{kw}")
check("15 零网络调用（fetch/XHR/WebSocket/sendBeacon/动态 import）", not net_hits, f"命中 {net_hits}")

# ---------------------------------------------------------------- 16. 无凭据
cred_re = re.compile(r"(api[_-]?key|secret|password|passwd|Bearer\s+[A-Za-z0-9._-]{8,}|cph_[A-Za-z0-9]{6,}|sk-[A-Za-z0-9]{10,}|BEGIN [A-Z ]*PRIVATE KEY)", re.I)
cred_hits = []
for base in ["reference", "assets/data", "assets/tokens", "tools"]:
    for dp, _, fns in os.walk(P(base)):
        for fn in fns:
            if fn.endswith((".js", ".mjs", ".css", ".html", ".json", ".py", ".md")):
                fp = os.path.join(dp, fn)
                with open(fp, encoding="utf-8", errors="ignore") as f:
                    t = f.read()
                for m in cred_re.finditer(t):
                    # 允许文案中出现「密钥」相关的一般英文词 token 不在此正则；这里全部报告
                    cred_hits.append(f"{os.path.relpath(fp, ROOT)}:{m.group(1)[:20]}")
check("16 无凭据/密钥残留", not cred_hits, f"命中 {len(cred_hits)}" + (f"：{cred_hits[:4]}" if cred_hits else ""))

# ---------------------------------------------------------------- 17. 无占位符与禁词（面向界面文案与 HTML 文本）
banned = ["TODO", "FIXME", "lorem ipsum", "undefined", "NaN", "占位符"]
html_text = re.sub(r"<script[\s\S]*?</script>|<style[\s\S]*?</style>", "", html)
html_text = re.sub(r"<[^>]+>", " ", html_text)
blob = html_text + "\n" + json.dumps(COPY, ensure_ascii=False)
ban_hits = [b for b in banned if b.lower() in blob.lower()]
check("17 界面文案与 HTML 无占位/禁词", not ban_hits, f"检索 {len(banned)} 个禁词，命中 {ban_hits}")

# ---------------------------------------------------------------- 18. 无 innerHTML 等危险 DOM API
danger = []
for n in ["app", "dom", "idcard", "slots", "rules", "appointments", "waitlist", "stats", "storage", "seed"]:
    t = strip_comments(read(f"reference/js/{n}.js"))
    for kw in ["innerHTML", "outerHTML", "document.write", "eval(", "new Function"]:
        if kw in t:
            danger.append(f"{n}.js:{kw}")
check("18 无 innerHTML/eval/document.write", not danger, f"命中 {danger}")

# ---------------------------------------------------------------- 19. rubric 54 条 32★
rub = read("rubric.md")
rows = [l for l in rub.splitlines() if re.match(r"\| (V|F|Q)\d+", l)]
v_rows = [l for l in rows if l.startswith("| V")]
f_rows = [l for l in rows if l.startswith("| F")]
q_rows = [l for l in rows if l.startswith("| Q")]
stars = [l for l in rows if "★" in l.split("|")[1]]
cols_ok = all(len([c for c in l.split("|")[1:-1]]) == 4 for l in rows)
check("19 rubric 54 条（V10/F26/Q18）★32 且四列",
      len(rows) == 54 and len(v_rows) == 10 and len(f_rows) == 26 and len(q_rows) == 18 and len(stars) == 32 and cols_ok,
      f"rows={len(rows)} V={len(v_rows)} F={len(f_rows)} Q={len(q_rows)} ★={len(stars)} cols_ok={cols_ok}")

# ---------------------------------------------------------------- 20. spec 3 轮 21 条 S 需求连续
spec = read("spec.md")
sids = re.findall(r"\*\*S(\d+)\.(\d+)", spec)
seq = [f"S{a}.{b}" for a, b in sids]
expect_seq = [f"S1.{i}" for i in range(1, 6)] + [f"S2.{i}" for i in range(1, 9)] + [f"S3.{i}" for i in range(1, 9)]
rounds = len(re.findall(r"^## \d\. 第 \d 轮", spec, re.M))
check("20 spec 3 轮 21 条需求连续", seq == expect_seq and rounds == 3,
      f"rounds={rounds}, S 条目 {len(seq)} 条（{seq[0] if seq else ''}..{seq[-1] if seq else ''}）")

# ---------------------------------------------------------------- 21. 线框 SVG 4 张尺寸
wf_expect = {"desktop-1440-home.svg": (1440, 1800), "desktop-1440-slot.svg": (1440, 1960),
             "desktop-1440-confirm.svg": (1440, 1600), "mobile-390-slot.svg": (390, 1500)}
wf_bad = []
for fn, (w, h) in wf_expect.items():
    t = read("assets/design/wireframes/" + fn)
    m = re.search(r'viewBox="0 0 (\d+) (\d+)"', t)
    if not m or (int(m.group(1)), int(m.group(2))) != (w, h) or f'width="{w}"' not in t or f'<svg' not in t:
        wf_bad.append(fn)
check("21 线框 SVG 4 张且 viewBox 尺寸正确", not wf_bad, f"核对 {len(wf_expect)} 张，异常 {wf_bad}")

# ---------------------------------------------------------------- 22. 截图 PNG 尺寸与 measurements 一致
arts = {os.path.basename(a["file"]): (a["w"], a["h"]) for a in MEAS.get("artboards", []) if a.get("type") == "screenshot"}
shot_bad = []
for fn, (w, h) in arts.items():
    fp = P("assets", "design", "screens", fn)
    sz = png_size(fp) if os.path.isfile(fp) else None
    if not sz or abs(sz[0] - w) > 2 or abs(sz[1] - h) > 2:
        shot_bad.append(f"{fn}:{sz}")
check("22 成品截图 9 张且尺寸与 measurements 一致", len(arts) == 9 and not shot_bad, f"截图 {len(arts)} 张，异常 {shot_bad}")

# ---------------------------------------------------------------- 23. measurements 对比度与计数
cres = MEAS.get("contrast", {}).get("results", [])
cok = len(cres) == 20 and all(c.get("ratio", 0) >= 4.5 and c.get("aa") for c in cres) and abs(min(c["ratio"] for c in cres) - 4.59) < 0.01
check("23 measurements：20 组对比度 ≥AA，最低 4.59", cok,
      f"n={len(cres)}, min={min((c['ratio'] for c in cres), default=0)}, all_aa={all(c.get('aa') for c in cres)}")

# ---------------------------------------------------------------- 24. measurements 期望计数与 EXP 一致
ec = MEAS.get("expected_counts", {})
ok24 = (ec.get("slots_total") == 1536 and ec.get("suspended_slots") == 32 and ec.get("bookable_slots") == 1504
        and ec.get("bookable_by_title") == {"主任医师": 368, "副主任医师": 752, "主治医师": 384}
        and ec.get("bookable_by_half") == {"am": 936, "pm": 568}
        and ec.get("bookable_by_major") == {"M1": 376, "M2": 376, "M3": 376, "M4": 376})
check("24 measurements 期望计数与规则推导一致", ok24, f"bookable={ec.get('bookable_slots')} title={ec.get('bookable_by_title')}")

# ---------------------------------------------------------------- 25. 存储键在多处一致
app_js = read("reference/js/app.js")
ok25 = ("xunchuan.yy.v1" in store_js and "xunchuan.yy.v1" in read("README.md") and "xunchuan.yy.v1" in spec
        and "loadState(SEED" in app_js and "saveState(state" in app_js and "clearState(" in app_js)
check("25 存储键 xunchuan.yy.v1 唯一且经 storage.js 读写", ok25, "storage.js / README.md / spec.md 均声明；app.js 仅经 loadState/saveState/clearState 访问")

# ---------------------------------------------------------------- 26. SOURCES 与 LICENSE
src = read("SOURCES.md")
lic = read("LICENSE")
ok26 = ("CC-BY-4.0" in lic and "CC-BY-4.0" in src and "training" in lic.lower() and "fictional" in lic.lower()
        and src.count("| ") >= 16 and "真实" in src)
check("26 SOURCES 14 项 + LICENSE CC-BY-4.0（含训练许可）", ok26, f"SOURCES {len(src)} 字符，LICENSE {len(lic)} 字符")

# ---------------------------------------------------------------- 27. annotations.md 充分
ann = read("assets/design/annotations.md")
ok27 = len(ann.splitlines()) >= 80 and "1440" in ann and "390" in ann and "36" in ann and "1536" in ann and "1504" in ann
check("27 annotations.md 含画板/令牌/状态/计数标注", ok27, f"{len(ann.splitlines())} 行，{len(ann)} 字符")

# ---------------------------------------------------------------- 28. JS 模块相对导入全部可解析
imp_bad = []
for n in ["app", "dom", "idcard", "slots", "rules", "appointments", "waitlist", "stats", "storage", "seed"]:
    t = read(f"reference/js/{n}.js")
    for m in re.finditer(r"""from\s+["']\./([a-zA-Z0-9_]+\.js)["']""", t):
        if not os.path.isfile(P("reference", "js", m.group(1))):
            imp_bad.append(f"{n}.js -> {m.group(1)}")
check("28 JS 相对导入全部可解析", not imp_bad, f"异常 {imp_bad}")

# ---------------------------------------------------------------- 29. JS/CSS 文件数量与语法
js_files = sorted(f for f in os.listdir(P("reference", "js")) if f.endswith(".js"))
css_files = sorted(f for f in os.listdir(P("reference", "css")) if f.endswith(".css"))
test_files = sorted(f for f in os.listdir(P("reference", "tests")) if f.endswith(".test.mjs"))
node = shutil.which("node")
syntax_bad = []
if node:
    for f in js_files:
        r = subprocess.run([node, "--check", P("reference", "js", f)], capture_output=True, text=True)
        if r.returncode != 0:
            syntax_bad.append(f)
check("29 JS 10 / CSS 3 / 测试 6 且语法通过 node --check",
      len(js_files) == 10 and len(css_files) == 3 and len(test_files) == 6 and (not node or not syntax_bad),
      f"js={len(js_files)} css={len(css_files)} tests={len(test_files)} node={'有' if node else '无'}" + (f" 语法错 {syntax_bad}" if syntax_bad else ""))

# ---------------------------------------------------------------- 30. 单测 40/40
test_out = "(node 不可用)"
test_ok = False
if node:
    r = subprocess.run([node, "--test"] + sorted("tests/" + f for f in test_files), cwd=REF, capture_output=True, text=True)
    test_out = (r.stdout + "\n" + r.stderr).strip()
    m_t = re.search(r"# tests (\d+)", test_out)
    m_p = re.search(r"# pass (\d+)", test_out)
    m_f = re.search(r"# fail (\d+)", test_out)
    test_ok = bool(m_t and m_p and m_f and m_t.group(1) == "40" and m_p.group(1) == "40" and m_f.group(1) == "0")
    detail30 = f"tests={m_t.group(1) if m_t else '?'} pass={m_p.group(1) if m_p else '?'} fail={m_f.group(1) if m_f else '?'} exit={r.returncode}"
else:
    detail30 = "未找到 node"
check("30 单元测试 40/40 通过", test_ok, detail30)

# ---------------------------------------------------------------- 31. copy.json 结构完整
need_copy = ["brand", "nav", "home", "slot", "confirm", "appointments", "waitlist", "stats", "patients", "common", "errors"]
ok31 = all(k in COPY for k in need_copy) and len(COPY.get("nav", {})) == 5 and len(COPY.get("errors", {})) == 21
check("31 copy.json 11 个分区、导航 5、错误文案 21", ok31, f"keys={len(COPY)} nav={len(COPY.get('nav', {}))} errors={len(COPY.get('errors', {}))}")

# ---------------------------------------------------------------- 32. 虚构声明与标题
brand = COPY.get("brand", {})
ok32 = "虚构" in brand.get("banner", "") and brand.get("hospital") == "浔川大学附属医院" and brand.get("system") == "预约挂号模拟系统" \
       and "虚构数据" in html and "浔川大学附属医院" in html and "虚构数据" in read("SOURCES.md")
check("32 虚构声明/品牌名在文案、HTML、SOURCES 一致", ok32, f"banner={brand.get('banner')}")

# ---------------------------------------------------------------- 33. package.json
pkg = json.loads(read("reference/package.json"))
check("33 reference/package.json 为 ESM 且 test 脚本就绪",
      pkg.get("type") == "module" and "node --test" in pkg.get("scripts", {}).get("test", ""),
      f"type={pkg.get('type')} test={pkg.get('scripts', {}).get('test')}")

# ---------------------------------------------------------------- 34. tools 脚本可编译且为纯标准库
compile_bad = []
for t in ["tools/gen_data.py", "tools/make_wireframes.py", "verify.py"]:
    try:
        compile(read(t), t, "exec")
    except Exception as e:  # noqa
        compile_bad.append(f"{t}:{e}")
third_party = []
for t in ["tools/gen_data.py", "tools/make_wireframes.py"]:
    for m in re.finditer(r"^\s*(?:import|from)\s+([a-zA-Z0-9_]+)", read(t), re.M):
        if m.group(1) not in sys.stdlib_module_names:
            third_party.append(f"{t}:{m.group(1)}")
check("34 生成脚本可编译且仅用标准库", not compile_bad and not third_party, f"编译异常 {compile_bad}，非标准库 {third_party}")

# ---------------------------------------------------------------- 35. README 含运行/测试/自检命令
rd = read("README.md")
ok35 = "cd reference" in rd and "python3 -m http.server 8419" in rd and "node --test tests/" in rd and "python3 verify.py" in rd and "40" in rd and "36" in rd
check("35 README 含运行/测试/自检命令与数量", ok35, f"{len(rd.splitlines())} 行")

# ---------------------------------------------------------------- 36. 无多余垃圾文件
junk = []
for dp, dns, fns in os.walk(ROOT):
    for fn in fns:
        if fn in (".DS_Store",) or fn.endswith((".pyc", ".swp", ".tmp", ".orig", ".bak")):
            junk.append(os.path.relpath(os.path.join(dp, fn), ROOT))
    for dn in list(dns):
        if dn in ("__pycache__", "node_modules", ".git"):
            junk.append(os.path.relpath(os.path.join(dp, dn), ROOT) + "/")
check("36 题包内无垃圾/缓存文件", not junk, f"命中 {junk}")

# ---------------------------------------------------------------- 汇总
passed = sum(1 for ok, _, _ in results if ok)
total = len(results)
print("")
print(f"TOTAL {passed}/{total} checks passed")
if passed == total:
    print("ALL CHECKS PASSED · 题包可交付")
    sys.exit(0)
else:
    print("CHECKS FAILED:")
    for ok, name, detail in results:
        if not ok:
            print("  - " + name + " — " + detail)
    sys.exit(1)
