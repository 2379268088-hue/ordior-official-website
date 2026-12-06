// Site content follows the supplied construction plans and survey summaries.
function deepFreeze(value) {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

export const OVERVIEW_DATA = deepFreeze({
  "companyNameZh": "海南临绪元畴智能科技有限公司",
  "brandNameEn": "ORDIOR",
  "brandShortZh": "临绪元畴",
  "positioning": "扎根海南陵水黎安国际教育创新试验区的本土高校跨专业科创企业，聚焦产教融合型园区数字化建设与运营服务",
  "location": "海南陵水黎安国际教育创新试验区",
  "dualMode": "场景落地 + 人才实训",
  "strategicPartner": "海南黎安数字科技发展有限公司 · 鸿蒙双创工坊",
  "summary": "扎根海南陵水黎安国际教育创新试验区的本土学生科创团队，由区内多所 985、211 高校跨专业学生组建。团队独家联动海南黎安数字科技发展有限公司旗下鸿蒙双创工坊，直接面向园区真实业务场景输出可验收的数字化产品，同步沉淀本土实训人才成果。",
  "teamOrigin": "黎安国际教育创新试验区多所 985、211 高校计算机、软件、设计、新闻传播、统计与管理跨专业团队",
  "vision": "持续打磨产教融合数字化服务模式，扎根试验区深耕细作，以青年科创力量助力园区智慧化建设与教育创新发展，为海南自贸港建设输出可复制的学生创业实践样本。",
  "stats": [
    {
      "id": "workshop-scale",
      "value": "20–30",
      "unit": "人",
      "label": "鸿蒙双创工坊实训梯队",
      "detail": "8人核心项目组协同首批24个工坊实训岗位测算编制",
      "scopeNote": "项目建设与实训方案测算口径"
    },
    {
      "id": "university-genes",
      "value": "985·211",
      "unit": "跨校共建",
      "label": "试验区本土科创团队",
      "detail": "汇聚园区入驻高校计算机、软件、视觉传达、新传与数据方向成员",
      "scopeNote": "团队组织构成"
    },
    {
      "id": "survey-sample",
      "value": "397",
      "unit": "份",
      "label": "园区出行实证问卷样本",
      "detail": "另含224份气膜体育馆专项需求样本，驱动一期功能收敛",
      "scopeNote": "2026年11月专项调研有效样本"
    },
    {
      "id": "flagship-systems",
      "value": "3",
      "unit": "大场景",
      "label": "试验区数字化建设方案",
      "detail": "覆盖你好黎安综合小程序、智慧摆渡车调度预估与气膜馆预约核验",
      "scopeNote": "园区专项建设与运维方案"
    }
  ],
  "pillars": [
    {
      "id": "01",
      "indexCode": "01",
      "title": "技术价值 · 场景落地",
      "subtitle": "Digital Product Delivery",
      "summary": "立足试验区跨校共享教学与公共生活场景，在既有入口上增量补齐实时状态、冲突校验、弱网降级与分级运维能力，避免重复造轮子。",
      "deliverables": [
        "统一账号与诉求工单流转",
        "车载定位断联时刻表兜底",
        "场馆排期并发锁与离线核验"
      ]
    },
    {
      "id": "02",
      "indexCode": "02",
      "title": "教育价值 · 人才实训",
      "subtitle": "HarmonyOS Workshop Training",
      "summary": "独家联动鸿蒙双创工坊，实行“学生按岗实作、专业导师审定架构与代码合并、凭真实交付物考核”的带教制度。",
      "deliverables": [
        "测试/内容/数据/技术支持四组轮值",
        "半天样件试作与两周脱敏训练",
        "主备AB角交接与实训学分认定依据"
      ]
    },
    {
      "id": "03",
      "indexCode": "03",
      "title": "治理闭环 · 长效演进",
      "subtitle": "Auditable Operations",
      "summary": "建立需求签字准入、双周迭代验收、数据更新时间公示与三级故障响应规范，确保每项功能有人维护、每次变更留痕可查。",
      "deliverables": [
        "首90天四阶段平稳接管台账",
        "三级故障响应与工坊技术兜底",
        "预测与现场实测配对验收矩阵"
      ]
    }
  ]
});

export const PROJECTS_DATA = deepFreeze([
  {
    "slug": "nihao-lian",
    "indexCode": "01",
    "title": "「你好黎安」综合服务小程序建设运营与技术运维",
    "subtitle": "四大核心业务模块 · 首90天平稳接管与双周迭代机制",
    "category": "campus_platform",
    "categoryLabel": "综合数字底座",
    "status": "建设运营与技术运维方案（18个月三阶段规划）",
    "summary": "面向试验区师生、管理部门与入驻企业，整合政务与园区信息、校园生活、产教融合、企业服务四大模块，共用一套身份、消息与工单底座；各模块支持独立上线、互不阻塞，外部接口未就绪时提供人工维护与时刻表降级呈现。",
    "evidenceScope": "依据《你好黎安小程序建设运营与技术运维方案》（2026年11月），正式响应时限与排期以双方确认合同为准。",
    "trainingLinkage": "配置8人核心团队协同首批24个鸿蒙双创工坊实训岗位（测试8、内容8、数据4、技术支持4），实训生负责用例执行、指南校对与报表核查，专业导师全权把控架构评审与生产环境故障修复。",
    "metrics": [
      {
        "label": "核心业务模块",
        "value": "4",
        "unit": "大模块",
        "note": "政务与园区信息、校园生活、产教融合、企业服务"
      },
      {
        "label": "首期平稳接管",
        "value": "90",
        "unit": "天",
        "note": "盘点交接(1-15天)、稳定基线(16-30天)、高频优化(31-60天)、试用复盘(61-90天)"
      },
      {
        "label": "版本迭代周期",
        "value": "14",
        "unit": "天/版",
        "note": "每周评审需求与接口依赖，每两周完成自测、验收与可回退发布"
      },
      {
        "label": "一级故障响应建议",
        "value": "≤30",
        "unit": "分钟",
        "note": "方案建议值：4小时内恢复或提供替代方案，正式时限以运维协议为准"
      }
    ],
    "architecture": {
      "pattern": "统一身份消息工单底座 + 四模块解耦演进",
      "layers": [
        {
          "name": "多角色小程序端",
          "detail": "面向师生、入驻企业与管理人员分级展示中英双语高频服务入口与统一搜索"
        },
        {
          "name": "核心业务与工单中台",
          "detail": "承载分级公告矩阵、一站式办事指南、统一诉求流转、督办提醒与操作审计留痕"
        },
        {
          "name": "外部接口与降级网关",
          "detail": "对接摆渡车GPS、场馆排期与高校信息员核稿流；超2个工作日未反馈自动标注“待高校确认”及更新时间"
        },
        {
          "name": "云资源与灾备体系",
          "detail": "开发、测试与生产环境隔离，关键业务数据每日备份并按月抽查恢复演练"
        }
      ]
    },
    "demoState": {
      "mode": "operations_workbench",
      "handoverDay": 45,
      "handoverStage": "第31–60天 · 改善高频体验与中英关键页校对",
      "modules": [
        {
          "code": "M01",
          "name": "政务与园区信息",
          "priority": "P0",
          "state": "基线运行演示",
          "items": [
            "分级公告矩阵",
            "一站式办事指南",
            "统一诉求工单",
            "园区数字地图"
          ]
        },
        {
          "code": "M02",
          "name": "校园生活",
          "priority": "P0",
          "state": "高频联调演示",
          "items": [
            "摆渡车实时与时刻表",
            "气膜馆排期预约",
            "失物招领与社区匹配"
          ]
        },
        {
          "code": "M03",
          "name": "产教融合",
          "priority": "P0",
          "state": "工坊对接演示",
          "items": [
            "工坊实训岗位专区",
            "校企技术需求墙",
            "青年创业政策指引"
          ]
        },
        {
          "code": "M04",
          "name": "企业服务",
          "priority": "P0",
          "state": "诉求导流演示",
          "items": [
            "园区企业办事指引",
            "数字化服务名录",
            "政企诉求直通窗"
          ]
        }
      ],
      "triageMatrix": [
        {
          "level": "L1 一级故障",
          "scope": "核心访问或主要功能全面中断",
          "response": "30分钟内响应",
          "recovery": "4小时内恢复或启用替代方案",
          "owner": "工坊技术负责人牵头"
        },
        {
          "level": "L2 二级故障",
          "scope": "单项功能异常或局部用户受阻",
          "response": "2小时内响应",
          "recovery": "24小时内修复或明确排期",
          "owner": "工坊专业工程师处置"
        },
        {
          "level": "L3 三级问题",
          "scope": "界面体验细节与常规改进建议",
          "response": "1个工作日确认",
          "recovery": "纳入双周迭代版本计划",
          "owner": "产品与测试实训组跟进"
        }
      ],
      "sandboxLabel": "方案架构交互沙盒 / 试运行验收演示（Architecture & Pilot Sandbox）"
    },
    "highlights": [
      "首90天不盲目堆砌新页面，优先建立账号资产清单、主流程基线、内容责任人台账与工单闭环",
      "建立一级（30分钟响应/4小时恢复或替代）、二级（2小时响应/24小时修复）、三级（1工作日确认）分级运维机制",
      "跨校内容实行高校信息员两工作日核稿制，逾期明确展示来源、上次更新时间与“待高校确认”状态",
      "政务公告、生活接驳、实训就业与企业服务共享一套待办消息，消除多群通知割裂"
    ]
  },
  {
    "slug": "smart-shuttle",
    "indexCode": "02",
    "title": "园区智慧摆渡车实时定位与调度预估平台",
    "subtitle": "5秒级车辆信标刷新目标 · 断联偏线自动切换时刻表兜底",
    "category": "smart_mobility",
    "categoryLabel": "智慧接驳出行",
    "status": "一期功能设计与线路试运行验收方案",
    "summary": "围绕黎安试验区30所中外高校、388门跨校共享课程带来的高频跨区通行场景，在既有小程序车辆入口上增量构建在岗车辆地图、站点级预计到站计算、调度变更推送及中英俄法泰五语界面，解决师生候车时间难以预期的核心痛点。",
    "evidenceScope": "依据《智慧出行平台建设方案·摆渡车服务详细方案》（2026年11月），5秒为定位设备正常时的建议刷新目标，实际到站误差按线路与时段分组实测核定。",
    "trainingLinkage": "工坊实训团队参与随车站点坐标采录、多语种词条核校、模拟定位中断降级演练，以及高峰/平峰预测与实到样本配对统计。",
    "metrics": [
      {
        "label": "优先期盼到站预估",
        "value": "41.06%",
        "unit": "163/397人",
        "note": "出行问卷多选题（n=397）中获选人数最多的改进项"
      },
      {
        "label": "定位刷新建议目标",
        "value": "5",
        "unit": "秒/次",
        "note": "车载设备正常在线时的刷新目标，绝不将陈旧坐标伪装成实时位置"
      },
      {
        "label": "多语种无障碍覆盖",
        "value": "5",
        "unit": "种语言",
        "note": "中文、英文、俄语、法语、泰语，经园区及外籍师生代表校对"
      },
      {
        "label": "跨校共享通行背景",
        "value": "388",
        "unit": "门共享课",
        "note": "2026秋季学期公开数据（选课超8400人次，不直接等同乘车人次）"
      }
    ],
    "architecture": {
      "pattern": "既有小程序入口复用 + 实时定位流与固定时刻表双态融合",
      "layers": [
        {
          "name": "师生五语查询端",
          "detail": "展示在岗车辆方向、站点首末班、最近车辆ETA预估、常用路线收藏与到站订阅提醒"
        },
        {
          "name": "司机班次作业端",
          "detail": "接收当日排班与调度变更、按序语音播报站点、图文上报故障或道路受阻（不含考勤绩效）"
        },
        {
          "name": "运营调度管理台",
          "detail": "集中监控车辆在线/离线/偏线状态，一键发布临时停运、绕行与大型活动接驳专线"
        },
        {
          "name": "可信状态与降级引擎",
          "detail": "检测GPS漂移、偏离路线或超时断更，立即标记“位置待核实”并附最后更新时间，自动回退固定时刻表"
        }
      ]
    },
    "demoState": {
      "mode": "telemetry_and_fallback",
      "refreshTargetSeconds": 5,
      "supportedLanguages": [
        "zh-CN",
        "en",
        "ru",
        "fr",
        "th"
      ],
      "routes": [
        {
          "routeId": "R1",
          "name": "环园教学生活主线（外环）",
          "operatingHours": "07:10–22:30",
          "stops": [
            "生活一区站",
            "公共教学楼群",
            "图书馆报告厅",
            "综合体育中心/气膜馆",
            "双创中心站",
            "生活二区站"
          ],
          "vehicles": [
            {
              "vehicleCode": "LA-01",
              "telemetryState": "ONLINE",
              "currentStop": "公共教学楼群",
              "nextStop": "图书馆报告厅",
              "etaMinutes": 3,
              "lastUpdatedSecondsAgo": 4
            },
            {
              "vehicleCode": "LA-02",
              "telemetryState": "VERIFY_REQUIRED",
              "statusLabel": "位置待核实",
              "reason": "GPS信号超时未上报，已自动切换固定时刻表兜底",
              "lastTrustedTime": "17:05:12",
              "fallbackScheduleNext": "17:15 发车班次"
            }
          ]
        },
        {
          "routeId": "R2",
          "name": "跨校实验与生活接驳专线",
          "operatingHours": "07:30–21:40",
          "stops": [
            "生活三区站",
            "公共实验楼",
            "海洋科技楼",
            "食堂商业街",
            "气膜体育馆"
          ],
          "vehicles": [
            {
              "vehicleCode": "LA-05",
              "telemetryState": "ONLINE",
              "currentStop": "公共实验楼",
              "nextStop": "食堂商业街",
              "etaMinutes": 5,
              "lastUpdatedSecondsAgo": 3
            }
          ]
        }
      ],
      "sandboxLabel": "方案架构交互沙盒 / 试运行验收演示（Architecture & Pilot Sandbox）"
    },
    "highlights": [
      "诚实状态呈现：车辆偏线、GPS漂移或超时未上报时，前端强制切换“位置待核实”并展示最后可信时间与固定时刻表",
      "分线路分时段误差验收：拒绝用单一平均准确率掩盖高峰期偏差，试运行按线路与时段配对预测值与实到记录",
      "四类角色精细授权：师生及访客、摆渡车司机、运营调度员与园区管理人员各司其职，严守公益出行一期边界",
      "国际化细节打磨：针对园区60余国留学生群体提供中、英、俄、法、泰五语种站名与安全乘车提示"
    ]
  },
  {
    "slug": "air-dome-booking",
    "indexCode": "03",
    "title": "黎安气膜体育馆排期预约与现场核验平台",
    "subtitle": "18片标准场地统一冲突校验 · 并发幂等锁、候补顺延与离线补传",
    "category": "venue_governance",
    "categoryLabel": "场馆预约核销",
    "status": "8周不停服改造方案与T01–T09完整验收标准",
    "summary": "覆盖气膜馆7片羽毛球场、10个乒乓球台与1个匹克球场共18个场地，将开放日历、课程活动占用、个人预约、入口扫码签到与超时释放纳入同一时间基准校验，破解71.43%受访师生近30天曾因场地不可用而白跑一趟的痛点。",
    "evidenceScope": "依据《气膜馆预约与状态展示平台建设方案》（2026年11月），提前3日放号、60分钟时段、10分钟宽限等为试点建议初值，上线前由馆方确认公示。",
    "trainingLinkage": "工坊测试与数据组负责T01–T09全量验收用例执行、100并发查询响应压测（95%请求≤2秒）及不少于100次三类球场现场抽查对账。",
    "metrics": [
      {
        "label": "统管运动场地",
        "value": "18",
        "unit": "个场地",
        "note": "羽毛球 YMQ-01~07、乒乓球 PPQ-01~10、匹克球 PKQ-01"
      },
      {
        "label": "曾遇白跑痛点样本",
        "value": "71.43%",
        "unit": "160/224人",
        "note": "气膜馆问卷单选题（n=224），近30天白跑多次96人、白跑1次64人"
      },
      {
        "label": "高并发锁校验用例",
        "value": "20:1",
        "unit": "并发防超卖",
        "note": "T03标准：20请求同时争抢同一时隙仅产1笔有效单，重复点击幂等返回原凭证"
      },
      {
        "label": "现场状态抽查目标",
        "value": "≥95%",
        "unit": "一致率",
        "note": "T07标准：覆盖三类球场至少100次现场核对，区分预约成功与实际到场"
      }
    ],
    "architecture": {
      "pattern": "统一时隙状态机 + 幂等防重锁 + 弱网手持终端离线缓存对账",
      "layers": [
        {
          "name": "师生预约与候补端",
          "detail": "按球类、日期与60分钟标准时隙查看余量及课程占用原因，支持一键候补与变更通知"
        },
        {
          "name": "统一排期冲突引擎",
          "detail": "教学课表、赛事活动、维护闭馆与个人预约共享场地编码与时钟，重叠拦截、首尾相接放行"
        },
        {
          "name": "入口扫码与离线终端",
          "detail": "在线实时核销预约凭证；断网时手持终端本地缓存签到，恢复联网后自动补传去重并对账"
        },
        {
          "name": "审计留痕与释放调度",
          "detail": "开场后10分钟未签到自动释放并按序触发5分钟候补确认；离线窗口期内不凭后台未收单误判爽约"
        }
      ]
    },
    "demoState": {
      "mode": "slot_lock_and_offline_checkin",
      "totalVenues": 18,
      "venueGroups": [
        {
          "type": "羽毛球场",
          "codeRange": "YMQ-01 ~ YMQ-07",
          "count": 7,
          "availableNow": 2,
          "occupiedCourse": 2,
          "bookedUser": 3
        },
        {
          "type": "乒乓球台",
          "codeRange": "PPQ-01 ~ PPQ-10",
          "count": 10,
          "availableNow": 4,
          "occupiedCourse": 2,
          "bookedUser": 4
        },
        {
          "type": "匹克球场",
          "codeRange": "PKQ-01",
          "count": 1,
          "availableNow": 0,
          "occupiedCourse": 0,
          "bookedUser": 1
        }
      ],
      "pilotRules": {
        "advanceDays": 3,
        "slotMinutes": 60,
        "dailyPendingLimit": 1,
        "graceMinutes": 10,
        "waitlistConfirmMinutes": 5
      },
      "sampleSlots": [
        {
          "court": "YMQ-03",
          "slot": "19:00–20:00",
          "state": "BOOKED_CHECKED_IN",
          "label": "已核验到场",
          "note": "入口终端 18:56 扫码核验通过"
        },
        {
          "court": "YMQ-05",
          "slot": "19:00–20:00",
          "state": "WAITLIST_HOLD",
          "label": "宽限释放·候补确认中",
          "note": "原预约逾10分钟未签到已释放，候补第1顺位5分钟确认倒计时"
        },
        {
          "court": "PPQ-08",
          "slot": "19:00–20:00",
          "state": "COURSE_OCCUPIED",
          "label": "公共体育课占用",
          "note": "18:30–20:00 跨校选修课排期锁定"
        },
        {
          "court": "PKQ-01",
          "slot": "20:00–21:00",
          "state": "OFFLINE_PENDING_SYNC",
          "label": "待核实（离线缓存待补传）",
          "note": "手持终端已登记现场签到，联网恢复后自动去重对账"
        }
      ],
      "sandboxLabel": "方案架构交互沙盒 / 试运行验收演示（Architecture & Pilot Sandbox）"
    },
    "highlights": [
      "消除白跑信息差：明确区分教学占用、赛事活动、设备维护与可预约余量，改期保留原记录并自动通知受影响用户",
      "幂等防重与并发唯一锁：按用户+场地+时段识别弱网重试并返回原预约号，20并发争抢同一时隙严格保证唯一有效凭证",
      "自动释放与有序候补：建议开场10分钟宽限届满自动释放时隙，候补队列按加入顺序享有5分钟确认窗口且不顺延结束时刻",
      "弱网离线容灾闭环：网络异常时状态标为“待核实”，手持终端缓存现场签到并在恢复后补传核对，防止误释放与误判违约"
    ]
  }
]);

export const WORKSHOP_DATA = deepFreeze({
  "name": "鸿蒙双创工坊产教融合实训体系",
  "partner": "海南黎安数字科技发展有限公司 · 鸿蒙双创工坊",
  "scale": "20–30人学生实训梯队（首批测算24个实训岗位，另设8人核心项目组）",
  "summary": "依托海南黎安数字科技发展有限公司旗下鸿蒙双创工坊人才池，面向试验区多所 985、211 高校跨专业学生建立标准化工程实训体系。专业导师全程把控架构评审、代码合并与生产运维，学生在真实园区项目工单中完成从试岗训练到独立交付的闭环成长。",
  "governanceNote": "首批24个实训岗位为项目任务量测算编制，按月依据工单量、内容更新量与版本测试量动态复核；考核严格以真实交付物为准，不以打卡或在线时长计分。",
  "tracks": [
    {
      "id": "qa-verification",
      "code": "TRACK 01",
      "name": "软件测试与质量验收组",
      "headcount": 8,
      "allocation": "首批测算 8 人",
      "disciplines": "计算机、软件工程、信息安全",
      "focus": "编写功能、并发与越权测试用例（如气膜馆 T01–T09），在测试环境执行回归验证并输出缺陷复现报告",
      "sampleTask": "针对场馆同一时隙20并发争抢与弱网重复提交设计可复核测试用例表"
    },
    {
      "id": "product-editorial",
      "code": "TRACK 02",
      "name": "产品内容与双语运营组",
      "headcount": 8,
      "allocation": "首批测算 8 人",
      "disciplines": "新闻传播、视觉设计、外语与人文社科",
      "focus": "编校园区办事指南、维护多语种站点与服务词条、跟进诉求工单流转督办与瑞士网格视觉规范落地",
      "sampleTask": "基于部门原始通知改写结构清晰的师生办事指引并标注更新日期与核稿来源"
    },
    {
      "id": "data-operations",
      "code": "TRACK 03",
      "name": "数据核验与运行分析组",
      "headcount": 4,
      "allocation": "首批测算 4 人（协同核心数据分析师 1 人）",
      "disciplines": "统计学、管理科学、数据科学",
      "focus": "清洗核验园区调研样本（如 397 份与 224 份问卷独立分母核对）、校验预约/签到/到站误差统计口径、编制脱敏运行周报月报",
      "sampleTask": "核查脱敏问卷与运营统计表的有效分母、互斥选项占比及异常缺失值"
    },
    {
      "id": "harmony-fullstack",
      "code": "TRACK 04",
      "name": "鸿蒙生态与全栈跟岗组",
      "headcount": 4,
      "allocation": "首批测算 4 人（协同核心前后端研发）",
      "disciplines": "计算机、电子信息、鸿蒙原生与前端开发",
      "focus": "在测试环境参与小程序前端交互、核验终端适配、接口降级联调与标准故障复现记录（经导师代码审核后合入）",
      "sampleTask": "按运维手册在测试环境复现接口断联降级状态并提交结构化排查记录"
    }
  ],
  "workflowStages": [
    {
      "step": "01",
      "title": "岗位发布与任务定界",
      "duration": "启动第 1 周",
      "detail": "明确每周投入时长、指导导师、权限边界与交付标准，面向跨校相关专业公开招募。"
    },
    {
      "step": "02",
      "title": "半天实作样件筛选",
      "duration": "准入考核",
      "detail": "候选人完成用例设计、指南改写、脱敏表核对或故障复现样件，按准确性与协作度准入。"
    },
    {
      "step": "03",
      "title": "测试环境与最小权限上岗",
      "duration": "前 2 周训练",
      "detail": "完成业务规范、数据保密与工单流程实操考核后，由授权方开通正式运营最小必要权限。"
    },
    {
      "step": "04",
      "title": "双周交付评审与30天复核",
      "duration": "在岗周期",
      "detail": "按周提交工单记录、双周导师评审交付物；连续两次未达标启动限期改进与专人帮带。"
    },
    {
      "step": "05",
      "title": "主备AB角轮换与离岗归档",
      "duration": "按学期/季度",
      "detail": "关键岗位设主备双人，轮换或退出时逐笔移交未结事项、回收账号权限并同步工坊学分记录。"
    }
  ],
  "outcomes": [
    "交付物导向考核：以可验证的测试报告、修订文档、核对数据表与代码评审记录取代形式化考勤",
    "导师质量门禁：技术架构经工坊专业导师评审立项，代码经审核后合并，生产故障由专业团队兜底",
    "园区人才沉淀：一个学期内实现从跟岗演练到独立承接模块任务，成果纳入工坊实训学分与实习履历",
    "零断档交接机制：标准SOP手册配合主备轮值与候补递补，确保高校学期更替不影响园区日常服务"
  ],
  "coreTeamRoles": [
    {
      "role": "CEO/项目负责人",
      "headcount": 1
    },
    {
      "role": "CGO/商务与校企合作",
      "headcount": 1
    },
    {
      "role": "COO/运营负责人",
      "headcount": 1
    },
    {
      "role": "CTO/技术负责人",
      "headcount": 1
    },
    {
      "role": "前端工程师",
      "headcount": 2
    },
    {
      "role": "后端工程师",
      "headcount": 1
    },
    {
      "role": "数据分析师",
      "headcount": 1
    }
  ]
});

export const SURVEY_INSIGHTS_DATA = deepFreeze({
  "sampleSize": 397,
  "sourceTitle": "黎安国际教育创新试验区智慧出行需求问卷（n=397）与气膜馆场馆预约问卷（n=224）实证档案",
  "methodologyNote": "出行调查于2026年11月面向园区师生、摆渡车司机与调度人员开展，有效样本 397 份；多选题各项均以该题有效样本 397 为分母计算占比。气膜馆专项问卷有效样本 224 份，单独标明分母。问卷数据仅反映受访样本需求结构，不直接外推园区总体客流。",
  "keyFindings": [
    {
      "id": "eta-top-demand",
      "domain": "园区摆渡车问卷 (n=397)",
      "label": "最优先改进：预计到站时间",
      "count": 163,
      "denominator": 397,
      "percentage": 41.06,
      "summary": "在优先改进项多选题中，163人选择预计到站时间，该项获选人数最多。",
      "systemAction": "将站点级ETA预估纳入一期核心交付，并按线路与时段分组开展实到误差核验。",
      "questionType": "多选"
    },
    {
      "id": "arrival-uncertainty",
      "domain": "园区摆渡车问卷 (n=397)",
      "label": "近两周主要困难：不知车何时到",
      "count": 160,
      "denominator": 397,
      "percentage": 40.3,
      "summary": "160人反映出发前与候车时无法判断车辆到达时刻，导致跨校赶课心理成本高。",
      "systemAction": "车载设备正常时按5秒目标刷新位置，断联时诚实标注“位置待核实”并回退时刻表。",
      "questionType": "分项统计"
    },
    {
      "id": "low-weekly-usage",
      "domain": "园区摆渡车问卷 (n=397)",
      "label": "近7天乘车0至2次的低频占比",
      "count": 243,
      "denominator": 397,
      "percentage": 61.21,
      "summary": "130人近7天未乘车，113人乘车1至2次，两项合计243人。",
      "systemAction": "用行前可查的确定性班次与位置替代路边盲等，提升既有公益运力使用效率。",
      "questionType": "单选"
    },
    {
      "id": "capacity-and-shelter",
      "domain": "园区摆渡车问卷 (n=397)",
      "label": "期盼增加班次或改善候车设施",
      "count": 137,
      "denominator": 397,
      "percentage": 34.51,
      "summary": "31.23%受访者提及日晒雨淋候车不便，20.65%曾遇需乘车时无班次。",
      "systemAction": "软件端量化沉淀分时段查询与反馈台账，交由园区与运营单位作为运力及遮阳设施投入依据。",
      "questionType": "多选"
    },
    {
      "id": "live-vehicle-map",
      "domain": "园区摆渡车问卷 (n=397)",
      "label": "希望直接查看车辆实时位置",
      "count": 128,
      "denominator": 397,
      "percentage": 32.24,
      "summary": "另有113人（28.46%）需要准确线路站点时刻，85人（21.41%）关注停运或绕行即时通知。",
      "systemAction": "建设在岗车辆方向地图、最多5条常用路线收藏及调度变更订阅提醒。",
      "questionType": "多选"
    },
    {
      "id": "route-timetable",
      "domain": "园区摆渡车问卷 (n=397)",
      "label": "希望查询准确的线路、站点与运营时刻",
      "count": 113,
      "denominator": 397,
      "percentage": 28.46,
      "summary": "397名受访者中有113人选择此项。",
      "systemAction": "在站点页提供线路、站点与运营时刻。",
      "questionType": "多选"
    },
    {
      "id": "venue-visibility-importance",
      "domain": "气膜体育馆问卷 (n=224)",
      "label": "认为行前查看场地空闲信息重要",
      "count": 220,
      "denominator": 224,
      "percentage": 98.21,
      "summary": "其中165人（73.66%）选择“非常重要”，192人（85.71%）希望直接查询可预约时段及余量。",
      "systemAction": "统一公示18片球场开放日历、实时余量以及公共体育课或活动占用的具体起止时间。",
      "questionType": "重要程度分级"
    },
    {
      "id": "venue-wasted-trips",
      "domain": "气膜体育馆问卷 (n=224)",
      "label": "近30天曾因场地不可用白跑一趟",
      "count": 160,
      "denominator": 224,
      "percentage": 71.43,
      "summary": "互斥单选题中“遇到过多次”96人（42.86%）与“遇到过1次”64人（28.57%）合并占比71.43%。",
      "systemAction": "打通线上时隙并发锁、开场10分钟未签到自动释放与5分钟候补顺延闭环。",
      "questionType": "单选"
    },
    {
      "id": "venue-slot-duration",
      "domain": "气膜体育馆问卷 (n=224)",
      "label": "偏好单次基本预约时长为 60 分钟",
      "count": 120,
      "denominator": 224,
      "percentage": 53.57,
      "summary": "同时有120人（53.57%）希望页面注明课程或活动占用的具体原因与结束时间。",
      "systemAction": "试点配置默认采用60分钟基础时隙，首尾相接放行、重叠排期自动拦截。",
      "questionType": "单选偏好"
    },
    {
      "id": "venue-advance-days",
      "domain": "气膜体育馆问卷 (n=224)",
      "label": "偏好提前 3 天固定时刻开放预约",
      "count": 104,
      "denominator": 224,
      "percentage": 46.43,
      "summary": "224份场馆有效答卷中占比最高的放号周期选项。",
      "systemAction": "作为试点建议参数提交馆方确认公示，每人每日跨项目限1个待使用时段。",
      "questionType": "单选偏好"
    }
  ],
  "supplementaryVenueSurvey": {
    "sampleSize": 224,
    "sourceTitle": "气膜馆场馆预约问卷",
    "findingIds": [
      "venue-visibility-importance",
      "venue-wasted-trips",
      "venue-slot-duration",
      "venue-advance-days"
    ]
  }
});
