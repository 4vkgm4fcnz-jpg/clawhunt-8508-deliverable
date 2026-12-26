#!/usr/bin/env python3
"""浔川大学附属医院 · 预约挂号模拟系统 —— 自绘 SVG 线框图（4 张，手写几何，不依赖第三方库）。

画布尺寸（与投标书一致）：
    desktop-1440-home.svg     1440 × 1800
    desktop-1440-slot.svg     1440 × 1960
    desktop-1440-confirm.svg  1440 × 1600
    mobile-390-slot.svg        390 × 1500

用法：python3 tools/make_wireframes.py
说明：线框图为交互骨架示意（灰盒 + 占位线条 + 尺寸标注），不是成品截图；
      成品整页截图见 assets/design/screens/（由参考成品在无头 Chrome 截取）。
"""
from __future__ import annotations

from pathlib import Path
from xml.sax.saxutils import escape

OUT = Path(__file__).resolve().parent.parent / "assets" / "design" / "wireframes"

INK = "#22313F"
MUTED = "#6B7C8F"
FILL = "#EEF2F6"
FILL2 = "#F7F9FB"
ACCENT = "#1D6FB8"
LINE = "#9FB0C2"
DASH = "#1D6FB8"


class Svg:
    def __init__(self, w: int, h: int, title: str):
        self.w, self.h, self.title = w, h, title
        self.parts: list[str] = []

    def raw(self, s: str) -> None:
        self.parts.append(s)

    def box(self, x, y, w, h, fill=FILL, stroke=LINE, rx=8, sw=1.5, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.raw(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def line(self, x1, y1, x2, y2, stroke=LINE, sw=1.5, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.raw(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def text(self, x, y, s, size=14, fill=INK, weight=400, anchor="start", mono=False):
        fam = ' font-family="ui-monospace,Menlo,monospace"' if mono else ' font-family="PingFang SC,Microsoft YaHei,sans-serif"'
        self.raw(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}"{fam}>{escape(str(s))}</text>')

    def bars(self, x, y, w, n=3, gap=10, h=6, fill=MUTED):
        """占位文本行：宽度递减的圆角线条。"""
        widths = [1.0, 0.86, 0.62, 0.78, 0.5]
        for i in range(n):
            bw = round(w * widths[i % len(widths)])
            self.raw(f'<rect x="{x}" y="{y + i * (h + gap)}" width="{bw}" height="{h}" rx="{h/2}" fill="{fill}" opacity="0.55"/>')

    def dim(self, x1, y1, x2, y2, label, vertical=False, off=0):
        self.line(x1, y1, x2, y2, DASH, 1, "4 3")
        if vertical:
            self.text(x1 + 6 + off, (y1 + y2) / 2 + 4, label, 12, DASH, 600, mono=True)
        else:
            self.text((x1 + x2) / 2, y1 - 5 + off, label, 12, DASH, 600, "middle", mono=True)

    def render(self) -> str:
        head = (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}" height="{self.h}" '
            f'role="img" aria-label="{escape(self.title)}">\n'
            f'<title>{escape(self.title)}</title>\n'
            f'<rect x="0" y="0" width="{self.w}" height="{self.h}" fill="#FFFFFF"/>\n'
        )
        return head + "\n".join(self.parts) + "\n</svg>\n"

    def save(self, name: str) -> None:
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / name).write_text(self.render(), encoding="utf-8")
        print("wireframe:", name, f"{self.w}x{self.h}")


def chrome(s: Svg, nav_labels: list[str], active: int, mobile: bool = False) -> None:
    """顶部数据说明条 + 站点导航（桌面/移动两种）。"""
    if not mobile:
        s.box(0, 0, s.w, 37, FILL, FILL, rx=0, sw=0)
        s.text(120, 24, "虚构数据 · 仅用于教学与评测", 13, ACCENT, 600)
        s.text(1320, 24, "模拟时间：2026-12-26 21:30 周六", 13, MUTED, 400, "end", mono=True)
        s.box(0, 37, s.w, 65, "#FFFFFF", LINE, rx=0)
        s.box(120, 55, 32, 32, "#FFFFFF", ACCENT, rx=8)
        s.text(162, 70, "浔川大学附属医院", 19, INK, 700)
        s.text(162, 88, "预约挂号模拟系统", 13, MUTED)
        x = 1320
        for i in reversed(range(len(nav_labels))):
            w = 8 * len(nav_labels[i]) + 28
            x -= w
            fill = ACCENT if i == active else FILL2
            col = "#FFFFFF" if i == active else INK
            s.box(x, 59, w, 30, fill, fill, rx=15, sw=0)
            s.text(x + w / 2, 79, nav_labels[i], 14, col, 600 if i == active else 400, "middle")
            x -= 8
    else:
        s.box(0, 0, 390, 62, FILL, FILL, rx=0, sw=0)
        s.text(16, 24, "虚构数据 · 仅用于教学与评测", 12, ACCENT, 600)
        s.text(16, 46, "模拟时间：2026-12-26 21:30 周六", 12, MUTED)
        s.box(0, 62, 390, 110, "#FFFFFF", LINE, rx=0)
        s.box(16, 78, 28, 28, "#FFFFFF", ACCENT, rx=7)
        s.text(52, 92, "浔川大学附属医院", 17, INK, 700)
        s.text(52, 108, "预约挂号模拟系统", 12, MUTED)
        x = 16
        for i, lab in enumerate(nav_labels[:4]):
            w = 12 * len(lab) + 18
            s.box(x, 134, w, 28, ACCENT if i == active else FILL2, ACCENT if i == active else FILL2, rx=14, sw=0)
            s.text(x + w / 2, 153, lab, 13, "#FFFFFF" if i == active else INK, 500, "middle")
            x += w + 6
        s.text(374, 180, "→ 横向滚动", 11, MUTED, 400, "end")


def footer(s: Svg, y: int) -> None:
    s.line(0, y, s.w, y, LINE, 1)
    s.text(120 if s.w > 500 else 16, y + 28, "浔川大学附属医院 · 预约挂号模拟系统（教学演示）", 13, MUTED)
    if s.w > 500:
        s.text(1320, y + 28, "全部医院、医生、就诊人与号源数据均为虚构 · 仅用于教学与评测", 13, MUTED, 400, "end")


def title_block(s: Svg, name: str, sub: str) -> None:
    s.text(120 if s.w > 500 else 16, 120 if s.w > 500 else 200, f"线框图 · {name}", 16, INK, 700, mono=True)
    s.text(120 if s.w > 500 else 16, 140 if s.w > 500 else 218, sub, 12, MUTED)


# ---------------------------------------------------------------- 1. 首页
def home() -> None:
    w, h = 1440, 1800
    s = Svg(w, h, "浔川大学附属医院预约挂号模拟系统 · 首页线框图 1440×1800")
    chrome(s, ["预约挂号", "我的预约", "候补队列", "统计对账", "就诊人"], 0)
    title_block(s, "desktop-1440-home", "画布 1440×1800 · 内容容器 1200（x=120..1320）· 医生卡 3 列 304×220 gap 24")

    # hero
    s.box(120, 164, 200, 18, FILL, FILL, rx=9, sw=0)
    s.text(130, 178, "放号窗口 12-26 至 01-01", 12, ACCENT, 600)
    s.text(120, 232, "按科室与出诊日，选一位医生看号", 30, INK, 700)
    s.bars(120, 254, 640, n=2, gap=10)
    s.dim(120, 296, 720, 296, "hero 标题 30px / 副文 15px")
    # rail
    s.box(1104, 158, 216, 84, "#FFFFFF", LINE, rx=10)
    s.text(1120, 194, "8", 22, ACCENT, 700, mono=True)
    s.text(1120, 220, "每个出诊半天号序（6 普通 + 2 加号）", 12, MUTED)
    s.box(1104, 248, 216, 70, "#FFFFFF", LINE, rx=10)
    s.text(1120, 278, "07:30", 22, ACCENT, 700, mono=True)
    s.text(1120, 300, "当日号停约时刻", 12, MUTED)
    s.box(1104, 326, 216, 70, "#FFFFFF", LINE, rx=10)
    s.text(1120, 356, "16:00", 22, ACCENT, 700, mono=True)
    s.text(1120, 378, "就诊日前 1 天退号截止", 12, MUTED)

    # filters
    s.box(120, 440, 1200, 202, "#FFFFFF", LINE, rx=16)
    s.text(140, 472, "大科", 13, MUTED, 600)
    for i, lab in enumerate(["全部", "内科", "外科", "妇儿", "医技"]):
        x = 200 + i * 74
        s.box(x, 452, 64, 28, ACCENT if i == 0 else FILL2, ACCENT if i == 0 else LINE, rx=14, sw=0 if i == 0 else 1)
        s.text(x + 32, 471, lab, 13, "#FFFFFF" if i == 0 else INK, 500, "middle")
    s.text(140, 512, "亚科", 13, MUTED, 600)
    x = 200
    for i, lab in enumerate(["全部", "心血管内科", "呼吸内科", "消化内科", "普通外科", "骨科", "神经外科", "妇科", "产科", "儿科", "超声医学科", "放射诊断科", "功能检查科"]):
        bw = 14 * len(lab) + 26
        if x + bw > 1300:
            break
        s.box(x, 492, bw, 28, ACCENT if i == 0 else FILL2, ACCENT if i == 0 else LINE, rx=14, sw=0 if i == 0 else 1)
        s.text(x + bw / 2, 511, lab, 13, "#FFFFFF" if i == 0 else INK, 500, "middle")
        x += bw + 8
    s.text(140, 556, "职称", 13, MUTED, 600)
    s.box(200, 536, 120, 36, "#FFFFFF", LINE, rx=6)
    s.text(214, 559, "全部  ▾", 13, INK)
    s.text(350, 556, "出诊日", 13, MUTED, 600)
    s.box(404, 536, 150, 36, "#FFFFFF", LINE, rx=6)
    s.text(418, 559, "全部  ▾", 13, INK)
    s.box(580, 548, 16, 16, "#FFFFFF", LINE, rx=3)
    s.text(604, 561, "只看有号", 13, INK)
    s.text(120, 678, "当前显示 48 位医生（全部 48 位；筛选：全部大科）", 13, MUTED)
    s.dim(120, 432, 1320, 432, "filters 1200×202（y=440）")

    # doctor grid（3 列 × 4 行，第三行起被画布裁切）
    nav = ["顾承岳", "沈亦棠", "陆知衡", "许砚青", "梁书蘅", "宋清和", "贺云岫", "邵景行", "裴知微", "温书白", "阮清晏"]
    titles = ["主任医师", "副主任医师", "副主任医师", "主治医师"]
    for i in range(11):
        col, row = i % 3, i // 3
        x = 120 + col * 328
        y = 691 + row * 244
        if y + 220 > h - 40:
            break
        s.box(x, y, 304, 220, "#FFFFFF", LINE, rx=10)
        s.text(x + 20, y + 36, nav[i], 19, INK, 700)
        s.box(x + 214, y + 18, 72, 24, FILL, FILL, rx=12, sw=0)
        s.text(x + 250, y + 35, titles[i % 4], 12, MUTED, 400, "middle")
        s.text(x + 20, y + 64, ["心血管内科 · 内科", "呼吸内科 · 内科", "消化内科 · 内科"][i % 3], 14, ACCENT, 600)
        s.bars(x + 20, y + 78, 260, n=2, gap=8, h=5)
        s.text(x + 20, y + 128, "出诊：周一上午/下午 · 周三上午 · 周五上午", 12, MUTED)
        s.text(x + 20, y + 152, "医事服务费 ¥50", 12, MUTED)
        s.text(x + 20, y + 190, "近 7 天余号 32", 12, MUTED)
        s.box(x + 200, y + 168, 86, 34, ACCENT, ACCENT, rx=6, sw=0)
        s.text(x + 243, y + 190, "查看号源", 13, "#FFFFFF", 600, "middle")
        if i == 0:
            s.dim(x, y - 8, x + 304, y - 8, "304")
            s.dim(x + 304, y + 110, x + 328, y + 110, "24", vertical=True, off=-4)
            s.dim(x - 12, y, x - 12, y + 220, "220", vertical=True, off=-34)
    s.text(120, h - 24, "注：第三行起继续 3 列排布至 48 位医生（整页实测高度 4673px，见 measurements.json 与 screens/desktop-1440-home.png）", 12, MUTED)
    s.save("desktop-1440-home.svg")


# ---------------------------------------------------------------- 2. 号源页
def slot() -> None:
    w, h = 1440, 1960
    s = Svg(w, h, "浔川大学附属医院预约挂号模拟系统 · 号源页线框图 1440×1960")
    chrome(s, ["预约挂号", "我的预约", "候补队列", "统计对账", "就诊人"], 0)
    title_block(s, "desktop-1440-slot", "画布 1440×1960 · 主体 936 + 24 + 侧栏 240（图例）· 号序按钮 4 列 225×84 gap 12")

    s.text(120, 152, "← 返回医生列表", 13, ACCENT)
    s.text(120, 194, "选择日期、半天与号序", 24, INK, 700)
    s.box(120, 209, 936, 65, "#FFFFFF", LINE, rx=12)
    s.text(140, 248, "顾承岳", 19, INK, 700)
    s.box(216, 230, 76, 24, FILL, FILL, rx=12, sw=0)
    s.text(254, 247, "主任医师", 12, ACCENT, 600, "middle")
    s.text(310, 248, "科室 心血管内科 · 内科", 13, MUTED)
    s.text(510, 248, "医事服务费 ¥50", 13, MUTED)
    s.text(640, 248, "出诊 周一上午/下午 · 周三上午 · 周五上午", 13, MUTED)

    # 7 个日期页签
    days = [("12-26", "周六", "休", True), ("12-27", "周日", "休", True), ("12-28", "周一", "余 16", False),
            ("12-29", "周二", "休", True), ("12-30", "周三", "余 8", False), ("12-31", "周四", "休", True),
            ("01-01", "周五", "余 8", False)]
    for i, (d, wd, meta, dis) in enumerate(days):
        x = 120 + i * 135
        sel = i == 2
        s.box(x, 290, 127, 71, FILL2 if dis else ("#EAF1F8" if sel else "#FFFFFF"), ACCENT if sel else LINE, rx=10)
        s.text(x + 63, 314, d, 13, MUTED if dis else (ACCENT if sel else INK), 700, "middle", mono=True)
        s.text(x + 63, 332, wd, 12, MUTED, 400, "middle")
        s.text(x + 63, 350, meta, 12, ACCENT if not dis else MUTED, 500, "middle")
        if i == 0:
            s.dim(x, 282, x + 127, 282, "127")
    s.dim(120, 372, 1056, 372, "7 列页签 936（gap 8）")

    # 半天切换 + 余量小结
    s.box(120, 386, 180, 36, FILL, FILL, rx=18, sw=0)
    s.box(124, 390, 86, 28, "#FFFFFF", "#FFFFFF", rx=14, sw=0)
    s.text(167, 409, "上午（余 8）", 13, ACCENT, 700, "middle")
    s.text(254, 409, "下午（余 8）", 13, INK, 400, "middle")
    s.text(1056, 409, "2026-12-28 周一 · 上午 · 余号 8/8（普通号 6 + 加号 2）", 13, MUTED, 400, "end")

    # 8 个号序按钮 2 行 × 4 列
    times = [("第 01 号", "08:00", "可约", "available"), ("第 02 号", "08:30", "可约", "available"),
             ("第 03 号", "09:00", "可约", "available"), ("第 04 号", "09:30", "可约", "available"),
             ("第 05 号", "10:00", "可约", "available"), ("第 06 号", "10:30", "可约", "available"),
             ("第 07 号", "11:00", "加 · 可约", "addon"), ("第 08 号", "11:30", "加 · 可约", "addon")]
    for i, (seq, tm, state, kind) in enumerate(times):
        col, row = i % 4, i // 4
        x = 120 + col * 237
        y = 431 + row * 96
        s.box(x, y, 225, 84, "#FFFFFF", ACCENT, rx=10, sw=1.5)
        s.text(x + 112, y + 22, seq, 12, MUTED, 400, "middle")
        s.text(x + 112, y + 48, tm, 19, ACCENT, 700, "middle", mono=True)
        if kind == "addon":
            s.box(x + 74, y + 58, 22, 18, "#B26A00", "#B26A00", rx=4, sw=0)
            s.text(x + 85, y + 72, "加", 11, "#FFFFFF", 700, "middle")
            s.text(x + 122, y + 72, "可约", 12, ACCENT, 600, "middle")
        else:
            s.text(x + 112, y + 72, state, 12, ACCENT, 600, "middle")
        if i == 0:
            s.dim(x, y - 8, x + 225, y - 8, "225")
            s.dim(x + 225, y + 42, x + 237, y + 42, "12", vertical=True, off=-2)
            s.dim(x - 12, y, x - 12, y + 84, "84", vertical=True, off=-32)

    # 候补条
    s.box(120, 620, 936, 66, "#FFFFFF", LINE, rx=12)
    s.text(140, 658, "该半天尚有可约号源，无需候补（8 个号源全部约满后才可加入候补）", 13, MUTED)
    s.dim(120, 612, 1056, 612, "waitlist-bar：全满时显示候补下拉 + 「加入候补（当前第 N 位）」")

    # 右侧图例（240）
    s.box(1080, 162, 240, 300, "#FFFFFF", LINE, rx=16)
    s.text(1100, 196, "号源状态", 19, INK, 700)
    for i, (lab, fill, dash) in enumerate([("可约：点击进入确认页", "#FFFFFF", None), ("已满：可加入候补", FILL, None),
                                            ("停诊：该半天停诊", "#FFFFFF", "4 3"), ("已过时：当日 07:30 后", FILL2, "4 3")]):
        y = 226 + i * 44
        s.box(1100, y - 12, 14, 14, fill, ACCENT if i == 0 else LINE, rx=4, dash=dash)
        s.text(1124, y, lab, 13, MUTED)
    s.text(1100, 436, "带「加」角标为加号（每半天 2 个，位于号序末尾）", 12, MUTED)
    s.dim(1080, 154, 1080 + 240, 154, "240")

    # 下半部：四态放大示例 + 候补时序（说明性，非页面区块）
    s.line(120, 740, 1320, 740, LINE, 1, "6 4")
    s.text(120, 782, "号源四态示例（放大）", 18, INK, 700)
    demo = [("可约", "04 号 · 09:30", "#FFFFFF", ACCENT, "border 实线 primary / 文字 accent"), ("已满", "03 号 · 09:00", FILL, LINE, "background surface-alt"),
            ("停诊", "02 号 · 下午", "#FFFFFF", LINE, "border 虚线 / 不可约不可候补"), ("已过时", "01 号 · 08:00", FILL2, LINE, "border 虚线（当日 07:30 后）")]
    for i, (lab, sub, fill, stroke, note) in enumerate(demo):
        x = 120 + i * 250
        s.box(x, 806, 225, 84, fill, stroke, rx=10, dash="4 3" if i >= 2 else None)
        s.text(x + 112, 838, sub, 14, INK, 600, "middle", mono=True)
        s.text(x + 112, 866, lab, 15, ACCENT if i == 0 else MUTED, 700, "middle")
        s.text(x, 910, note, 12, MUTED)

    s.text(120, 976, "候补与自动补位时序（纯函数，见 waitlist.js）", 18, INK, 700)
    flow = ["8 个号源全部已满", "患者提交候补（同医生限 1 条）", "队列 FIFO：位次 1..n", "任意一人退号 → 号源释放",
            "队首校验规则：通过 → 生成候补来源预约单；不通过 → dropped 顺延", "队首出队，次位升为第 1 位"]
    for i, t in enumerate(flow):
        y = 1016 + i * 52
        s.box(120, y, 260, 40, FILL2, LINE, rx=8)
        s.text(250, y + 26, f"步骤 {i + 1}", 13, INK, 600, "middle")
        s.line(380, y + 20, 420, y + 20, DASH, 1.5)
        s.raw(f'<polygon points="420,{y + 14} 432,{y + 20} 420,{y + 26}" fill="{DASH}"/>')
        s.text(448, y + 26, t, 14, INK)
    s.text(120, 1372, "改约（S3.3）：退旧 + 约新 在同一副本上完成，任一失败整体回滚；改约成功后旧号释放并触发候补补位。", 13, MUTED)
    s.text(120, 1398, "退号窗口（S3.2）：now < 就诊日前 1 天 16:00；边界 15:59 可退、16:00 整不可退。", 13, MUTED)
    s.text(120, 1424, "当日 07:30（S1.3）：当日全部号序记为已过时，不可预约、不可候补。", 13, MUTED)

    footer(s, 1480)
    s.save("desktop-1440-slot.svg")


# ---------------------------------------------------------------- 3. 确认页
def confirm() -> None:
    w, h = 1440, 1600
    s = Svg(w, h, "浔川大学附属医院预约挂号模拟系统 · 确认页线框图 1440×1600")
    chrome(s, ["预约挂号", "我的预约", "候补队列", "统计对账", "就诊人"], 0)
    title_block(s, "desktop-1440-confirm", "画布 1440×1600 · 窄容器 960（x=240..1200）· 双卡各 470 gap 20")

    s.text(240, 152, "← 返回号源", 13, ACCENT)
    s.text(240, 194, "确认预约信息", 24, INK, 700)

    # 左卡：明细
    s.box(240, 209, 470, 251, "#FFFFFF", LINE, rx=16)
    s.text(260, 241, "预约明细", 19, INK, 700)
    rows = [("医生", "顾承岳 · 主任医师"), ("科室", "心血管内科 · 内科"), ("就诊时间", "2026-12-28 周一 · 上午 08:00"),
            ("号序", "第 01 号（普通号）"), ("医事服务费", "¥50")]
    for i, (k, v) in enumerate(rows):
        y = 284 + i * 32
        s.text(260, y, k, 13, MUTED)
        s.text(356, y, v, 14, INK, 600)
    s.dim(240, 201, 710, 201, "470")
    s.dim(710, 340, 730, 340, "20", vertical=True, off=-4)

    # 右卡：表单
    s.box(730, 209, 470, 357, "#FFFFFF", LINE, rx=16)
    s.text(751, 240, "就诊人", 13, MUTED)
    s.box(751, 252, 428, 41, "#FFFFFF", LINE, rx=6)
    s.text(765, 278, "陈砚舟 · 139****0001 · 6101**********0018  ▾", 14, INK)
    s.text(751, 316, "＋ 新增就诊人（姓名、身份证号、手机号均需校验）", 13, ACCENT)
    s.text(751, 354, "就诊须知", 19, INK, 700)
    for i in range(4):
        s.raw(f'<circle cx="757" cy="{378 + i * 22}" r="2.5" fill="{MUTED}"/>')
        s.bars(768, 372 + i * 22, 380 - i * 30, n=1, h=6)
    s.box(751, 466, 428, 46, FILL, LINE, rx=8, dash="4 3")
    s.text(755, 522, "限约提示（仅限约名单出现）：warning 提示 + 勾选框「我已知悉限约规则，仍要预约」", 12, MUTED)
    s.box(751, 532, 428, 40, ACCENT, ACCENT, rx=6, sw=0) if False else None
    s.raw(f'<rect x="751" y="500" width="428" height="40" rx="6" fill="{ACCENT}"/>')
    s.text(965, 526, "提交预约", 15, "#FFFFFF", 700, "middle")
    s.dim(730, 470, 1200, 470, "提交按钮 428×40")

    # 成功态示意
    s.line(240, 620, 1200, 620, LINE, 1, "6 4")
    s.text(240, 664, "提交成功态（同视图切换，非新页面）", 18, INK, 700)
    s.box(240, 690, 960, 240, "#FFFFFF", "#0C7A6B", rx=16)
    s.text(264, 728, "预约成功", 19, INK, 700)
    s.text(264, 792, "YY202612260001", 30, "#0C7A6B", 700, mono=True)
    s.bars(264, 814, 720, n=2, gap=10)
    s.box(264, 866, 130, 40, ACCENT, ACCENT, rx=6, sw=0)
    s.text(329, 892, "查看我的预约", 13, "#FFFFFF", 600, "middle")
    s.box(408, 866, 110, 40, "#FFFFFF", LINE, rx=6)
    s.text(463, 892, "继续预约", 13, INK, 600, "middle")

    # 校验失败 / 冲突错误态
    s.line(240, 960, 1200, 960, LINE, 1, "6 4")
    s.text(240, 1004, "错误提示态（alert--danger，带 data-code 与冲突单号）", 18, INK, 700)
    s.box(240, 1026, 960, 96, "#FFFFFF", "#C0392B", rx=10)
    s.text(262, 1058, "[SAME_SLOT] 该就诊人当日该时段已有有效预约，请勿重复预约", 14, "#C0392B", 600)
    s.raw(f'<circle cx="268" cy="{1084}" r="2.5" fill="#C0392B"/>')
    s.text(278, 1089, "预约单 YY202612260001（2026-12-28 上午 08:00）", 13, "#C0392B")

    s.text(240, 1170, "确认页交互契约", 18, INK, 700)
    rules = [
        "① 明细只读，来自号源键 S-<医生>-<YYYYMMDD>-<am|pm>-<01..08> 的纯函数解析结果；",
        "② 就诊人下拉默认选中第 1 位；切换就诊人实时刷新限约提示（近 30 天退号 ≥3 次）；",
        "③ 「提交预约」调用 bookAppointment：成功 → 同视图切换成功面板并展示预约单号；失败 → 展示 [code] 与 conflicts；",
        "④ 改约模式（带 reschedule 参数）复用本页：标题变「确认改约信息」，就诊人锁定原单，按钮变「提交改约」；",
        "⑤ 键盘可达、aria-live 播报、错误框 role=alert；零外部请求。",
    ]
    for i, t in enumerate(rules):
        s.text(240, 1206 + i * 30, t, 14, INK)
    footer(s, 1440)
    s.save("desktop-1440-confirm.svg")


# ---------------------------------------------------------------- 4. 移动端号源页
def mobile_slot() -> None:
    w, h = 390, 1500
    s = Svg(w, h, "浔川大学附属医院预约挂号模拟系统 · 移动端号源页线框图 390×1500")
    chrome(s, ["预约挂号", "我的预约", "候补队列", "统计对账"], 0, mobile=True)
    s.text(16, 238, "线框图 · mobile-390-slot · 390×1500 · 容器 358（x=16..374）", 11, MUTED, 400, "start", mono=True)

    s.text(16, 282, "← 返回医生列表", 13, ACCENT)
    s.text(16, 314, "选择日期、半天与号序", 20, INK, 700)
    s.box(16, 328, 358, 92, "#FFFFFF", LINE, rx=12)
    s.text(32, 360, "顾承岳", 17, INK, 700)
    s.box(96, 344, 66, 22, FILL, FILL, rx=11, sw=0)
    s.text(129, 360, "主任医师", 11, ACCENT, 600, "middle")
    s.text(174, 360, "内科 · 心血管内科", 12, MUTED)
    s.text(32, 386, "医事服务费 ¥50", 12, MUTED)
    s.text(32, 408, "出诊 周一上午/下午 · 周三上午 · 周五上午", 12, MUTED)

    days = [("12-26", "周六", "休", True), ("12-27", "周日", "休", True), ("12-28", "周一", "余 16", False),
            ("12-29", "周二", "休", True), ("12-30", "周三", "余 8", False), ("12-31", "周四", "休", True),
            ("01-01", "周五", "余 8", False)]
    for i, (d, wd, meta, dis) in enumerate(days):
        x = 16 + i * 52
        sel = i == 2
        s.box(x, 436, 48, 62, FILL2 if dis else ("#EAF1F8" if sel else "#FFFFFF"), ACCENT if sel else LINE, rx=8)
        s.text(x + 24, 456, d, 11, MUTED if dis else (ACCENT if sel else INK), 700, "middle", mono=True)
        s.text(x + 24, 472, wd, 11, MUTED, 400, "middle")
        s.text(x + 24, 488, meta, 11, ACCENT if not dis else MUTED, 500, "middle")

    s.box(16, 516, 358, 38, FILL, FILL, rx=19, sw=0)
    s.box(20, 520, 172, 30, "#FFFFFF", "#FFFFFF", rx=15, sw=0)
    s.text(106, 540, "上午（余 8）", 13, ACCENT, 700, "middle")
    s.text(276, 540, "下午（余 8）", 13, INK, 400, "middle")
    s.text(16, 584, "2026-12-28 周一 · 上午 · 余号 8/8（普通号 6 + 加号 2）", 12, MUTED)

    times = [("第 01 号", "08:00", "可约"), ("第 02 号", "08:30", "可约"), ("第 03 号", "09:00", "可约"), ("第 04 号", "09:30", "可约"),
             ("第 05 号", "10:00", "可约"), ("第 06 号", "10:30", "可约"), ("第 07 号", "11:00", "加 · 可约"), ("第 08 号", "11:30", "加 · 可约")]
    for i, (seq, tm, state) in enumerate(times):
        col, row = i % 2, i // 2
        x = 16 + col * 185
        y = 604 + row * 96
        s.box(x, y, 173, 84, "#FFFFFF", ACCENT, rx=10, sw=1.5)
        s.text(x + 86, y + 22, seq, 12, MUTED, 400, "middle")
        s.text(x + 86, y + 48, tm, 19, ACCENT, 700, "middle", mono=True)
        s.text(x + 86, y + 72, state, 12, ACCENT, 600, "middle")
        if i == 0:
            s.dim(x, y - 8, x + 173, y - 8, "173")
            s.dim(x + 173, y + 42, x + 185, y + 42, "12", vertical=True, off=-4)

    s.box(16, 1008, 358, 66, "#FFFFFF", LINE, rx=12)
    s.text(32, 1036, "该半天尚有可约号源，无需候补", 12, MUTED)
    s.text(32, 1058, "（8 个号源全部约满时显示：就诊人下拉 + 加入候补按钮）", 12, MUTED)

    s.line(16, 1106, 374, 1106, LINE, 1)
    s.text(16, 1130, "浔川大学附属医院 · 预约挂号模拟系统（教学演示）", 12, MUTED)
    s.text(16, 1152, "全部医院、医生、就诊人与号源数据均为虚构 · 仅用于教学与评测", 12, MUTED)
    s.text(16, 1176, "· 不产生真实挂号与费用", 12, MUTED)

    # 响应式要点
    s.line(16, 1210, 374, 1210, LINE, 1, "6 4")
    s.text(16, 1244, "移动端（≤639px）要点", 16, INK, 700)
    notes = [
        "① 导航横向滚动（overflow-x:auto），页面 scrollWidth = 390，无横向溢出；",
        "② 医生卡 1 列 358 宽；号源按钮 2 列 173×84 gap 12；",
        "③ 日期页签 7 列等分 48 宽，不换行不溢出；",
        "④ 侧栏图例 ≤1023px 隐藏，图例信息并入按钮文字；",
        "⑤ 整页实测高度 1171px（screens/mobile-390-slot.png）。",
    ]
    for i, t in enumerate(notes):
        s.text(16, 1276 + i * 28, t, 14, INK)
    s.text(16, 1452, "画布 390×1500 · 内容按实测 1171 排版，余下为注释区", 11, MUTED, 400, "start", mono=True)
    s.save("mobile-390-slot.svg")


if __name__ == "__main__":
    home()
    slot()
    confirm()
    mobile_slot()
