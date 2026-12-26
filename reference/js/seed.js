// 由 tools/gen_data.py 自动生成，请勿手改；与 assets/data/*.json 逐字段一致。
// 全部为虚构数据（仅用于教学与评测）。
export const SEED = {
  "departments": {
    "note": "虚构数据 · 仅用于教学与评测",
    "majors": [
      {
        "id": "M1",
        "name": "内科",
        "subs": [
          {
            "id": "S101",
            "name": "心血管内科"
          },
          {
            "id": "S102",
            "name": "呼吸内科"
          },
          {
            "id": "S103",
            "name": "消化内科"
          }
        ]
      },
      {
        "id": "M2",
        "name": "外科",
        "subs": [
          {
            "id": "S201",
            "name": "普通外科"
          },
          {
            "id": "S202",
            "name": "骨科"
          },
          {
            "id": "S203",
            "name": "神经外科"
          }
        ]
      },
      {
        "id": "M3",
        "name": "妇儿",
        "subs": [
          {
            "id": "S301",
            "name": "妇科"
          },
          {
            "id": "S302",
            "name": "产科"
          },
          {
            "id": "S303",
            "name": "儿科"
          }
        ]
      },
      {
        "id": "M4",
        "name": "医技",
        "subs": [
          {
            "id": "S401",
            "name": "超声医学科"
          },
          {
            "id": "S402",
            "name": "放射诊断科"
          },
          {
            "id": "S403",
            "name": "功能检查科"
          }
        ]
      }
    ]
  },
  "doctors": {
    "note": "虚构数据 · 仅用于教学与评测；姓名、职称、排班均非真实医生信息",
    "doctors": [
      {
        "id": "D001",
        "name": "顾承岳",
        "title": "主任医师",
        "fee_yuan": 50,
        "major_id": "M1",
        "sub_id": "S101",
        "schedule": {
          "mon": [
            "am",
            "pm"
          ],
          "tue": [],
          "wed": [
            "am"
          ],
          "thu": [],
          "fri": [
            "am"
          ],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D002",
        "name": "沈亦棠",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M1",
        "sub_id": "S101",
        "schedule": {
          "mon": [
            "pm"
          ],
          "tue": [
            "am",
            "pm"
          ],
          "wed": [],
          "thu": [
            "am"
          ],
          "fri": [],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D003",
        "name": "陆知衡",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M1",
        "sub_id": "S101",
        "schedule": {
          "mon": [],
          "tue": [
            "am"
          ],
          "wed": [
            "am",
            "pm"
          ],
          "thu": [],
          "fri": [],
          "sat": [
            "am"
          ],
          "sun": []
        }
      },
      {
        "id": "D004",
        "name": "许砚青",
        "title": "主治医师",
        "fee_yuan": 15,
        "major_id": "M1",
        "sub_id": "S101",
        "schedule": {
          "mon": [],
          "tue": [],
          "wed": [],
          "thu": [
            "am",
            "pm"
          ],
          "fri": [
            "pm"
          ],
          "sat": [],
          "sun": [
            "am"
          ]
        }
      },
      {
        "id": "D005",
        "name": "梁书蘅",
        "title": "主任医师",
        "fee_yuan": 50,
        "major_id": "M1",
        "sub_id": "S102",
        "schedule": {
          "mon": [
            "am",
            "pm"
          ],
          "tue": [],
          "wed": [
            "am"
          ],
          "thu": [],
          "fri": [
            "am"
          ],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D006",
        "name": "宋清和",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M1",
        "sub_id": "S102",
        "schedule": {
          "mon": [
            "pm"
          ],
          "tue": [
            "am",
            "pm"
          ],
          "wed": [],
          "thu": [
            "am"
          ],
          "fri": [],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D007",
        "name": "贺云岫",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M1",
        "sub_id": "S102",
        "schedule": {
          "mon": [],
          "tue": [
            "am"
          ],
          "wed": [
            "am",
            "pm"
          ],
          "thu": [],
          "fri": [],
          "sat": [
            "am"
          ],
          "sun": []
        }
      },
      {
        "id": "D008",
        "name": "邵景行",
        "title": "主治医师",
        "fee_yuan": 15,
        "major_id": "M1",
        "sub_id": "S102",
        "schedule": {
          "mon": [],
          "tue": [],
          "wed": [],
          "thu": [
            "am",
            "pm"
          ],
          "fri": [
            "pm"
          ],
          "sat": [],
          "sun": [
            "am"
          ]
        }
      },
      {
        "id": "D009",
        "name": "裴知微",
        "title": "主任医师",
        "fee_yuan": 50,
        "major_id": "M1",
        "sub_id": "S103",
        "schedule": {
          "mon": [
            "am",
            "pm"
          ],
          "tue": [],
          "wed": [
            "am"
          ],
          "thu": [],
          "fri": [
            "am"
          ],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D010",
        "name": "温书白",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M1",
        "sub_id": "S103",
        "schedule": {
          "mon": [
            "pm"
          ],
          "tue": [
            "am",
            "pm"
          ],
          "wed": [],
          "thu": [
            "am"
          ],
          "fri": [],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D011",
        "name": "阮清晏",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M1",
        "sub_id": "S103",
        "schedule": {
          "mon": [],
          "tue": [
            "am"
          ],
          "wed": [
            "am",
            "pm"
          ],
          "thu": [],
          "fri": [],
          "sat": [
            "am"
          ],
          "sun": []
        }
      },
      {
        "id": "D012",
        "name": "岑亦舟",
        "title": "主治医师",
        "fee_yuan": 15,
        "major_id": "M1",
        "sub_id": "S103",
        "schedule": {
          "mon": [],
          "tue": [],
          "wed": [],
          "thu": [
            "am",
            "pm"
          ],
          "fri": [
            "pm"
          ],
          "sat": [],
          "sun": [
            "am"
          ]
        }
      },
      {
        "id": "D013",
        "name": "霍明远",
        "title": "主任医师",
        "fee_yuan": 50,
        "major_id": "M2",
        "sub_id": "S201",
        "schedule": {
          "mon": [
            "am",
            "pm"
          ],
          "tue": [],
          "wed": [
            "am"
          ],
          "thu": [],
          "fri": [
            "am"
          ],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D014",
        "name": "傅景深",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M2",
        "sub_id": "S201",
        "schedule": {
          "mon": [
            "pm"
          ],
          "tue": [
            "am",
            "pm"
          ],
          "wed": [],
          "thu": [
            "am"
          ],
          "fri": [],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D015",
        "name": "邹叙白",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M2",
        "sub_id": "S201",
        "schedule": {
          "mon": [],
          "tue": [
            "am"
          ],
          "wed": [
            "am",
            "pm"
          ],
          "thu": [],
          "fri": [],
          "sat": [
            "am"
          ],
          "sun": []
        }
      },
      {
        "id": "D016",
        "name": "闻予朗",
        "title": "主治医师",
        "fee_yuan": 15,
        "major_id": "M2",
        "sub_id": "S201",
        "schedule": {
          "mon": [],
          "tue": [],
          "wed": [],
          "thu": [
            "am",
            "pm"
          ],
          "fri": [
            "pm"
          ],
          "sat": [],
          "sun": [
            "am"
          ]
        }
      },
      {
        "id": "D017",
        "name": "秦越石",
        "title": "主任医师",
        "fee_yuan": 50,
        "major_id": "M2",
        "sub_id": "S202",
        "schedule": {
          "mon": [
            "am",
            "pm"
          ],
          "tue": [],
          "wed": [
            "am"
          ],
          "thu": [],
          "fri": [
            "am"
          ],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D018",
        "name": "钟叙衡",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M2",
        "sub_id": "S202",
        "schedule": {
          "mon": [
            "pm"
          ],
          "tue": [
            "am",
            "pm"
          ],
          "wed": [],
          "thu": [
            "am"
          ],
          "fri": [],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D019",
        "name": "白砚洲",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M2",
        "sub_id": "S202",
        "schedule": {
          "mon": [],
          "tue": [
            "am"
          ],
          "wed": [
            "am",
            "pm"
          ],
          "thu": [],
          "fri": [],
          "sat": [
            "am"
          ],
          "sun": []
        }
      },
      {
        "id": "D020",
        "name": "关予安",
        "title": "主治医师",
        "fee_yuan": 15,
        "major_id": "M2",
        "sub_id": "S202",
        "schedule": {
          "mon": [],
          "tue": [],
          "wed": [],
          "thu": [
            "am",
            "pm"
          ],
          "fri": [
            "pm"
          ],
          "sat": [],
          "sun": [
            "am"
          ]
        }
      },
      {
        "id": "D021",
        "name": "高见川",
        "title": "主任医师",
        "fee_yuan": 50,
        "major_id": "M2",
        "sub_id": "S203",
        "schedule": {
          "mon": [
            "am",
            "pm"
          ],
          "tue": [],
          "wed": [
            "am"
          ],
          "thu": [],
          "fri": [
            "am"
          ],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D022",
        "name": "蒋云起",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M2",
        "sub_id": "S203",
        "schedule": {
          "mon": [
            "pm"
          ],
          "tue": [
            "am",
            "pm"
          ],
          "wed": [],
          "thu": [
            "am"
          ],
          "fri": [],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D023",
        "name": "卢望舒",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M2",
        "sub_id": "S203",
        "schedule": {
          "mon": [],
          "tue": [
            "am"
          ],
          "wed": [
            "am",
            "pm"
          ],
          "thu": [],
          "fri": [],
          "sat": [
            "am"
          ],
          "sun": []
        }
      },
      {
        "id": "D024",
        "name": "莫怀瑾",
        "title": "主治医师",
        "fee_yuan": 15,
        "major_id": "M2",
        "sub_id": "S203",
        "schedule": {
          "mon": [],
          "tue": [],
          "wed": [],
          "thu": [
            "am",
            "pm"
          ],
          "fri": [
            "pm"
          ],
          "sat": [],
          "sun": [
            "am"
          ]
        }
      },
      {
        "id": "D025",
        "name": "苏晚晴",
        "title": "主任医师",
        "fee_yuan": 50,
        "major_id": "M3",
        "sub_id": "S301",
        "schedule": {
          "mon": [
            "am",
            "pm"
          ],
          "tue": [],
          "wed": [
            "am"
          ],
          "thu": [],
          "fri": [
            "am"
          ],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D026",
        "name": "林疏桐",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M3",
        "sub_id": "S301",
        "schedule": {
          "mon": [
            "pm"
          ],
          "tue": [
            "am",
            "pm"
          ],
          "wed": [],
          "thu": [
            "am"
          ],
          "fri": [],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D027",
        "name": "乔静姝",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M3",
        "sub_id": "S301",
        "schedule": {
          "mon": [],
          "tue": [
            "am"
          ],
          "wed": [
            "am",
            "pm"
          ],
          "thu": [],
          "fri": [],
          "sat": [
            "am"
          ],
          "sun": []
        }
      },
      {
        "id": "D028",
        "name": "祝清妍",
        "title": "主治医师",
        "fee_yuan": 15,
        "major_id": "M3",
        "sub_id": "S301",
        "schedule": {
          "mon": [],
          "tue": [],
          "wed": [],
          "thu": [
            "am",
            "pm"
          ],
          "fri": [
            "pm"
          ],
          "sat": [],
          "sun": [
            "am"
          ]
        }
      },
      {
        "id": "D029",
        "name": "叶知秋",
        "title": "主任医师",
        "fee_yuan": 50,
        "major_id": "M3",
        "sub_id": "S302",
        "schedule": {
          "mon": [
            "am",
            "pm"
          ],
          "tue": [],
          "wed": [
            "am"
          ],
          "thu": [],
          "fri": [
            "am"
          ],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D030",
        "name": "黎清欢",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M3",
        "sub_id": "S302",
        "schedule": {
          "mon": [
            "pm"
          ],
          "tue": [
            "am",
            "pm"
          ],
          "wed": [],
          "thu": [
            "am"
          ],
          "fri": [],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D031",
        "name": "夏听澜",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M3",
        "sub_id": "S302",
        "schedule": {
          "mon": [],
          "tue": [
            "am"
          ],
          "wed": [
            "am",
            "pm"
          ],
          "thu": [],
          "fri": [],
          "sat": [
            "am"
          ],
          "sun": []
        }
      },
      {
        "id": "D032",
        "name": "池念慈",
        "title": "主治医师",
        "fee_yuan": 15,
        "major_id": "M3",
        "sub_id": "S302",
        "schedule": {
          "mon": [],
          "tue": [],
          "wed": [],
          "thu": [
            "am",
            "pm"
          ],
          "fri": [
            "pm"
          ],
          "sat": [],
          "sun": [
            "am"
          ]
        }
      },
      {
        "id": "D033",
        "name": "唐菀青",
        "title": "主任医师",
        "fee_yuan": 50,
        "major_id": "M3",
        "sub_id": "S303",
        "schedule": {
          "mon": [
            "am",
            "pm"
          ],
          "tue": [],
          "wed": [
            "am"
          ],
          "thu": [],
          "fri": [
            "am"
          ],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D034",
        "name": "狄小满",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M3",
        "sub_id": "S303",
        "schedule": {
          "mon": [
            "pm"
          ],
          "tue": [
            "am",
            "pm"
          ],
          "wed": [],
          "thu": [
            "am"
          ],
          "fri": [],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D035",
        "name": "阮星遥",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M3",
        "sub_id": "S303",
        "schedule": {
          "mon": [],
          "tue": [
            "am"
          ],
          "wed": [
            "am",
            "pm"
          ],
          "thu": [],
          "fri": [],
          "sat": [
            "am"
          ],
          "sun": []
        }
      },
      {
        "id": "D036",
        "name": "祝安歌",
        "title": "主治医师",
        "fee_yuan": 15,
        "major_id": "M3",
        "sub_id": "S303",
        "schedule": {
          "mon": [],
          "tue": [],
          "wed": [],
          "thu": [
            "am",
            "pm"
          ],
          "fri": [
            "pm"
          ],
          "sat": [],
          "sun": [
            "am"
          ]
        }
      },
      {
        "id": "D037",
        "name": "应清嘉",
        "title": "主任医师",
        "fee_yuan": 50,
        "major_id": "M4",
        "sub_id": "S401",
        "schedule": {
          "mon": [
            "am",
            "pm"
          ],
          "tue": [],
          "wed": [
            "am"
          ],
          "thu": [],
          "fri": [
            "am"
          ],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D038",
        "name": "容知夏",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M4",
        "sub_id": "S401",
        "schedule": {
          "mon": [
            "pm"
          ],
          "tue": [
            "am",
            "pm"
          ],
          "wed": [],
          "thu": [
            "am"
          ],
          "fri": [],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D039",
        "name": "柳听白",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M4",
        "sub_id": "S401",
        "schedule": {
          "mon": [],
          "tue": [
            "am"
          ],
          "wed": [
            "am",
            "pm"
          ],
          "thu": [],
          "fri": [],
          "sat": [
            "am"
          ],
          "sun": []
        }
      },
      {
        "id": "D040",
        "name": "舒明澈",
        "title": "主治医师",
        "fee_yuan": 15,
        "major_id": "M4",
        "sub_id": "S401",
        "schedule": {
          "mon": [],
          "tue": [],
          "wed": [],
          "thu": [
            "am",
            "pm"
          ],
          "fri": [
            "pm"
          ],
          "sat": [],
          "sun": [
            "am"
          ]
        }
      },
      {
        "id": "D041",
        "name": "卓砚清",
        "title": "主任医师",
        "fee_yuan": 50,
        "major_id": "M4",
        "sub_id": "S402",
        "schedule": {
          "mon": [
            "am",
            "pm"
          ],
          "tue": [],
          "wed": [
            "am"
          ],
          "thu": [],
          "fri": [
            "am"
          ],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D042",
        "name": "辛望舒",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M4",
        "sub_id": "S402",
        "schedule": {
          "mon": [
            "pm"
          ],
          "tue": [
            "am",
            "pm"
          ],
          "wed": [],
          "thu": [
            "am"
          ],
          "fri": [],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D043",
        "name": "易云舟",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M4",
        "sub_id": "S402",
        "schedule": {
          "mon": [],
          "tue": [
            "am"
          ],
          "wed": [
            "am",
            "pm"
          ],
          "thu": [],
          "fri": [],
          "sat": [
            "am"
          ],
          "sun": []
        }
      },
      {
        "id": "D044",
        "name": "檀知远",
        "title": "主治医师",
        "fee_yuan": 15,
        "major_id": "M4",
        "sub_id": "S402",
        "schedule": {
          "mon": [],
          "tue": [],
          "wed": [],
          "thu": [
            "am",
            "pm"
          ],
          "fri": [
            "pm"
          ],
          "sat": [],
          "sun": [
            "am"
          ]
        }
      },
      {
        "id": "D045",
        "name": "席云舒",
        "title": "主任医师",
        "fee_yuan": 50,
        "major_id": "M4",
        "sub_id": "S403",
        "schedule": {
          "mon": [
            "am",
            "pm"
          ],
          "tue": [],
          "wed": [
            "am"
          ],
          "thu": [],
          "fri": [
            "am"
          ],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D046",
        "name": "荣景和",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M4",
        "sub_id": "S403",
        "schedule": {
          "mon": [
            "pm"
          ],
          "tue": [
            "am",
            "pm"
          ],
          "wed": [],
          "thu": [
            "am"
          ],
          "fri": [],
          "sat": [],
          "sun": []
        }
      },
      {
        "id": "D047",
        "name": "储墨白",
        "title": "副主任医师",
        "fee_yuan": 30,
        "major_id": "M4",
        "sub_id": "S403",
        "schedule": {
          "mon": [],
          "tue": [
            "am"
          ],
          "wed": [
            "am",
            "pm"
          ],
          "thu": [],
          "fri": [],
          "sat": [
            "am"
          ],
          "sun": []
        }
      },
      {
        "id": "D048",
        "name": "聂清远",
        "title": "主治医师",
        "fee_yuan": 15,
        "major_id": "M4",
        "sub_id": "S403",
        "schedule": {
          "mon": [],
          "tue": [],
          "wed": [],
          "thu": [
            "am",
            "pm"
          ],
          "fri": [
            "pm"
          ],
          "sat": [],
          "sun": [
            "am"
          ]
        }
      }
    ]
  },
  "rule_params": {
    "version": "1.0",
    "timezone": "Asia/Shanghai",
    "release_window_days": 7,
    "slot_step_minutes": 30,
    "sessions": {
      "am": {
        "label": "上午",
        "first": "08:00",
        "last": "11:30"
      },
      "pm": {
        "label": "下午",
        "first": "14:00",
        "last": "17:30"
      }
    },
    "normal_per_halfday": 6,
    "addon_per_halfday": 2,
    "today_cutoff": "07:30",
    "same_dept_daily_limit": 2,
    "limited_window_days": 30,
    "limited_cancel_threshold": 3,
    "refund_cutoff_days_before": 1,
    "refund_cutoff_time": "16:00",
    "waitlist_estimate_rules": {
      "within24h_max_position": 2,
      "within3d_max_position": 5
    },
    "suspensions": [
      {
        "doctor_id": "D006",
        "weekday": "tue",
        "half": "pm",
        "reason": "进修学习"
      },
      {
        "doctor_id": "D017",
        "weekday": "wed",
        "half": "am",
        "reason": "教学查房"
      },
      {
        "doctor_id": "D033",
        "weekday": "fri",
        "half": "am",
        "reason": "对口帮扶"
      },
      {
        "doctor_id": "D042",
        "weekday": "thu",
        "half": "am",
        "reason": "设备检修"
      }
    ],
    "error_code_list": [
      "INVALID_NAME",
      "INVALID_IDCARD",
      "INVALID_PHONE",
      "PATIENT_NOT_FOUND",
      "PATIENT_DUPLICATE",
      "SLOT_NOT_FOUND",
      "SLOT_SUSPENDED",
      "SLOT_EXPIRED",
      "SLOT_FULL",
      "SAME_SLOT",
      "DEPT_DAILY_LIMIT",
      "LIMITED_CONFIRM_REQUIRED",
      "APPT_NOT_FOUND",
      "APPT_NOT_ACTIVE",
      "REFUND_WINDOW_CLOSED",
      "CHANGE_SAME_SLOT",
      "WAITLIST_NOT_FULL",
      "WAITLIST_DUPLICATE",
      "WAITLIST_CONFLICT",
      "WAITLIST_NOT_FOUND",
      "WAITLIST_NOT_WAITING"
    ]
  },
  "patients": {
    "note": "虚构示例 · 仅用于教学与评测；姓名、身份证号（算法生成）、手机号均为虚构",
    "patients": [
      {
        "id": "P001",
        "name": "陈砚舟",
        "id_card": "610113198603120018",
        "phone": "13900010001"
      },
      {
        "id": "P002",
        "name": "苏念慈",
        "id_card": "610113199207250026",
        "phone": "13900010002"
      },
      {
        "id": "P003",
        "name": "周屿安",
        "id_card": "610113197911080033",
        "phone": "13900010003"
      },
      {
        "id": "P004",
        "name": "魏清和",
        "id_card": "610113200102190042",
        "phone": "13900010004"
      },
      {
        "id": "P005",
        "name": "何静姝",
        "id_card": "610113198810040053",
        "phone": "13900010005"
      },
      {
        "id": "P006",
        "name": "郑星野",
        "id_card": "610113201509160069",
        "phone": "13900010006"
      }
    ]
  },
  "copy": {
    "brand": {
      "hospital": "浔川大学附属医院",
      "system": "预约挂号模拟系统",
      "short": "浔川附院 · 预约挂号",
      "banner": "虚构数据 · 仅用于教学与评测"
    },
    "nav": {
      "home": "预约挂号",
      "appointments": "我的预约",
      "waitlist": "候补队列",
      "stats": "统计对账",
      "patients": "就诊人"
    },
    "home": {
      "hero_title": "按科室与出诊日，选一位医生看号",
      "hero_sub": "放号窗口为今天起 7 天；每个出诊半天 8 个号序（6 个普通号 + 2 个加号）；当日 07:30 后当日号停约。",
      "filter_major": "大科",
      "filter_sub": "亚科",
      "filter_title": "职称",
      "filter_date": "出诊日",
      "only_available": "只看有号",
      "all": "全部",
      "empty": "没有符合条件的医生，请放宽筛选条件。",
      "fee": "医事服务费",
      "view_slots": "查看号源",
      "left_format": "近 7 天余号 {n}"
    },
    "slot": {
      "title": "选择日期、半天与号序",
      "back": "返回医生列表",
      "half_am": "上午",
      "half_pm": "下午",
      "remaining": "余号 {n}/8",
      "labels": {
        "available": "可约",
        "full": "已满",
        "suspended": "停诊",
        "expired": "已过时"
      },
      "addon_badge": "加",
      "waitlist_join": "加入候补（当前第 {n} 位）",
      "waitlist_joined": "已加入候补，当前第 {n} 位",
      "waitlist_none": "该半天尚未约满，可直接预约，无需候补",
      "empty_day": "该医生当日不出诊"
    },
    "confirm": {
      "title": "确认预约信息",
      "patient": "就诊人",
      "notice": "就诊须知",
      "fee": "医事服务费",
      "submit": "提交预约",
      "limited_warning": "该就诊人近 30 天内退号已达 3 次，处于限约名单；仍要预约为其保留号源，请勾选确认后提交。",
      "limited_confirm": "我已知悉限约规则，仍要预约",
      "success_title": "预约成功",
      "success_body": "预约单号 {no}；请于就诊当日提前 30 分钟到院。",
      "again": "继续预约",
      "to_list": "查看我的预约",
      "no_patient": "请先选择就诊人",
      "notices": [
        "请于就诊当日提前 30 分钟到院取号；",
        "就诊日前 1 天 16:00 前可在线退号，逾时不可退；",
        "同一就诊人同一时段限 1 个有效预约，同一亚科同日限 2 个；",
        "本系统为教学模拟，不产生真实挂号与费用。"
      ]
    },
    "appointments": {
      "title": "我的预约",
      "tabs": {
        "all": "全部",
        "pending": "待就诊",
        "completed": "已完成",
        "refunded": "已退号",
        "cancelled": "已取消"
      },
      "empty": "暂无预约记录",
      "refund": "退号",
      "reschedule": "改约",
      "refund_confirm_title": "确认退号",
      "refund_confirm_body": "退号后号源立即释放；若该号源有人候补，队首将自动补位且不可撤回。",
      "refund_ok": "已退号，号源已释放",
      "refund_promoted": "已退号；候补患者 {name} 已自动补位（{no}）",
      "reschedule_tip": "改约模式下请选择新号源；失败将整体回滚",
      "cutoff_hint": "退号截止：{t}",
      "source_waitlist": "候补补位"
    },
    "waitlist": {
      "title": "候补队列",
      "empty": "暂无候补记录",
      "position": "第 {n} 位",
      "estimate": "预估 {text}",
      "cancel": "取消候补",
      "cancel_ok": "已取消候补",
      "status": {
        "waiting": "等待中",
        "promoted": "已补位",
        "cancelled": "已取消",
        "dropped": "已放弃"
      },
      "note_format": "候补号 {id}"
    },
    "stats": {
      "title": "统计对账",
      "usage_rate": "号源使用率",
      "waitlist_rate": "候补成功率",
      "bookable": "可放号数",
      "booked": "已约号数",
      "suspended": "停诊号源",
      "waitlist_total": "候补总数",
      "waitlist_promoted": "补位成功数",
      "by_major": "按大科",
      "by_title": "按职称",
      "by_half": "按半天",
      "group": "分组",
      "rate": "使用率",
      "total": "合计",
      "reconciled": "Σ 分组 = 合计，已对账",
      "formula": "口径：使用率 = 已约号数 ÷ 可放号数（分母 = 全部号源 − 停诊号源）；候补成功率 = 补位成功数 ÷ 候补总数。"
    },
    "patients": {
      "title": "就诊人",
      "add_title": "新增就诊人",
      "name": "姓名",
      "id_card": "身份证号",
      "phone": "手机号",
      "add": "保存就诊人",
      "added": "已保存就诊人 {name}",
      "sample_note": "示例就诊人（虚构）",
      "id_placeholder": "18 位身份证号",
      "phone_placeholder": "11 位手机号"
    },
    "common": {
      "banner": "虚构数据 · 仅用于教学与评测"
    },
    "errors": {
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
      "WAITLIST_NOT_WAITING": "该候补记录已不在等待中"
    }
  }
};

export default SEED;
