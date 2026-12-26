# rubric.md · 验收 rubric（浔川大学附属医院预约挂号模拟系统）

> **共 54 条，全部为「是 / 否」二值判定**：视觉 V1–V10（10 条）、功能 F1–F26（26 条）、定量 Q1–Q18（18 条）。带 ★ 为必过项，共 **32** 条（V 6 / F 20 / Q 6）。
> **总评口径**：视觉、功能、定量三类**各自通过率 ≥ 85%**（视觉 ≥9/10、功能 ≥23/26、定量 ≥16/18）**且全部 ★ 项判定为「是」**，则总评通过；否则不通过。不设部分分，条目之间不互相替代。
> 判定环境：macOS / Linux，Chrome（DPR=1），Node ≥ 20，Python 3；`cd reference && python3 -m http.server 8419`。模拟时钟用 `?clock=<ISO>` 或 `window.__XC__.setClock(iso)` 注入；所有「判定方法」中的可执行片段以页面提供的只读探针 `window.__XC__` 与 `node --test` 为准。

## 一、视觉（V1–V10，★ 6）

| 编号 | 判定项（是/否） | 判定方法 | 对应需求 |
|---|---|---|---|
| V1 | 首页具备虚构公告条、顶栏（品牌 SVG 标 + 5 个导航链接）、hero、筛选面板、医生网格、页脚 | 1440 宽打开 `index.html`，检查 `.banner/.site-header/#nav a`(5)/`.hero/.filters/#doctor-grid/.site-footer` 均存在且可见 | S1.4 |
| V2 ★ | 桌面 1440 医生卡 3 列，单卡 304×220，列距 24，x=120/448/776 | `getBoundingClientRect()` 量测前 3 卡：`w=304,h=220,x=[120,448,776]`，行步进 244，误差 ≤2px（对照 `assets/design/measurements.json#home_1440.cards_first6`） | S1.4 |
| V3 | 筛选面板含大科 chips 5（全部+4）、亚科 chips 13（全部+12，随大科联动）、职称与出诊日下拉、「只看有号」复选 | 数 DOM：`#filter-major .chip`=5，`#filter-sub .chip`=13；点大科「外科」后亚科只剩「全部+3」；勾选「只看有号」后列表只含余号>0 的医生 | S1.4 |
| V4 ★ | 号源页日期页签 7 个，单个 127×71，相邻步进 135（gap 8），含日期/星期/「余 N」或「休」或「停诊」 | `#slot-date-tabs .date-tab` 数 7；量测 `w=127,h=71`，x 步进 135；休诊医生显示「休」，停诊半天显示「停诊」 | S1.3, S1.4 |
| V5 ★ | 号源页号序按钮 4 列 225×84（gap 12），四态（可约/已满/停诊/已过时）样式可区分，第 7–8 号带「加」角标 | 量测 `#slot-grid .slot-btn`：8 个，`w=225,h=84`，x=120/357/594/831，y=431/527；可约按钮有描边主色、已满为灰底、停诊/已过时为虚线边且 `disabled`；`.tag--addon` 恰 2 个 | S1.2, S1.3, S3.1 |
| V6 | 确认页窄容器 960 居中（x=240），双卡各 470 宽 gap 20，提交按钮 428×40 | 量测 `.confirm-grid` `x=240,w=960`；两卡 `w=470`，x=240/730；`#confirm-submit` `w=428,h=40` | S2.6 |
| V7 | 提交成功后同视图切换为成功面板：标题「预约成功」、30px 等宽单号、两按钮，URL 不整页跳转 | 提交后 `#confirm-success` 可见、`#confirm-title` 文案「预约成功」、`#success-no` 字号 30px 且以 `YY` 开头；`location.hash` 仍为 `#/confirm...` | S2.6 |
| V8 ★ | 我的预约页 5 个页签（全部/待就诊/已完成/已退号/已取消）带计数，卡片含单号/医生/时间/状态/退号截止提示/操作按钮 | 打开 `#/appointments`：`.pill-tab` 数 5 且文本为「全部 N / 待就诊 N / 已完成 N / 已退号 N / 已取消 N」；有效单卡含 `.appt-card__no`、`[data-action=refund]`、`[data-action=reschedule]` 与「退号截止：」提示；终态卡无操作按钮 | S3.5 |
| V9 ★ | 统计页含 4 张指标卡、三张聚合表（大科/职称/半天）、对账行、候补与预约计数区 | 打开 `#/stats`：`#stats-cards .stat-card` ≥4，`#stats-major/#stats-title-tbl/#stats-half` 各有表头+4/3/2 行，「Σ 分组」对账文案存在且无 `recon--bad` | S3.6 |
| V10 ★ | 移动 390：`scrollWidth = 390`（无横向溢出），首页单列卡 358×220，号源页 2 列按钮 173×84，侧栏图例隐藏 | 390 宽（mobile 仿真）分别打开首页与号源页：`document.documentElement.scrollWidth === 390`；卡 `w=358,h=220` x=16；号序 `w=173,h=84` x=16/201；`.slot-rail` 不可见 | S1.4 |

## 二、功能（F1–F26，★ 20）

| 编号 | 判定项（是/否） | 判定方法 | 对应需求 |
|---|---|---|---|
| F1 | 首页展示 48 位医生；按大科/亚科/职称/出诊日/只看有号筛选均实时生效 | `#doctor-grid .doctor-card` 数 48；依次点「外科」（12 卡）、点亚科「骨科」（4 卡）、选职称「主任医师」、选出诊日「周一」（均为其子集，计数与 `#result-count` 一致）；`setFilter` 与 DOM 点击两条路径结果相同 | S1.4 |
| F2 ★ | 医生卡「近 7 天余号 N」等于窗口内该医生 `available` 号源数 | 取 `__XC__.slots()` 按 `doctorId` 过滤 `slotStatus==='available'` 计数，与页面该卡文案 `近 7 天余号 N` 对全部 48 卡逐一相等 | S1.4 |
| F3 | 点「查看号源」进入 `#/slot?doctor=<id>`，默认选中窗口内首个有可约号源的日期与半天 | 点 D001 卡片按钮，路由 hash 为 `#/slot?doctor=D001`；默认日期为 2026-12-28、半天 am（种子时钟下 D001 首个出诊且有号日） | S1.4, S1.3 |
| F4 ★ | 每出诊半天生成 8 个号序：普通 6 + 加号 2；时间依次 08:00/08:30/…/11:30（上午）与 14:00/…/17:30（下午） | `buildSlots` 结果断言：每个 `slotKey` 组内 `seq` 1..8、`kind[1..6]='normal'`、`kind[7..8]='addon'`；D001 在 2026-12-28 上午 8 个 `time` 与上述序列全等；下午同理 | S1.2 |
| F5 ★ | 四态判定顺序正确：停诊 > 已满 > 已过时 > 可约；被占用号源变「已满」不可再点 | 停诊半天所有号 `data-status=suspended`；`__XC__.book('P002', <D001 2026-12-28 am-01>)` 后该按钮 `data-status=full` 且 `disabled`；`setClock('2026-12-28T07:30')` 后当日全部号 `data-status=expired` | S1.3, S2.6 |
| F6 ★ | 当日 07:30 停约边界：07:29 可约、07:30 整已过时；次日号不受影响 | `setClock('2026-12-28T07:29')` → 当日号仍有 `available`，`book` 成功；`reset` 后 `setClock('2026-12-28T07:30')` → 当日号全 `expired`，`book` 返回 `SLOT_EXPIRED`，2026-12-29 号仍 `available` | S1.3 |
| F7 ★ | 4 个停诊半天（D006 周二下午、D017 周三上午、D033 周五上午、D042 周四上午）生效；停诊号不进入可放号分母 | 窗口内 32 个停诊号源在 `slots()` 中 `suspended=true` 且对应原因分别为 进修学习/教学查房/对口帮扶/设备检修；统计 `totals.suspended=32`、`totals.bookable=1504` | S1.3, S3.6 |
| F8 ★ | 新增就诊人校验：合法 18 位身份证（校验位、出生日期、性别位）通过，非法分别拒绝 `INVALID_IDCARD` | 就诊人页提交：合法样例（`patients.sample.json` 之外新生成）→ 保存成功；改动校验位/第 18 位 → `#pf-errors[data-code=INVALID_IDCARD]`；出生日期 2026-02-30 → `INVALID_IDCARD`；`validateIdCard` 对 18 例单测向量（含小写 x 规整）全通过 | S2.1 |
| F9 ★ | 姓名 / 手机号 / 重复就诊人分别返回 `INVALID_NAME` / `INVALID_PHONE` / `PATIENT_DUPLICATE` 且不写入 | 姓名 1 字 → `INVALID_NAME`；手机 `12345678901` 或 `1380013800` → `INVALID_PHONE`；同身份证号再登记 → `PATIENT_DUPLICATE`；每次 `__XC__.state().patients.length` 不变 | S2.1 |
| F10 ★ | 提交预约生成单号 `YY+YYYYMMDD+4 位流水`（按日从 0001 递增），占用号源并写入成功面板 | 重置后注入 `2026-12-26T10:00`，提交 D001 2026-12-28 am-01 → 单号 `YY202612260001`；再提交同一时段（另一患者）得 `YY202612260002`；`appointments` 数 2、两号源 `full` | S2.2, S2.6 |
| F11 ★ | 同一患者同一时段（同日同时刻）限 1 个：跨医生/跨半天仍返回 `SAME_SLOT` 且不生成新单 | P001 已约 `2026-12-28 08:30`（D001 am-02）；再约 `D002` 的 `2026-12-28 08:30`（若 D002 该时刻出诊）或 D001 外的另一医生同时刻号 → `code==='SAME_SLOT'`，`conflicts.length≥1`，`appointments.length` 不变 | S2.2, S2.5 |
| F12 ★ | 同一患者同一亚科同日最多 2 个有效预约，第 3 个返回 `DEPT_DAILY_LIMIT` | P003 约 D001（心血管内科 S101）2026-12-28 am 两个不同时刻成功；第 3 个同时段不同时刻 → `DEPT_DAILY_LIMIT`、`limit:{max:2,current:2}`；退掉 1 个后再约可成功 | S2.3 |
| F13 ★ | 近 30 天退号 ≥3 次的患者在未确认时返回 `LIMITED_CONFIRM_REQUIRED`，勾选确认后成功 | 用 P004 在 30 天内完成 3 次「约了退」（注入时钟控制 `refundedAt` 在窗口内），第 4 次预约未勾选 → `LIMITED_CONFIRM_REQUIRED`；勾选 `#confirm-limited-check` 后提交 → 成功；窗口外（31 天前）的退号不计 | S2.4 |
| F14 ★ | 退号截止 = 就诊日前 1 天 16:00：15:59 可退，16:00 整返回 `REFUND_WINDOW_CLOSED` | 预约 2026-12-28 的号；`setClock('2026-12-27T15:59')` → `refund` 成功；另一单 `setClock('2026-12-27T16:00')` → `code==='REFUND_WINDOW_CLOSED'`，单状态不变；`setClock('2026-12-28T09:00')` 对同日单退号同样被拒 | S2.7 |
| F15 ★ | 退号释放号源；该半天有候补时队首自动补位生成 `source='waitlist'` 的预约单并提示补位患者与新单号 | 将 2026-12-28 上午 8 个号约满 → P005 加入候补（第 1 位）→ 退掉 am-03 → `appointments` 新增 1 条 `source='waitlist'`、患者 P005、号源 am-03 仍 `full`、候补记录 `promoted`；页面 toast 含「已退号；候补患者 … 已自动补位（YY…）」 | S2.7, S3.4 |
| F16 | 候补仅在该半天 8 个号全满时可加入；未满返回 `WAITLIST_NOT_FULL`；加入后显示位次与预估 | 空号源时 `joinWaitlist` → `WAITLIST_NOT_FULL`；约满后加入第 1 位 → `WL` 记录 `status=waiting`，页面「第 1 位 / 24 小时内」；再约满另一天并加入 6 人，第 6 位预估为「7 天内」（位次 3–5 为「3 天内」） | S3.1, S3.2 |
| F17 ★ | 同一患者同一医生同时刻仅 1 条 waiting 候补（`WAITLIST_DUPLICATE`）；该患者该半天已有有效预约返回 `WAITLIST_CONFLICT` | 满号半天：P005 加入成功后再加 → `WAITLIST_DUPLICATE`；P001（已占该半天某号）加入 → `WAITLIST_CONFLICT` | S3.1 |
| F18 ★ | 候补 FIFO；队首不合规（`SAME_SLOT`/`DEPT_DAILY_LIMIT`/`LIMITED_CONFIRM_REQUIRED`）标 `dropped` 顺延下一位补位 | 满号 half 中 P001 因已有该时刻其他科预约先候补（队首），P002 正常候补第 2；退 1 号 → P001 `dropped`（note 含错误码）、P002 `promoted` 并生成预约单；`dropped` 不计入成功率分子但计入候补总数 | S3.4 |
| F19 | 取消等待中的候补后状态转 `cancelled`、位次释放（后续位次前移）；非等待态返回 `WAITLIST_NOT_WAITING` | 3 条候补取消第 1 位 → 第 2、3 位次变为 1、2；再取消同一条 → `WAITLIST_NOT_WAITING`；页面候补卡消失或标「已取消」 | S3.3 |
| F20 ★ | 改约成功 = 旧单 `refunded`（原因「改约」）+ 新单 `rescheduledFrom=旧单号`，号源由旧槽转到新槽；旧槽有人候补则队首补位 | P002 约 2026-12-28 am-01 后改约到 2026-12-29 am-01（D001 出诊日）：新单 `rescheduledFrom` 指向旧单号、旧单 `status='refunded'` 且 `refundReason='改约'`、旧号源 `available`、新号源 `full`；页面标题「确认改约信息」、按钮「提交改约」、成功标题「改约成功」 | S2.8 |
| F21 ★ | 改约失败整体回滚：同号源 `CHANGE_SAME_SLOT`、超退号窗 `REFUND_WINDOW_CLOSED`、新槽冲突 `SAME_SLOT`/`DEPT_DAILY_LIMIT` 均不改原单与号源 | 分别构造上述 4 种失败调用 `reschedule`：`ok=false` 且对应 `code`，原单仍 `booked`、原号源仍 `full`、新号源状态不变、`appointments.length` 不变 | S2.8 |
| F22 ★ | `localStorage` 单键 `xunchuan.yy.v1` 持久化；刷新后预约/候补/就诊人恢复且号源余量一致 | 约 2 单 + 1 条候补 + 1 位新增就诊人后 `location.reload()`：`__XC__.state()` 的 appointments/waitlist/patients 与刷新前深比较相等，被占号源仍 `full`，`localStorage.length===1` | S2.6, S3.7 |
| F23 ★ | 状态按模拟时钟派生：跨过就诊时段后待就诊 → 已完成，页签计数同步变化 | 约 2026-12-28 上午两单；`setClock('2026-12-28T09:00')` 刷新 → 页签计数「全部 2 / 待就诊 1（11:30 那单）/ 已完成 1（08:00 那单）」；`setClock('2026-12-28T12:00')` → 待就诊 0 / 已完成 2 | S3.5 |
| F24 | 统计页使用率 = 已约 ÷ 可放号、候补成功率 = 已补位 ÷ 候补总数，均 2 位小数；Σ 分组 = 合计 | 构造 3 单预约与 2 条候补（1 条补位成功）：页面「使用率 0.20%」（3/1504）保留两位、候补成功率 50.00%（1/2）；`stats()` 的 `byMajor/byTitle/byHalf` 的 booked 之和 === `totals.booked`，bookable 之和 === `totals.bookable`，`reconciled` 全为 true | S3.6 |
| F25 ★ | `?reset=1` 清空 `localStorage` 并回到种子状态；`?clock=` 注入模拟时钟并显示在公告条右侧 | 有数据时访问 `index.html?reset=1`：`appointments=[]`、`waitlist=[]`、`patients.length=6`、`#clock` 显示注入时钟（`?clock=2026-12-28T07:30` → 显示「2026-12-28 07:30 周一」） | S3.7 |
| F26 | 键盘与无障碍：跳转链接、原生按钮与 `<dialog>`、Esc 关闭、toast `aria-live`、表单 label 关联 | Tab 首焦点为「跳到主要内容」；退号弹窗打开后焦点在弹窗内、Esc 关闭并归还焦点；`#toast[aria-live=polite]`；`#pf-name/#pf-id/#pf-phone` 各有 `<label for>`；错误同时有文字与 `role=alert` | S3.8 |

## 三、定量（Q1–Q18，★ 6）

| 编号 | 判定项（是/否） | 判定方法与阈值 | 对应需求 |
|---|---|---|---|
| Q1 | 主数据计数：大科 4、亚科 12、医生 48（每亚科 4）、职称 12/24/12、费用 50/30/15 元 | 读 `departments.json` / `doctors.json` 断言上述计数与取值；48 个 `id` 与 48 个 `name` 均唯一 | S1.1 |
| Q2 ★ | 窗口号源总数 = 1536，停诊 = 32，可放号 = 1504（种子时钟 2026-12-26 周六） | `__XC__.stats().totals` 与 `expected_counts.json` 全等：`slots=1536, suspended=32, bookable=1504`；`slots()` 长度 1536 | S1.2, S1.3 |
| Q3 | 每半天号源 8 = 普通 6 + 加号 2；窗口加号总数 384；号源 `key` 全部唯一 | 遍历 `slots()`：按 (doctorId,date,half) 分组均 8 个、`kind` 计数 6/2；`addon` 总数 384；`new Set(keys).size === 1536` | S1.2 |
| Q4 ★ | 可放号按职称：主任 368 / 副主任 752 / 主治 384，Σ = 1504 | `stats().byTitle` 的 `bookable` 逐项相等且求和 = 1504；`reconciled.byTitleBooked` 为 true | S3.6 |
| Q5 | 可放号按半天：上午 936 / 下午 568，Σ = 1504 | `stats().byHalf` 的 `bookable` 为 936/568；求和 = 1504 | S3.6 |
| Q6 ★ | 可放号按大科：内科/外科/妇儿/医技 各 376，Σ = 1504 | `stats().byMajor` 4 项 `bookable` 均 376；求和 = 1504 | S3.6 |
| Q7 | 设计令牌 36 项（color 12 / font 8 / space 8 / radius 4 / shadow 2 / motion 2）与 `tokens.css` 36 个 `--xc-*` 一一对应；其余 CSS/HTML 零颜色字面量 | `tokens.json#count===36`；每项 `--xc-<group>-<name>` 在 `tokens.css` 中值相等（36/36）；`base.css/components.css/index.html` 中 `#hex`/`rgb(` 出现次数 = 0 | S1.5 |
| Q8 ★ | 20 组文本/背景配色对比度全部 ≥ 4.5:1（WCAG 2.1），最低 4.59:1 | 按相对亮度公式重算 `measurements.json#contrast.results` 20 组，全部 `aa=true`，最小值 4.59（primary on surface-alt） | S3.8 |
| Q9 ★ | 运行期外部请求 = 0、控制台报错 = 0、未捕获异常 = 0；无 `fetch/XHR/WebSocket` 调用 | 通过 CDP 监听 `Network.requestWillBeSent`：除本地 `127.0.0.1:8419` 资源外无其他 URL；`Runtime.exceptionThrown` 0 条、error 级 console 0 条；源码检索 `fetch(`/`XMLHttpRequest`/`WebSocket` 0 处 | S3.8 |
| Q10 | 单元测试 6 个文件 40 条全部通过 | `cd reference && node --test tests/*.test.mjs` → `# tests 40 # pass 40 # fail 0` | S2.5, S3.4, S3.6 |
| Q11 | 使用率 = 已约 ÷ 可放号，保留 2 位小数（0.00–1.00）；Σ 分组已约 = 总已约 | 构造 k 单后 `rate = round(booked/bookable,2)` 与 `stats().totals.rate` 相等；`byMajor/byTitle/byHalf` 的 `booked` 之和均 = `totals.booked`；满号半天使用率为 1.00 且不超过 1.00 | S3.6 |
| Q12 | 候补成功率 = 已补位数 ÷ 候补总数，保留 2 位小数；分母 = 所有候补记录数（含已取消/已顺延） | 构造 4 条候补、1 条补位成功、1 条取消、1 条顺延 → `waitlist.total=4, promoted=1, successRate=0.25`；无候补时 `successRate=0.00`（不出现 NaN） | S3.6, S3.2 |
| Q13 | 预约单号按日流水：同一日从 0001 递增且退号/改约后不回收；跨日重新从 0001 起 | 2026-12-26 下单 3 单（含 1 退 1 改）→ 单号尾号依次 0001/0002/0003 连续不回收；再注入 2026-12-27 下单 → 尾号 0001 | S2.6 |
| Q14 | 错误码 21 个，`rule_params.json#error_code_list`、`copy.json#errors` 与代码中实际抛出的集合一致 | 三个集合（`error_code_list` / `copy.json#errors` 键 / `rules.js#ERROR_TEXT` 键）完全相等，长度 21；关键规则错误码（`SAME_SLOT`、`DEPT_DAILY_LIMIT`、`LIMITED_CONFIRM_REQUIRED`、`WAITLIST_NOT_FULL`、`WAITLIST_DUPLICATE`、`WAITLIST_CONFLICT`、`REFUND_WINDOW_CLOSED`、`CHANGE_SAME_SLOT` 等）均有单测或 E2E 触发记录 | S2.5 |
| Q15 | 界面文案逐字取自 `copy.json`，无占位符残留（`TODO`、`lorem`、`undefined`、`NaN`） | 源码与渲染后 `document.body.innerText` 检索禁词 0 命中；关键文案（hero 标题、导航 5 项、按钮、空态、21 条错误文案）与 `copy.json` 逐字相等 | S1.4, S2.5 |
| Q16 | 线框 SVG 4 张，`viewBox` 尺寸分别为 1440×1800、1440×1960、1440×1600、390×1500 | 解析文件头 `viewBox` 与 `width/height` 属性逐项相等；文件名与 `measurements.json#artboards` 对应 | S1.4 |
| Q17 | 成品截图 9 张，PNG 像素尺寸与 `measurements.json#artboards` 一致 | 读取 PNG IHDR 宽高：desktop-1440-home 1440×4673、slot 1440×840、slot-full-waitlist 1440×840、confirm 1440×840、success 1440×923、appointments 1440×2041、stats 1440×1042、mobile-home 390×844、mobile-slot 390×1171（±2px 可接受） | S1.4, S3.5 |
| Q18 ★ | 移动端零横向溢出：390 宽下 `innerWidth = scrollWidth = 390`；弹出层/toast 不撑宽文档 | 390×844 mobile 仿真下依次打开 `#/home`、`#/slot?doctor=D001`、`#/confirm?...`、`#/appointments`、`#/waitlist`、`#/stats`、`#/patients`：每页 `document.documentElement.scrollWidth === 390` | S1.4, S3.8 |

## 四、通过线

- 视觉 ≥ 9/10（90%）、功能 ≥ 23/26（88.5%）、定量 ≥ 16/18（88.9%），且 32 个 ★ 全部为「是」→ **通过**。
- 任一类低于 85% 或有任一 ★ 为「否」→ **不通过**，按未通过条目给出返工点。
