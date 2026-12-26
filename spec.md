# spec.md · 浔川大学附属医院预约挂号模拟系统（Visual Coding · 网站开发 · 医疗预约 · 专家）

> **场景**：虚构三甲医院「浔川大学附属医院」的预约挂号模拟系统。纯前端、纯虚构数据、零依赖、零外链、零网络请求、localStorage 持久化。
> **题型**：Visual Coding · 网站开发 · 医疗预约 · 专家。本文件为四件套之「原始需求」，共 3 轮演进、21 条可测需求（S1.1–S3.8），每条均可由 `rubric.md` 中的判定方法客观判定为「是 / 否」。
> **所有医院、科室、医生、患者、号源、单号均为虚构**；页面常驻标注「虚构数据 · 仅用于教学与评测」。系统不连接任何真实医疗系统，不产生真实挂号与费用。

## 0. 角色与术语

| 术语 | 定义 |
|---|---|
| 号源（slot） | 某位医生、某个日期、某个半天（上午 / 下午）下的一个号序，结构上等于「一个可被预约的 30 分钟时段」 |
| 号序 | 一个半天内按 30 分钟步长切出的 8 个位置：第 1–6 号为普通号，第 7–8 号为加号（界面带「加」角标） |
| 放号窗口 | 今天（含）起连续 7 个自然日（`release_window_days=7`） |
| 可放号数 | 窗口内全部号源减去停诊号源；统计中的「使用率」分母 |
| 有效预约 | 状态为 `booked` 的预约单（按当前时钟派生为「待就诊」或「已完成」）；`refunded` / `cancelled` 不计 |
| 模拟时钟 | 系统当前时间由单一来源注入（真实时钟或测试注入 `?clock=`），所有规则判断、状态派生、统计窗口都以它为准 |
| 全天时段 | 就医当日 + 号序时刻；「同一时段」指同一天同一号序时刻（`date + time`），跨医生、跨半天均视为同一时段 |

## 1. 第 1 轮：数据模型、号源生成与四态（视觉与领域骨架）

**背景**：先把「医院长什么样、号源怎么生成、号源有哪几种状态」钉死，作为后面所有规则的公共底座。

- **S1.1 医院与医生主数据**：`assets/data/departments.json` 定义 4 大科（M1 内科 / M2 外科 / M3 妇儿 / M4 医技）共 12 亚科（每大科 3 个，编码 S101…S403）；`assets/data/doctors.json` 定义 48 位医生（D001…D048，每亚科恰好 4 位：主任医师 1、副主任医师 2、主治医师 1），字段含 `id/name/title/subId/majorId/fee_yuan/schedule`。医事服务费固定：主任医师 50 元、副主任医师 30 元、主治医师 15 元；`schedule` 为 `mon..sun` 七位出诊半天位图（每医生每周 4 个半天）。48 位医生姓名全部虚构且互不重复；职称分布为 主任 12 / 副主任 24 / 主治 12。
- **S1.2 号源生成（纯函数）**：`slots.js#buildSlots(doctors, params, now)` 对窗口内每一天、每位在该日某半天出诊的医生生成 8 个号源：上午 08:00–11:30、下午 14:00–17:30、步长 30 分钟；序号 01–06 为 `normal`、07–08 为 `addon`，`time` 为对应时刻（如 `08:30`、`11:30`、`14:00`、`17:30`）。号源唯一键 `key = "S-<doctorId>-<YYYYMMDD>-<am|pm>-<seq2>"`。窗口内号源总数 **1536**（48 × 4 × 8）；加号总数 384；每个号源带 `doctorId/doctorName/subId/majorId/title/fee_yuan/date/weekday/half/seq/kind/time`。
- **S1.3 号源四态与判定顺序**：`slotStatus(slot, state, now, params)` 依次判定并返回 `suspended` → `full`（该 `key` 已存在有效预约）→ `expired`（`date` 早于今天，或 `date` 为今天且当前时刻分钟数 ≥ `07:30`）→ `available`。`rule_params.json` 的 `suspensions` 声明 4 个停诊半天（D006 周二下午 进修学习、D017 周三上午 教学查房、D033 周五上午 对口帮扶、D042 周四上午 设备检修），各停 8 个号源，窗口内共停诊 **32** 个，故可放号 **1504** 个。放号窗口随 `now` 滑动，T+7 的第 8 天不生成号源。
- **S1.4 首页：筛选 + 医生卡（视觉规范）**：`index.html` 首页含 虚构数据公告条、站点顶栏（品牌 SVG 标 + 5 导航）、hero（标题 30px）、筛选面板（大科 chips、亚科 chips 联动大科、职称下拉、出诊日下拉、只看有号复选、结果计数）、医生列表。桌面 1440 内容容器 1200 居中，医生卡 3 列 **304×220**、gap 24（x=120/448/776）；卡内信息：姓名、职称、亚科·大科、出诊日摘要、医事服务费、近 7 天余号、按钮「查看号源」（86×34，跳转 `#/slot?doctor=<id>`）。筛选后结果实时更新且不刷新页面；移动 390 单列 358×220、`scrollWidth = 390`（零横向溢出）。界面文案逐字取自 `assets/data/copy.json`。
- **S1.5 设计令牌**：`assets/tokens/tokens.json` 共 **36 项**（color 12 / font 8 / space 8 / radius 4 / shadow 2 / motion 2），与 `reference/css/tokens.css` 的 36 个 `--xc-*` 变量一一对应；`tokens.css` 以外 CSS 与 HTML 禁止出现颜色字面量（`transparent` / `currentColor` 除外）；不加载外部字体、图片、脚本、样式。

## 2. 第 2 轮：规则引擎（实名、冲突、限约、退号、改约）

**背景**：轮到真实挂号业务规则。所有规则必须是纯函数（零 DOM、零网络、不读时钟），输入状态与注入时刻，输出 `{ ok, code, message, conflicts }`。

- **S2.1 就诊人登记与实名校验**：就诊人以「姓名 + 身份证号」唯一，字段为姓名、身份证号、手机号。姓名 2–20 字（中文/英文字母/间隔号）；身份证为 18 位（前 17 位数字，第 18 位为数字或 `X`），按 GB 11643 校验：权重 `[7,9,10,5,8,4,2,1,6,3,7,9,10,5,8,4,2]`，加权和 mod 11 映射 `"10X98765432"`，同时校验出生日期为合法日期（年 1900–2100）、第 17 位奇男偶女（`gender` 派生）；手机号 `^1[3-9]\d{9}$`。错误码：`INVALID_NAME` / `INVALID_IDCARD` / `INVALID_PHONE` / `PATIENT_DUPLICATE`（同身份证号重复登记）。页面回显脱敏：身份证前 4 后 4、手机前 3 后 4。
- **S2.2 同一患者同一时段唯一**：若该患者已有任一有效预约满足 `appt.date === slot.date && appt.time === slot.time`（不论医生、不论科室），提交任意新预约 / 候补转正 / 改约时返回 `SAME_SLOT`，不生成预约单，`conflicts` 含冲突预约单。
- **S2.3 同亚科同日上限**：同一患者在同一日期、同一亚科（`subId`）已有 ≥2 个有效预约时返回 `DEPT_DAILY_LIMIT`（`limit: { max: 2, current: n }`）。
- **S2.4 限约名单与二次确认**：统计该患者 `refundedAt` 落在 `(now − 30 天, now]` 窗口内的退号次数；≥3 次即处于限约名单。此时提交预约若 `confirmLimited !== true`，返回 `LIMITED_CONFIRM_REQUIRED`（`limit: { count, threshold: 3, windowDays: 30 }`）且不生成预约单；确认页显示警示与复选框「我已知悉限约规则，仍要预约」，勾选后再次提交可成功。窗口外的旧退号不计入。
- **S2.5 统一返回结构与错误码枚举**：所有规则函数返回 `{ ok: boolean, code: string, message: string, conflicts: object[] }`（成功为 `code: "OK"`）；`rule_params.json#error_code_list` 与 `copy.json#errors` 一致列出 **21 个**错误码：`INVALID_NAME, INVALID_IDCARD, INVALID_PHONE, PATIENT_NOT_FOUND, PATIENT_DUPLICATE, SLOT_NOT_FOUND, SLOT_SUSPENDED, SLOT_EXPIRED, SLOT_FULL, SAME_SLOT, DEPT_DAILY_LIMIT, LIMITED_CONFIRM_REQUIRED, APPT_NOT_FOUND, APPT_NOT_ACTIVE, REFUND_WINDOW_CLOSED, CHANGE_SAME_SLOT, WAITLIST_NOT_FULL, WAITLIST_DUPLICATE, WAITLIST_CONFLICT, WAITLIST_NOT_FOUND, WAITLIST_NOT_WAITING`；每个错误码在 `copy.json#errors` 有中文文案；提交失败时确认页 `#confirm-error` 的 `data-code` 等于返回的 `code` 并列出冲突单号。
- **S2.6 预约提交与单号**：确认页展示医生、亚科·大科、就诊时间（日期 + 周几 + 上午/下午 + 时刻）、号序（第 N 号 · 普通号/加号）、医事服务费、就诊人下拉、就诊须知、提交按钮「提交预约」。提交成功后：号源被占用（状态变 `full`）、生成预约单，单号 `YY + YYYYMMDD(下单日) + 4 位流水`（按日从 `0001` 起递增、不回收），同视图切换为成功面板（标题「预约成功」、单号 30px 等宽、按钮「查看我的预约」「继续预约」），**不整页刷新、不跳页**。成功写入 `localStorage`（单键 `xunchuan.yy.v1`），刷新后恢复。
- **S2.7 退号窗口**：可退条件：预约单为有效预约，且当前时刻严格早于「就诊日前 1 天 16:00」（`refundCutoff = 就诊日 − 1 天 16:00`；15:59 可退、16:00 整不可退）。超时返回 `REFUND_WINDOW_CLOSED`；非有效预约返回 `APPT_NOT_ACTIVE`。退号释放号源、`appt.status = "refunded"`、记录 `refundedAt`，并触发候补补位（见 S4.2）。预约卡显示「退号截止：MM-DD 16:00」，退号需经确认弹窗。
- **S2.8 改约 = 退旧 + 约新（原子）**：改约入口在预约卡「改约」；进入改约模式后号源页顶部显示提示条，选择新号源后进入确认页（标题「确认改约信息」，就诊人锁定禁用，按钮「提交改约」）。提交时校验：新号源不能是原号源（`CHANGE_SAME_SLOT`）、原单仍有效（`APPT_NOT_ACTIVE`）、原单仍在退号窗口内（`REFUND_WINDOW_CLOSED`）、新号源满足 S2.2/S2.3/S2.4 全部规则。**任一失败原预约单状态不变、号源占用不变（整体回滚）**；成功则原单转 `refunded`（原因「改约」）、生成新单（`rescheduledFrom` 指向原单号），号源从旧槽移到新槽，旧槽若有人候补则队首自动补位。

## 3. 第 3 轮：候补队列、统计对账与质量门槛

**背景**：号源满了怎么办、退号/改约出去的位置给谁、数据从哪来、怎么证明对得上。

- **S3.1 候补加入条件与去重**：候补对象为「医生 + 日期 + 半天」聚合的 8 个号源。仅当该半天 8 个号源**全部**被有效预约占满（或停诊/过期致不可约且满）时才可加入：未满时返回 `WAITLIST_NOT_FULL`；该半天存在停诊返回 `SLOT_SUSPENDED`，日期已过时返回 `SLOT_EXPIRED`。同一患者同一医生仅允许 1 条未完结（`waiting`）候补，重复返回 `WAITLIST_DUPLICATE`；该患者在该半天已有有效预约返回 `WAITLIST_CONFLICT`。号源页 8 个号全满时出现候补条（`#waitlist-bar`），含就诊人下拉与按钮「加入候补（当前第 N 位）」；加入成功 toast「已加入候补，当前第 N 位」。
- **S3.2 候补 FIFO 与位次预估**：候补队列按加入顺序排序，位次从 1 起；同一患者同医生同时刻仅 1 条。预估文案：位次 ≤2 →「24 小时内」，≤5 →「3 天内」，其余 →「7 天内」。候补队列页（`#/waitlist`）每卡显示患者姓名、医生、日期、半天、位次、预估、状态（排队中 `waiting` / 已补位 `promoted` / 已取消 `cancelled` / 已顺延 `dropped`）与取消按钮。
- **S3.3 取消候补**：`waiting` 状态可取消，状态转 `cancelled` 并释放位次（后续位次前移）；非 `waiting` 返回 `WAITLIST_NOT_WAITING`，不存在返回 `WAITLIST_NOT_FOUND`。
- **S3.4 号源释放时自动补位**：当某号源因退号或改约被释放时，对「该医生 + 日期 + 半天」候补队列循环从队首取人：若队首满足全部预约规则（S2.2/S2.3/S2.4，其中限约视为未确认），则生成 `source: "waitlist"` 的预约单占用该释放号源、候补记录转 `promoted`（记录 `promotedApptId`）；若队首违反规则（如 `SAME_SLOT`、`DEPT_DAILY_LIMIT`、`LIMITED_CONFIRM_REQUIRED`），候补记录标 `dropped`（`note` 含错误码与文案）并顺延检查下一位，直到补位成功或队列为空。退号时若发生补位，界面提示包含补位患者姓名与新单号。
- **S3.5 预约列表与状态派生**：`#/appointments` 页签「全部 / 待就诊 / 已完成 / 已退号 / 已取消」并显示各页签计数；有效预约按模拟时钟派生：未到就诊时段为 `pending`（待就诊），已过就诊时段为 `completed`（已完成）；`refunded` / `cancelled` 为终态。列表按就诊/创建时间倒序，卡内含单号、医生、科室、时间、就诊人、费用、状态、退号截止提示与操作按钮（退号 / 改约，终态无按钮）。
- **S3.6 统计面板与对账**：`#/stats` 页展示：号源总数 1536、停诊 32、可放号 1504、已约数、使用率；三张聚合表（按大科 / 按职称 / 按半天）各列 可放号 / 已约 / 使用率；对账行（Σ 分组已约 = 总已约、Σ 分组可放号 = 可放号）；候补统计（总数、排队中、已补位、已取消、已顺延、候补成功率 = 已补位数 ÷ 候补总数）；预约状态计数。公式：使用率 = 已约号数 ÷ 可放号数（分母 = 全部号源 − 停诊号源）；所有比率以 0–1 小数保留 **2 位小数**（或用百分比两位小数显示）。初始期望（以种子数据、注入时钟 2026-12-26 为例）：可放号按职称 主任 368 / 副主任 752 / 主治 384，按半天 上午 936 / 下午 568，按大科 376 × 4；Σ 分组与合计逐项相等。
- **S3.7 持久化与重置**：状态（预约、候补、就诊人、流水计数）全部存入 `localStorage` 单键 `xunchuan.yy.v1`；刷新后恢复且与号源余量一致；`?reset=1` 清空并回到种子状态。
- **S3.8 零依赖零外部请求与无障碍**：无构建、无 npm 依赖，`python3 -m http.server` 即可运行；运行期间外部请求数 = 0、控制台报错 = 0；全流程键盘可达（跳转链接、原生按钮、`<dialog>` 焦点圈定、`Esc` 关闭）、`aria-live` 播报（toast、错误框）、表单 `label for` 关联、错误双通道（文字 + 颜色）、文本对比度 ≥ WCAG AA 4.5:1（20 组最低 4.59:1）。

## 4. 非目标与边界

- 不含后端、数据库、真实支付、医保结算、短信、真实身份核验；不连接任何真实医疗系统。
- 不包含医生排班的增删改后台；排班来自静态种子数据。
- 使用系统字体栈（PingFang SC / Microsoft YaHei），跨系统字形度量略有差异；验收以结构、令牌、几何量测（±2px）与功能断言为准。

## 5. 交付物清单（四件套 + 附件）

| 件 | 路径 | 内容 |
|---|---|---|
| 需求 | `spec.md` | 本文件 |
| 素材 | `assets/data/*.json`、`assets/tokens/tokens.json`、`assets/design/wireframes/*.svg`（4）、`assets/design/screens/*.png`（9）、`annotations.md`、`measurements.json` | 主数据、规则参数、文案、令牌、线框、成品截图、标注与实测 |
| 成品 | `reference/`（`index.html`、`css/` 3、`js/` 10 模块、`tests/` 6 文件 40 条） | 可直接运行、可复跑单测的参考实现 |
| 验收 | `rubric.md`（54 条是/否，★ 32） | 每条带判定方法与对应需求编号 |
| 附件 | `SOURCES.md`、`LICENSE`、`README.md`、`verify.py` | 来源与授权、运行说明、36 项自检 |
