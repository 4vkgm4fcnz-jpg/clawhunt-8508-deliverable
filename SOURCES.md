# SOURCES.md · 素材来源与授权说明

> 本文件逐项列明题包内全部资产的来源、生成方式与授权状态，供验收（AC4）与后续训练 / 评测 / 改写使用。
> 结论先行：**全部内容 100% 原创自产或由算法合成的虚构数据；不含任何第三方素材、真实医院数据、真实患者信息、个人隐私、账号凭据或受版权保护的图形/字体/代码。**

## 1. 资产逐项清单

| # | 资产 | 路径 | 来源 | 说明 |
|---|---|---|---|---|
| 1 | 主数据（大科/亚科/医生） | `assets/data/departments.json`、`doctors.json` | 原创合成（脚本 `tools/gen_data.py`） | 医院「浔川大学附属医院」、12 亚科、48 位医生姓名均为虚构；排班按 4 套固定模板生成，不映射任何真实机构或人员 |
| 2 | 规则参数 | `assets/data/rule_params.json` | 原创设计 | 放号窗口、时段切片、停诊安排、错误码清单等均为本系统自定义的模拟规则，不摘自任何真实医院制度文件 |
| 3 | 示例就诊人 | `assets/data/patients.sample.json` | 原创合成 | 6 位虚构患者（P001–P006）；身份证号由作者按 GB 11643 校验算法为虚构号段生成，不对应任何真实自然人；手机号为虚构号（页面只展示脱敏） |
| 4 | 界面文案 | `assets/data/copy.json` | 原创撰写 | 全部界面字符串与 21 条错误文案由作者原创撰写 |
| 5 | 期望计数 | `assets/data/expected_counts.json` | 原创计算 | 由种子数据按规则推导，已与参考成品实测核对 |
| 6 | 设计令牌 | `assets/tokens/tokens.json`、`reference/css/tokens.css` | 原创设计 | 36 项令牌（颜色、字体栈、字号、间距、圆角、阴影、动效）为作者设计；颜色为手选十六进制值 |
| 7 | 线框图 | `assets/design/wireframes/*.svg`（4 张） | 原创手绘（脚本 `tools/make_wireframes.py`） | 低保证线框由脚本以 SVG 图元手工布局绘制，无外部图像 |
| 8 | 成品截图 | `assets/design/screens/*.png`（9 张） | 原创截取 | 由 `reference/` 参考成品在本地无头 Chrome（DPR=1）中截图得到，画面内容即本包代码渲染结果 |
| 9 | 标注与实测 | `assets/design/annotations.md`、`measurements.json` | 原创撰写 / 实测 | DOM 矩形、字号、对比度均由参考成品运行时量测并记录 |
| 10 | 参考成品代码 | `reference/index.html`、`css/*`、`js/*`、`tests/*` | 原创编写 | 原生 HTML/CSS/ES Modules，无任何第三方库、框架、CDN 片段或复制代码 |
| 11 | 单测 | `reference/tests/*.test.mjs`（6 文件 40 条） | 原创编写 | 仅使用 Node 内置 `node:test` 与 `node:assert` |
| 12 | 文档 | `spec.md`、`rubric.md`、`README.md`、`SOURCES.md` | 原创撰写 | — |
| 13 | 生成脚本 | `tools/gen_data.py`、`tools/make_wireframes.py` | 原创编写 | 仅用 Python 标准库 |
| 14 | 自检脚本 | `verify.py` | 原创编写 | 仅用 Python 标准库 |

## 2. 未使用的外部素材（明确声明）

- **无** 第三方图片、照片、插画、图标字体（品牌标为内联 SVG 手写路径，其余图标为文字/字符或 CSS 绘制）。
- **无** Web Font；仅使用系统字体栈 `PingFang SC / Hiragino Sans GB / Microsoft YaHei / system-ui` 与系统等宽字体，字体文件不随包分发。
- **无** 第三方 JS/CSS 库、CDN 资源、埋点或统计脚本。
- **无** 真实医院、医生、患者、号源、订单或任何生产数据；不含任何可识别个人身份的信息（PII）。
- **无** 账号、密钥、令牌、Cookie、内部 URL 等凭据；源码与文档中不含任何疑似凭据（`verify.py` 扫描 `api_key` / `token` / `secret` / `password` / `Bearer ` 等模式，0 命中）。

## 3. 虚构性与合规声明

- 医院名、科室、医生姓名与排班、就诊人、身份证号、手机号、预约单号、统计数字全部为虚构或算法合成，仅用于教学与评测；页面顶部公告条常驻「虚构数据 · 仅用于教学与评测」。
- 系统为纯前端模拟，**不连接**任何真实医疗系统、支付渠道、医保接口或实名核验服务，不产生真实挂号与费用。
- 示例身份证号仅用于演示 GB 11643 校验位算法；若输入者自行填入真实证件号，数据只保存在本机浏览器 `localStorage`，不向任何服务器发送（运行期外部请求数 = 0）。

## 4. 授权

- 本包整体以 **CC-BY-4.0** 发布（见 `LICENSE`），覆盖复制、再分发、修改、**AI 训练 / 微调 / 评测**与商业使用；署名方式见 `LICENSE` 第 3 节。
- 作者保留对虚构品牌名称与原创文案的署名权；使用时请保留「虚构数据 · 仅用于教学与评测」声明，避免被误认为真实医疗服务。
