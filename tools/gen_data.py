#!/usr/bin/env python3
"""浔川大学附属医院 · 预约挂号模拟系统 —— 数据与种子生成器（唯一数据源）。

用法：
    python3 tools/gen_data.py            # 在题包根目录执行

产出（全部为本次原创虚构数据，不含任何真实机构、医生或患者信息）：
    assets/data/departments.json     4 大科 12 亚科
    assets/data/doctors.json         48 位医生（每亚科 4 位：主任 / 副主任 / 副主任 / 主治）
    assets/data/rule_params.json     放号窗口、时段切片、限约阈值、停诊表、错误码枚举
    assets/data/patients.sample.json 6 位虚构示例就诊人（身份证号按国标校验算法生成，仅作示例）
    assets/data/copy.json            界面文案与 20 条错误码文案
    assets/tokens/tokens.json        36 项设计令牌
    reference/js/seed.js             与上述 JSON 完全一致的 ES Module 种子（零网络请求）
    assets/data/expected_counts.json 号源计数期望值（供 verify.py / 单测对拍）

幂等：重复执行结果逐字节一致（无随机数、无当前时间）。
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "assets" / "data"
TOKENS = ROOT / "assets" / "tokens"
SEED_JS = ROOT / "reference" / "js" / "seed.js"

WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
WEEKDAY_NAMES = {"mon": "周一", "tue": "周二", "wed": "周三", "thu": "周四",
                 "fri": "周五", "sat": "周六", "sun": "周日"}

# ---------------------------------------------------------------- 科室（全虚构）
MAJORS = [
    {"id": "M1", "name": "内科", "subs": [
        {"id": "S101", "name": "心血管内科"},
        {"id": "S102", "name": "呼吸内科"},
        {"id": "S103", "name": "消化内科"},
    ]},
    {"id": "M2", "name": "外科", "subs": [
        {"id": "S201", "name": "普通外科"},
        {"id": "S202", "name": "骨科"},
        {"id": "S203", "name": "神经外科"},
    ]},
    {"id": "M3", "name": "妇儿", "subs": [
        {"id": "S301", "name": "妇科"},
        {"id": "S302", "name": "产科"},
        {"id": "S303", "name": "儿科"},
    ]},
    {"id": "M4", "name": "医技", "subs": [
        {"id": "S401", "name": "超声医学科"},
        {"id": "S402", "name": "放射诊断科"},
        {"id": "S403", "name": "功能检查科"},
    ]},
]

# 每亚科 4 位医生：[主任医师, 副主任医师, 副主任医师, 主治医师]（姓名全部虚构）
NAMES = {
    "S101": ["顾承岳", "沈亦棠", "陆知衡", "许砚青"],
    "S102": ["梁书蘅", "宋清和", "贺云岫", "邵景行"],
    "S103": ["裴知微", "温书白", "阮清晏", "岑亦舟"],
    "S201": ["霍明远", "傅景深", "邹叙白", "闻予朗"],
    "S202": ["秦越石", "钟叙衡", "白砚洲", "关予安"],
    "S203": ["高见川", "蒋云起", "卢望舒", "莫怀瑾"],
    "S301": ["苏晚晴", "林疏桐", "乔静姝", "祝清妍"],
    "S302": ["叶知秋", "黎清欢", "夏听澜", "池念慈"],
    "S303": ["唐菀青", "狄小满", "阮星遥", "祝安歌"],
    "S401": ["应清嘉", "容知夏", "柳听白", "舒明澈"],
    "S402": ["卓砚清", "辛望舒", "易云舟", "檀知远"],
    "S403": ["席云舒", "荣景和", "储墨白", "聂清远"],
}

# 出诊位图：按「亚科内序号」固定四种周排班（均为 4 个半天 / 周）
SCHEDULE_TEMPLATES = [
    {"mon": ["am", "pm"], "tue": [], "wed": ["am"], "thu": [], "fri": ["am"], "sat": [], "sun": []},   # 主任医师
    {"mon": ["pm"], "tue": ["am", "pm"], "wed": [], "thu": ["am"], "fri": [], "sat": [], "sun": []},    # 副主任医师 A
    {"mon": [], "tue": ["am"], "wed": ["am", "pm"], "thu": [], "fri": [], "sat": ["am"], "sun": []},    # 副主任医师 B
    {"mon": [], "tue": [], "wed": [], "thu": ["am", "pm"], "fri": ["pm"], "sat": [], "sun": ["am"]},    # 主治医师
]
TITLES = [
    {"title": "主任医师", "fee_yuan": 50},
    {"title": "副主任医师", "fee_yuan": 30},
    {"title": "副主任医师", "fee_yuan": 30},
    {"title": "主治医师", "fee_yuan": 15},
]


def build_departments() -> dict:
    return {
        "note": "虚构数据 · 仅用于教学与评测",
        "majors": MAJORS,
    }


def build_doctors() -> dict:
    doctors = []
    n = 0
    for major in MAJORS:
        for sub in major["subs"]:
            for idx, name in enumerate(NAMES[sub["id"]]):
                n += 1
                tpl = SCHEDULE_TEMPLATES[idx]
                schedule = {d: list(tpl[d]) for d in WEEKDAYS}
                doctors.append({
                    "id": f"D{n:03d}",
                    "name": name,
                    "title": TITLES[idx]["title"],
                    "fee_yuan": TITLES[idx]["fee_yuan"],
                    "major_id": major["id"],
                    "sub_id": sub["id"],
                    "schedule": schedule,
                })
    return {"note": "虚构数据 · 仅用于教学与评测；姓名、职称、排班均非真实医生信息", "doctors": doctors}


ERROR_CODES = {
    "INVALID_NAME": "就诊人姓名需为 2–20 个字符",
    "INVALID_IDCARD": "身份证号校验未通过（需 18 位且校验位正确）",
    "INVALID_PHONE": "手机号需为 11 位中国大陆号码",
    "PATIENT_NOT_FOUND": "未找到该就诊人，请先在「就诊人」中添加",
    "PATIENT_DUPLICATE": "该身份证号已存在，请勿重复添加",
    "SLOT_NOT_FOUND": "未找到该号源",
    "SLOT_SUSPENDED": "该半天停诊，无法预约",
    "SLOT_EXPIRED": "该号源已过时（含当日 07:30 后停约）",
    "SLOT_FULL": "该号源已被约满",
    "SAME_SLOT": "该就诊人当日该时段已有有效预约，请勿重复预约",
    "DEPT_DAILY_LIMIT": "该就诊人同一亚科同日最多 2 个有效预约",
    "LIMITED_CONFIRM_REQUIRED": "该就诊人近 30 天内退号已达 3 次，进入限约名单，需二次确认后才能预约",
    "APPT_NOT_FOUND": "未找到该预约单",
    "APPT_NOT_ACTIVE": "该预约单不是待就诊状态，无法操作",
    "REFUND_WINDOW_CLOSED": "已超过退号截止时间（就诊日前 1 天 16:00）",
    "CHANGE_SAME_SLOT": "改约不能选择原号源",
    "WAITLIST_NOT_FULL": "该半天仍有可约号源，无需候补",
    "WAITLIST_DUPLICATE": "该就诊人在此医生处已有 1 条待候补记录",
    "WAITLIST_CONFLICT": "该就诊人当日该时段已有有效预约，不能候补",
    "WAITLIST_NOT_FOUND": "未找到该候补记录",
    "WAITLIST_NOT_WAITING": "该候补记录已不在等待中",
}

SUSPENSIONS = [
    {"doctor_id": "D006", "weekday": "tue", "half": "pm", "reason": "进修学习"},
    {"doctor_id": "D017", "weekday": "wed", "half": "am", "reason": "教学查房"},
    {"doctor_id": "D033", "weekday": "fri", "half": "am", "reason": "对口帮扶"},
    {"doctor_id": "D042", "weekday": "thu", "half": "am", "reason": "设备检修"},
]


def build_rule_params() -> dict:
    return {
        "version": "1.0",
        "timezone": "Asia/Shanghai",
        "release_window_days": 7,
        "slot_step_minutes": 30,
        "sessions": {
            "am": {"label": "上午", "first": "08:00", "last": "11:30"},
            "pm": {"label": "下午", "first": "14:00", "last": "17:30"},
        },
        "normal_per_halfday": 6,
        "addon_per_halfday": 2,
        "today_cutoff": "07:30",
        "same_dept_daily_limit": 2,
        "limited_window_days": 30,
        "limited_cancel_threshold": 3,
        "refund_cutoff_days_before": 1,
        "refund_cutoff_time": "16:00",
        "waitlist_estimate_rules": {"within24h_max_position": 2, "within3d_max_position": 5},
        "suspensions": SUSPENSIONS,
        "error_code_list": list(ERROR_CODES.keys()),
    }


def id_checksum(first17: str) -> str:
    weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
    mapping = "10X98765432"
    total = sum(int(c) * w for c, w in zip(first17, weights))
    return mapping[total % 11]


# 6 位虚构示例就诊人：地区码 610113（格式合法即可，均为算法生成的虚构号）
PATIENT_SPECS = [
    ("P001", "陈砚舟", "61011319860312", 1, "13900010001"),
    ("P002", "苏念慈", "61011319920725", 2, "13900010002"),
    ("P003", "周屿安", "61011319791108", 3, "13900010003"),
    ("P004", "魏清和", "61011320010219", 4, "13900010004"),
    ("P005", "何静姝", "61011319881004", 5, "13900010005"),
    ("P006", "郑星野", "61011320150916", 6, "13900010006"),
]


def build_patients() -> dict:
    patients = []
    for pid, name, base14, seq, phone in PATIENT_SPECS:
        first17 = f"{base14}{seq:03d}"
        patients.append({
            "id": pid,
            "name": name,
            "id_card": first17 + id_checksum(first17),
            "phone": phone,
        })
    return {
        "note": "虚构示例 · 仅用于教学与评测；姓名、身份证号（算法生成）、手机号均为虚构",
        "patients": patients,
    }


def build_copy() -> dict:
    return {
        "brand": {
            "hospital": "浔川大学附属医院",
            "system": "预约挂号模拟系统",
            "short": "浔川附院 · 预约挂号",
            "banner": "虚构数据 · 仅用于教学与评测",
        },
        "nav": {
            "home": "预约挂号", "appointments": "我的预约", "waitlist": "候补队列",
            "stats": "统计对账", "patients": "就诊人",
        },
        "home": {
            "hero_title": "按科室与出诊日，选一位医生看号",
            "hero_sub": "放号窗口为今天起 7 天；每个出诊半天 8 个号序（6 个普通号 + 2 个加号）；当日 07:30 后当日号停约。",
            "filter_major": "大科", "filter_sub": "亚科", "filter_title": "职称",
            "filter_date": "出诊日", "only_available": "只看有号",
            "all": "全部",
            "empty": "没有符合条件的医生，请放宽筛选条件。",
            "fee": "医事服务费", "view_slots": "查看号源",
            "left_format": "近 7 天余号 {n}",
        },
        "slot": {
            "title": "选择日期、半天与号序",
            "back": "返回医生列表",
            "half_am": "上午", "half_pm": "下午",
            "remaining": "余号 {n}/8",
            "labels": {"available": "可约", "full": "已满", "suspended": "停诊", "expired": "已过时"},
            "addon_badge": "加",
            "waitlist_join": "加入候补（当前第 {n} 位）",
            "waitlist_joined": "已加入候补，当前第 {n} 位",
            "waitlist_none": "该半天尚未约满，可直接预约，无需候补",
            "empty_day": "该医生当日不出诊",
        },
        "confirm": {
            "title": "确认预约信息",
            "patient": "就诊人", "notice": "就诊须知",
            "fee": "医事服务费", "submit": "提交预约",
            "limited_warning": "该就诊人近 30 天内退号已达 3 次，处于限约名单；仍要预约为其保留号源，请勾选确认后提交。",
            "limited_confirm": "我已知悉限约规则，仍要预约",
            "success_title": "预约成功",
            "success_body": "预约单号 {no}；请于就诊当日提前 30 分钟到院。",
            "again": "继续预约", "to_list": "查看我的预约",
            "no_patient": "请先选择就诊人",
            "notices": [
                "请于就诊当日提前 30 分钟到院取号；",
                "就诊日前 1 天 16:00 前可在线退号，逾时不可退；",
                "同一就诊人同一时段限 1 个有效预约，同一亚科同日限 2 个；",
                "本系统为教学模拟，不产生真实挂号与费用。",
            ],
        },
        "appointments": {
            "title": "我的预约",
            "tabs": {"all": "全部", "pending": "待就诊", "completed": "已完成", "refunded": "已退号", "cancelled": "已取消"},
            "empty": "暂无预约记录",
            "refund": "退号", "reschedule": "改约",
            "refund_confirm_title": "确认退号",
            "refund_confirm_body": "退号后号源立即释放；若该号源有人候补，队首将自动补位且不可撤回。",
            "refund_ok": "已退号，号源已释放",
            "refund_promoted": "已退号；候补患者 {name} 已自动补位（{no}）",
            "reschedule_tip": "改约模式下请选择新号源；失败将整体回滚",
            "cutoff_hint": "退号截止：{t}",
            "source_waitlist": "候补补位",
        },
        "waitlist": {
            "title": "候补队列",
            "empty": "暂无候补记录",
            "position": "第 {n} 位",
            "estimate": "预估 {text}",
            "cancel": "取消候补",
            "cancel_ok": "已取消候补",
            "status": {"waiting": "等待中", "promoted": "已补位", "cancelled": "已取消", "dropped": "已放弃"},
            "note_format": "候补号 {id}",
        },
        "stats": {
            "title": "统计对账",
            "usage_rate": "号源使用率", "waitlist_rate": "候补成功率",
            "bookable": "可放号数", "booked": "已约号数", "suspended": "停诊号源",
            "waitlist_total": "候补总数", "waitlist_promoted": "补位成功数",
            "by_major": "按大科", "by_title": "按职称", "by_half": "按半天",
            "group": "分组", "rate": "使用率", "total": "合计",
            "reconciled": "Σ 分组 = 合计，已对账",
            "formula": "口径：使用率 = 已约号数 ÷ 可放号数（分母 = 全部号源 − 停诊号源）；候补成功率 = 补位成功数 ÷ 候补总数。",
        },
        "patients": {
            "title": "就诊人",
            "add_title": "新增就诊人",
            "name": "姓名", "id_card": "身份证号", "phone": "手机号",
            "add": "保存就诊人", "added": "已保存就诊人 {name}",
            "sample_note": "示例就诊人（虚构）",
            "id_placeholder": "18 位身份证号", "phone_placeholder": "11 位手机号",
        },
        "common": {"banner": "虚构数据 · 仅用于教学与评测"},
        "errors": ERROR_CODES,
    }


def build_tokens() -> dict:
    tokens = {
        "color.bg": "#F3F6FA",
        "color.surface": "#FFFFFF",
        "color.surface-alt": "#EAF1F8",
        "color.ink": "#17263A",
        "color.ink-muted": "#5A6B80",
        "color.primary": "#1D6FB8",
        "color.primary-strong": "#14538C",
        "color.accent": "#0C7A6B",
        "color.border": "#D5DEE9",
        "color.success": "#1E7F4F",
        "color.danger": "#C0392B",
        "color.warning": "#9A5B00",
        "font.sans": '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif',
        "font.mono": 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
        "font.size-display": "30px",
        "font.size-h1": "24px",
        "font.size-h2": "19px",
        "font.size-body": "15px",
        "font.size-small": "13px",
        "font.line-body": "1.65",
        "space.1": "4px",
        "space.2": "8px",
        "space.3": "12px",
        "space.4": "16px",
        "space.5": "20px",
        "space.6": "24px",
        "space.7": "32px",
        "space.8": "40px",
        "radius.sm": "6px",
        "radius.md": "10px",
        "radius.lg": "16px",
        "radius.pill": "999px",
        "shadow.card": "0 1px 3px rgba(23, 38, 58, 0.08)",
        "shadow.hover": "0 8px 20px rgba(23, 38, 58, 0.14)",
        "motion.fast": "120ms",
        "motion.base": "200ms",
    }
    assert len(tokens) == 36, len(tokens)
    counts = {}
    for k in tokens:
        counts[k.split(".")[0]] = counts.get(k.split(".")[0], 0) + 1
    return {"name": "xunchuan-ui-tokens", "version": "1.0", "count": 36, "counts": counts, "tokens": tokens}


def build_expected() -> dict:
    """号源计数期望（不依赖具体星期：按模板静态统计每周）。"""
    return {
        "note": "期望值：48 位医生 × 每人每周 4 个半天 × 每半天 8 个号序",
        "majors": 4, "subs": 12, "doctors": 48,
        "doctors_per_sub": 4,
        "titles": {"主任医师": 12, "副主任医师": 24, "主治医师": 12},
        "fees_yuan": {"主任医师": 50, "副主任医师": 30, "主治医师": 15},
        "halfdays_per_doctor_per_week": 4,
        "slots_per_halfday": 8,
        "normal_per_halfday": 6,
        "addon_per_halfday": 2,
        "slots_per_doctor_per_window": 32,
        "slots_total_per_window": 1536,
        "suspension_halfdays_per_window": 4,
        "suspended_slots_per_window": 32,
        "bookable_slots_per_window": 1504,
        "patient_samples": 6,
        "error_codes": len(ERROR_CODES),
        "tokens": 36,
    }


def write_json(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    departments = build_departments()
    doctors = build_doctors()
    rule_params = build_rule_params()
    patients = build_patients()
    copy = build_copy()
    tokens = build_tokens()
    expected = build_expected()

    write_json(DATA / "departments.json", departments)
    write_json(DATA / "doctors.json", doctors)
    write_json(DATA / "rule_params.json", rule_params)
    write_json(DATA / "patients.sample.json", patients)
    write_json(DATA / "copy.json", copy)
    write_json(DATA / "expected_counts.json", expected)
    write_json(TOKENS / "tokens.json", tokens)

    seed = {
        "departments": departments,
        "doctors": doctors,
        "rule_params": rule_params,
        "patients": patients,
        "copy": copy,
    }
    js = (
        "// 由 tools/gen_data.py 自动生成，请勿手改；与 assets/data/*.json 逐字段一致。\n"
        "// 全部为虚构数据（仅用于教学与评测）。\n"
        f"export const SEED = {json.dumps(seed, ensure_ascii=False, indent=2)};\n"
        "\nexport default SEED;\n"
    )
    SEED_JS.write_text(js, encoding="utf-8")
    print("generated: departments, doctors(48), rule_params, patients(6), copy, tokens(36), seed.js")


if __name__ == "__main__":
    main()
