# 浔川大学附属医院预约挂号模拟系统 · Visual Coding 题包

> ClawHunt #8508 ｜ 网站开发 · 医疗预约 · 专家 ｜ 纯前端 · 纯虚构数据 · 零依赖 · 零外链 · 零外部请求
> 全部医院、科室、医生、就诊人、号源、单号均为**虚构**，仅用于教学与评测。

## 1. 四件套

| 件 | 路径 | 说明 |
|---|---|---|
| 原始需求 | `spec.md` | 3 轮演进、21 条可测需求（S1.1–S3.8）+ 非目标 + 交付清单 |
| 输入素材 | `assets/` | `data/*.json` 主数据/规则/文案/样例/期望计数；`tokens/tokens.json` 36 项令牌；`design/wireframes/*.svg` 4 张线框；`design/screens/*.png` 9 张成品截图；`design/annotations.md`、`design/measurements.json` |
| 参考成品 | `reference/` | `index.html` + 3 CSS + 10 JS 模块（含 `seed.js`、`dom.js`）+ 6 个测试文件 40 条 |
| 验收 rubric | `rubric.md` | 54 条是/否（V1–V10 / F1–F26 / Q1–Q18），★ 32 条必过；三类各 ≥85% 且 ★ 全过 |

附件：`SOURCES.md`（来源与授权）、`LICENSE`（CC-BY-4.0，覆盖训练/评测/改写）、`verify.py`（36 项自检）、`README.md`（本文件）、`tools/`（数据与线框生成脚本）。

## 2. 运行参考成品

```bash
cd reference
python3 -m http.server 8419
# 浏览器打开 http://127.0.0.1:8419/index.html
```

无需安装、无需构建、无 npm 依赖。仅用 Node ≥ 20 跑单测：

```bash
cd reference
node --test tests/*.test.mjs
# 期望：# tests 40 / # pass 40 / # fail 0
```

自检（在题包根目录）：

```bash
python3 verify.py
# 期望：TOTAL 36/36 checks passed · ALL CHECKS PASSED
```

## 3. URL 参数（仅用于复现状态与测试注入，不属业务接口）

| 参数 | 作用 | 示例 |
|---|---|---|
| `reset=1` | 清空 `localStorage` 的 `xunchuan.yy.v1` 并回到种子状态 | `index.html?reset=1` |
| `clock=<ISO>` | 注入模拟时钟（决定放号窗口、07:30 停约、退号截止、状态派生、统计窗口） | `index.html?clock=2026-12-28T07:30` |

Hash 路由：`#/home`（默认）、`#/slot?doctor=D001[&date=YYYY-MM-DD&half=am|pm&reschedule=A0001]`、`#/confirm?slot=<slotKey>[&reschedule=A0001]`、`#/appointments`、`#/waitlist`、`#/stats`、`#/patients`。

号源键 `slotKey` 形如 `S-D001-20261228-am-01`（医生-日期-半天-序号 01..08）。

## 4. 测试钩子 `window.__XC__`（只读探针 + 驱动，供 rubric 判定使用）

`version` / `state()` / `slots()` / `stats()` / `now()` / `resolvePatient(ref)` / `book(patientRef, slotKey, {confirmLimited})` / `refund(apptId)` / `reschedule(apptId, slotKey)` / `joinWaitlist(patientRef, doctorId, date, half)` / `cancelWaitlist(entryId)` / `addPatient({name, idCard, phone})` / `reset()` / `setClock(iso)` / `setFilter(partial)` / `goto(hash)` / `refresh()`。

- `patientRef` 可传就诊人 `id`（如 `"P001"`）或身份证号。
- 所有写操作立即写入 `localStorage`（单键 `xunchuan.yy.v1`）并重渲染。
- 返回结构统一：`{ ok, code, message, conflicts? }`；预约成功额外带 `appointment`。

## 5. 模块结构（`reference/js/`，纯函数与 DOM 分离）

| 模块 | 职责 |
|---|---|
| `idcard.js` | 身份证 18 位校验（权重 mod 11）、出生日期、性别位；手机、姓名校验；脱敏 |
| `slots.js` | 窗口日期、时段切片、`buildSlots`、`slotStatus` 四态、半天汇总 |
| `rules.js` | `ERROR_TEXT` 21 条、`validatePatient`、`checkBooking`（`SAME_SLOT` / `DEPT_DAILY_LIMIT` / `LIMITED_CONFIRM_REQUIRED`）、`recentRefundCount` |
| `appointments.js` | 单号生成、`bookAppointment`、`refundAppointment`、`rescheduleAppointment`（原子回滚）、`deriveStatus`、`cancelBySuspension` |
| `waitlist.js` | `joinWaitlist`、`cancelWaitlist`、`promoteWaitlistForSlot`（FIFO + 不合规 `dropped` 顺延）、`refundAndPromote`、`rescheduleAndPromote`、位次预估 |
| `stats.js` | `computeStats`：号源/停诊/可放号/已约/使用率、按大科/职称/半天聚合、候补成功率、预约状态计数、对账 |
| `storage.js` | `STORAGE_KEY = "xunchuan.yy.v1"`、`loadState` / `saveState` / `emptyState` / `clearState` |
| `seed.js` | 由 `assets/data/*.json` 生成的内嵌种子常量（运行时不 fetch，页面可 `file://` 打开亦可运行） |
| `dom.js` | 极简 `h()` 创建元素（只用 `createElement` / `textContent`，不拼 `innerHTML`） |
| `app.js` | 哈希路由、7 个视图渲染（首页/号源/确认/预约/候补/统计/就诊人）、事件、toast、`<dialog>`、`window.__XC__` |

## 6. 业务规则速查（与 `rule_params.json` 一致）

- 放号窗口：今天起 7 天；每出诊半天 8 个号序 = 6 普通 + 2 加号；上午 08:00–11:30，下午 14:00–17:30，步长 30 分钟。
- 当日 07:30 起当日号 `expired`；停诊半天全 8 号 `suspended`，且不计入「可放号」分母。
- 同一患者同一时段（同一天同一号序时刻）限 1 个有效预约 → `SAME_SLOT`；同一患者同一亚科同日 ≤2 个 → `DEPT_DAILY_LIMIT`。
- 近 30 天内退号 ≥3 次进入限约名单：未确认 → `LIMITED_CONFIRM_REQUIRED`，确认后可约。
- 退号：就诊日前 1 天 16:00 前可退（15:59 可、16:00 整不可 → `REFUND_WINDOW_CLOSED`）；退号释放号源并触发候补队首自动补位。
- 改约 = 退旧 + 约新，失败整体回滚（`CHANGE_SAME_SLOT` / `REFUND_WINDOW_CLOSED` / 规则冲突均不改原单）。
- 候补：仅该半天 8 号全满可加入；同患者同医生限 1 条等待；FIFO；队首不合规标 `dropped` 顺延；位次 ≤2 预估「24 小时内」、≤5「3 天内」、其余「7 天内」。
- 统计：使用率 = 已约 ÷ 可放号；候补成功率 = 已补位 ÷ 候补总数；保留 2 位小数；Σ 分组 = 合计。种子期望：号源 1536 − 停诊 32 = 可放号 1504；按职称 368/752/384；按半天 936/568；按大科 376×4。

## 7. 已知边界

- 使用系统字体栈（PingFang SC / Hiragino Sans GB / Microsoft YaHei），不同系统字形度量略有差异；验收以结构、令牌、几何量测（±2px）与功能断言为准。
- 模拟时钟取浏览器本地时区；文档中的「今天」以注入时钟为准（演示统一用 `Asia/Shanghai` 语义）。
- 不含后端/数据库/真实支付/短信/实名核验；不做医生排班后台。
- 候补补位在退号/改约请求内同步完成（纯前端同步状态机），不做异步队列或定时重试。
- `<dialog>` 的样式依赖现代浏览器（Chrome 105+ / Safari 15.4+ / Firefox 98+）。

## 8. 目录树

```
xunchuan-hospital-package/
├─ spec.md  rubric.md  SOURCES.md  LICENSE  README.md  verify.py
├─ assets/
│  ├─ data/{departments,doctors,rule_params,patients.sample,copy,expected_counts}.json
│  ├─ tokens/tokens.json
│  └─ design/{wireframes/*.svg(4), screens/*.png(9), annotations.md, measurements.json}
├─ reference/
│  ├─ index.html  package.json
│  ├─ css/{tokens,base,components}.css
│  ├─ js/{app,dom,idcard,slots,rules,appointments,waitlist,stats,storage,seed}.js
│  └─ tests/{idcard,slots,rules,appointments,waitlist,stats}.test.mjs
└─ tools/{gen_data.py, make_wireframes.py}
```
