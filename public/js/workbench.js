// ==========================================================================
// ORDIOR · Interactive Digital Product Matrix Workbench (Section 02)
// Safe DOM construction, keyboard focus preservation & polite status live log
// ==========================================================================

import { buildTypesetFragment, setTypesetText } from "./typeset.js";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function kvRow(key, val, isTabular = false) {
  const row = el("div", "wb-kv-row");
  row.append(
    el("span", "wb-kv-key", key),
    el("span", isTabular ? "wb-kv-val tabular" : "wb-kv-val", val)
  );
  return row;
}

function createStatusLogBox(code, message) {
  const logBox = el("div", "wb-log-box tabular");
  logBox.setAttribute("role", "status");
  logBox.setAttribute("aria-live", "polite");
  const logLine = el("div", "wb-log-line");
  logLine.append(el("span", "wb-log-time", code), el("span", "", message));
  logBox.append(logLine);
  return logBox;
}

const NIHAO_CASES = Object.freeze({
  "uni-content": {
    label: "跨校课程变更核稿",
    badgeText: "状态：待高校确认",
    badgeClass: "swiss-badge is-warn",
    category: "跨校发布内容核稿（非软件故障）",
    owner: "对应入驻高校信息员 · 平台运营跟进",
    sla: "变更后 2 个工作日内反馈核对结果",
    userView: "保留原来源与更新时间，显著标注「待高校确认」",
    logCode: "[CASE-05A]",
    logMsg: "某校共享课程教室变更满 2 个工作日未收回执 · 前端展示上次核实时间与「待高校确认」，不擅自发布未核实信息。"
  },
  "l2-api": {
    label: "局部接口超时 (二级)",
    badgeText: "级别：L2 二级故障",
    badgeClass: "swiss-badge is-warn",
    category: "单项外部接口异常 · 局部功能受阻",
    owner: "接口提供方核查 + 工坊工程师协助降级",
    sla: "2 小时内响应 · 24 小时内修复或明确计划",
    userView: "展示最后同步时刻并切换静态办事/时刻表替代通道",
    logCode: "[CASE-05B]",
    logMsg: "公共服务子接口响应超时 · 18 分钟内完成二级响应登记，启用缓存指南页替代服务并通知接口责任方联调。"
  },
  "l1-outage": {
    label: "核心入口中断 (一级)",
    badgeText: "级别：L1 一级故障",
    badgeClass: "swiss-badge is-alert",
    category: "核心访问或主流程全面中断",
    owner: "鸿蒙双创工坊技术负责人牵头处置",
    sla: "30 分钟内响应 · 4 小时内恢复或启用替代方案",
    userView: "置顶应急通知与人工值守渠道，分栏记录替代生效与彻底修复时刻",
    logCode: "[CASE-05C]",
    logMsg: "模拟核心鉴权网关异常 · 工坊导师团队 12 分钟介入回滚稳定镜像，同步分栏登记临时替代与恢复验证记录。"
  }
});

const HANDOVER_PHASES = Object.freeze([
  {
    code: "D01–D15",
    name: "资产与权限盘点",
    detail: "核验小程序主体账号、代码库、云资源、域名证书、备份与未结工单；关键账号双人保管，台账不记明文口令。"
  },
  {
    code: "D16–D30",
    name: "主流程走查与基线",
    detail: "逐项走查登录、公告、办事指南、诉求转办与预约入口，演练告警与备份恢复，形成首月运行基线与升级通讯录。"
  },
  {
    code: "D31–D60",
    name: "高频指南与双语修订",
    detail: "依据工单修订失效指南与电话，上线统一搜索及经管理局/高校审校的中英高频服务页，逐条标明维护责任方。"
  },
  {
    code: "D61–D90",
    name: "定向试用与双周排期",
    detail: "围绕办事、摆渡车与场馆预约开展小范围试用，按周复盘访问、办结与故障记录，输出后续两个迭代版本优先级。"
  }
]);

const SHUTTLE_ROUTES = Object.freeze({
  R1: {
    id: "R1",
    name: "R1 环园教学生活主线",
    hours: "07:10–22:30",
    vehicle: "LA-01",
    timetable: "固定时刻表：每 15 分钟一班（最近班次 17:15 / 17:30）",
    stops: [
      { code: "S01", name: "生活一区站", etaOnline: "已发车" },
      { code: "S02", name: "公共教学楼群", etaOnline: "当前站 · 3s前上报" },
      { code: "S03", name: "图书馆报告厅", etaOnline: "预计 3 分钟" },
      { code: "S04", name: "气膜体育馆站", etaOnline: "预计 7 分钟" }
    ]
  },
  R2: {
    id: "R2",
    name: "R2 跨校实验接驳专线",
    hours: "07:30–21:40",
    vehicle: "LA-05",
    timetable: "固定时刻表：高峰 12 分钟 / 平峰 20 分钟（最近班次 17:20）",
    stops: [
      { code: "S01", name: "生活三区站", etaOnline: "已过站" },
      { code: "S02", name: "公共实验楼", etaOnline: "当前站 · 4s前上报" },
      { code: "S03", name: "食堂商业街", etaOnline: "预计 4 分钟" },
      { code: "S04", name: "海洋科技楼", etaOnline: "预计 8 分钟" }
    ]
  }
});

const LANG_PREVIEWS = Object.freeze({
  "zh-CN": "中文：公共教学楼群 · 图书馆报告厅（公益免费乘车）",
  en: "EN: Public Teaching Bldg · Library Lecture Hall (Free Campus Shuttle)",
  ru: "RU: Учебный корпус · Библиотека (Маршрут R1 · Бесплатно)",
  fr: "FR: Bâtiment d'enseignement · Bibliothèque (Navette gratuite)",
  th: "TH: อาคารเรียนรวม · หอสมุดกลาง (รถรับส่งฟรีภายในเขตการศึกษา)"
});

export function initWorkbench(initialProjects) {
  let projects = Array.isArray(initialProjects) ? [...initialProjects] : [];
  let activeSlug = "nihao-lian";

  const state = {
    nihaoCase: "uni-content",
    nihaoPhaseIdx: 0,
    shuttleRoute: "R1",
    shuttleTelemetry: "ONLINE",
    shuttleLang: "zh-CN",
    shuttleSampleCount: 3,
    domeSelectedCourt: "YMQ-03",
    domeScenario: "T03_LOCK"
  };

  const tabs = Array.from(document.querySelectorAll("[data-project-slug]"));
  const panel = document.getElementById("workbench-panel");
  const specIndex = document.getElementById("spec-index-badge");
  const specStatus = document.getElementById("spec-status-badge");
  const specTitle = document.getElementById("spec-title");
  const specSummary = document.getElementById("spec-summary");
  const specMetrics = document.getElementById("spec-metrics");
  const specHighlights = document.getElementById("spec-highlights");
  const specLinkage = document.getElementById("spec-linkage");
  const wbWindowTitle = document.getElementById("wb-window-title");
  const wbBody = document.getElementById("wb-body");

  function findProject(slug) {
    return projects.find((p) => p.slug === slug) || projects[0] || null;
  }

  function renderSpecSheet(project) {
    if (!project) return;
    specIndex.textContent = `${project.indexCode || "01"} · ${project.slug.toUpperCase()}`;
    specStatus.textContent = project.status || "方案设计与试运行验收口径";
    setTypesetText(specTitle, project.title);
    setTypesetText(specSummary, project.summary);

    specMetrics.replaceChildren();
    for (const m of (project.metrics || []).slice(0, 4)) {
      const cell = el("div", "spec-metric-cell");
      const valRow = el("div", "spec-metric-val tabular", String(m.value));
      if (m.unit) {
        valRow.append(el("span", "spec-metric-unit", m.unit));
      }
      cell.append(valRow, el("div", "spec-metric-label", m.label));
      specMetrics.append(cell);
    }

    specHighlights.replaceChildren();
    for (const item of (project.highlights || []).slice(0, 4)) {
      const li = document.createElement("li");
      li.append(buildTypesetFragment(item));
      specHighlights.append(li);
    }

    specLinkage.replaceChildren(
      el("strong", "", "鸿蒙双创工坊实训协同"),
      buildTypesetFragment(project.trainingLinkage || "")
    );
  }

  function buildNihaoNodes() {
    wbWindowTitle.textContent = "SANDBOX // NIHAO-LIAN OPS & HANDOVER CONSOLE";
    const currentCase = NIHAO_CASES[state.nihaoCase];
    const currentPhase = HANDOVER_PHASES[state.nihaoPhaseIdx];

    const toolbar = el("div", "wb-toolbar");
    const group = el("div", "wb-btn-group");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "选择工单分派与核稿演练场景");

    for (const [key, cfg] of Object.entries(NIHAO_CASES)) {
      const btn = el("button", "wb-chip", cfg.label);
      btn.type = "button";
      btn.dataset.wbFocus = `case:${key}`;
      btn.setAttribute("aria-pressed", String(state.nihaoCase === key));
      btn.addEventListener("click", () => {
        state.nihaoCase = key;
        renderSandbox();
      });
      group.append(btn);
    }
    toolbar.append(group, el("span", currentCase.badgeClass, currentCase.badgeText));

    const grid = el("div", "wb-panel-grid");

    const triageCard = el("div", "wb-card");
    const triageHead = el("div", "wb-card-head");
    triageHead.append(
      el("span", "wb-card-title", "责任分派与时限判定"),
      el("span", "tabular idx-code", "SCHEME-05")
    );
    const kv = el("div", "wb-kv-list");
    kv.append(
      kvRow("问题归类", currentCase.category),
      kvRow("第一责任方", currentCase.owner),
      kvRow("方案建议时限", currentCase.sla, true),
      kvRow("用户端呈现", currentCase.userView)
    );
    triageCard.append(triageHead, kv);

    const phaseCard = el("div", "wb-card");
    const phaseHead = el("div", "wb-card-head");
    phaseHead.append(
      el("span", "wb-card-title", "首 90 天平稳接管里程碑"),
      el("span", "tabular idx-code", currentPhase.code)
    );
    const phaseBtns = el("div", "wb-btn-group");
    HANDOVER_PHASES.forEach((ph, idx) => {
      const b = el("button", "wb-chip tabular", ph.code);
      b.type = "button";
      b.dataset.wbFocus = `phase:${idx}`;
      b.setAttribute("aria-pressed", String(state.nihaoPhaseIdx === idx));
      b.addEventListener("click", () => {
        state.nihaoPhaseIdx = idx;
        renderSandbox();
      });
      phaseBtns.append(b);
    });
    const phaseTitle = el("div", "wb-card-title", currentPhase.name);
    const phaseDesc = el("p", "survey-bar-note", currentPhase.detail);
    phaseCard.append(phaseHead, phaseBtns, phaseTitle, phaseDesc);

    grid.append(triageCard, phaseCard);

    return [toolbar, grid, createStatusLogBox(currentCase.logCode, currentCase.logMsg)];
  }

  function buildShuttleNodes() {
    wbWindowTitle.textContent = "SANDBOX // SMART-SHUTTLE TELEMETRY & TIMETABLE FALLBACK";
    const route = SHUTTLE_ROUTES[state.shuttleRoute];
    const isOnline = state.shuttleTelemetry === "ONLINE";

    const toolbar = el("div", "wb-toolbar");
    const routeGroup = el("div", "wb-btn-group");
    for (const rKey of Object.keys(SHUTTLE_ROUTES)) {
      const btn = el("button", "wb-chip", SHUTTLE_ROUTES[rKey].name);
      btn.type = "button";
      btn.dataset.wbFocus = `route:${rKey}`;
      btn.setAttribute("aria-pressed", String(state.shuttleRoute === rKey));
      btn.addEventListener("click", () => {
        state.shuttleRoute = rKey;
        renderSandbox();
      });
      routeGroup.append(btn);
    }

    const modeBtn = el(
      "button",
      "wb-action-btn",
      isOnline ? "模拟 GPS 断更 / 偏线异常" : "恢复车载 GPS 正常上报"
    );
    modeBtn.type = "button";
    modeBtn.dataset.wbFocus = "shuttle:toggle";
    modeBtn.addEventListener("click", () => {
      state.shuttleTelemetry = isOnline ? "VERIFY_REQUIRED" : "ONLINE";
      if (!isOnline) state.shuttleSampleCount += 1;
      renderSandbox();
    });
    toolbar.append(routeGroup, modeBtn);

    const trackCard = el("div", "wb-card");
    const trackHead = el("div", "wb-card-head");
    trackHead.append(
      el("span", "wb-card-title", `${route.name} · 车辆 ${route.vehicle}（运营时段 ${route.hours}）`),
      el(
        "span",
        isOnline ? "swiss-badge is-ok" : "swiss-badge is-warn",
        isOnline ? "GPS 在线 · ≤5s 刷新目标" : "位置待核实 · 已切换时刻表兜底"
      )
    );

    const track = el("div", "shuttle-track");
    route.stops.forEach((st, idx) => {
      const stopNode = el("div", "shuttle-stop");
      if (idx === 1 && isOnline) stopNode.dataset.active = "true";
      stopNode.append(
        el("span", "shuttle-stop-idx", st.code),
        el("span", "shuttle-stop-name", st.name),
        el(
          "span",
          "shuttle-stop-eta",
          isOnline ? st.etaOnline : idx >= 2 ? "暂停预估 · 查时刻表" : "最后可信 17:05:12"
        )
      );
      track.append(stopNode);
    });

    const langBar = el("div", "wb-btn-group");
    for (const code of Object.keys(LANG_PREVIEWS)) {
      const lb = el("button", "wb-chip tabular", code.toUpperCase());
      lb.type = "button";
      lb.dataset.wbFocus = `lang:${code}`;
      lb.setAttribute("aria-pressed", String(state.shuttleLang === code));
      lb.addEventListener("click", () => {
        state.shuttleLang = code;
        renderSandbox();
      });
      langBar.append(lb);
    }
    const langPreview = el("p", "survey-bar-note", LANG_PREVIEWS[state.shuttleLang]);
    trackCard.append(trackHead, track, langBar, langPreview);

    const grid = el("div", "wb-panel-grid");
    const statusCard = el("div", "wb-card");
    statusCard.append(
      el("div", "wb-card-title", "可信状态与兜底判据（方案 01 第 9 页）"),
      kvRow("当前定位状态", isOnline ? "车载终端正常上报" : "位置待核实（信号中断/偏线）"),
      kvRow("最后可信时间", isOnline ? "4 秒前（实时同步）" : "17:05:12（冻结陈旧坐标）", true),
      kvRow("师生端展示策略", isOnline ? "显示在岗方向与站点级 ETA" : route.timetable)
    );

    const pilotCard = el("div", "wb-card");
    pilotCard.append(
      el("div", "wb-card-title", "线路试运行分组误差核验（表 7 口径）"),
      kvRow("配对观测样本", `n = ${state.shuttleSampleCount} 次同站预测/实到配对`, true),
      kvRow("绝对误差中位数", "2 分钟（演练样本：+1m / -2m / +5m）", true),
      kvRow("异常处置闭环", isOnline ? "设备正常 · 连续记录刷新间隔" : "调度员已留单 · 待恢复后补录核对")
    );
    grid.append(statusCard, pilotCard);

    const logBox = createStatusLogBox(
      isOnline ? "[GPS-OK]" : "[FALLBACK]",
      isOnline
        ? `${route.vehicle} 正常上报坐标 · 刷新间隔 ≤5 秒，按线路与时段分组记录预测与实际到站时刻。`
        : `${route.vehicle} 超时未上报 · 严禁将过期坐标伪装为实时位置，前端切换「位置待核实」并展示固定时刻表。`
    );

    return [toolbar, trackCard, grid, logBox];
  }

  function buildAirDomeNodes() {
    wbWindowTitle.textContent = "SANDBOX // AIR-DOME 18-COURT LOCK & OFFLINE CHECK-IN";

    const toolbar = el("div", "wb-toolbar");
    const actions = el("div", "wb-btn-group");

    const scenarios = [
      { id: "T03_LOCK", label: "演练 T03 · 20并发抢订锁" },
      { id: "T04_WAITLIST", label: "演练 T04/T05 · 超时释放递补" },
      { id: "T09_OFFLINE", label: "演练 T09 · 弱网离线扫码" },
      { id: "T09_SYNCED", label: "恢复联网补传对账" }
    ];

    for (const sc of scenarios) {
      const btn = el("button", "wb-chip", sc.label);
      btn.type = "button";
      btn.dataset.wbFocus = `dome-sc:${sc.id}`;
      btn.setAttribute("aria-pressed", String(state.domeScenario === sc.id));
      btn.addEventListener("click", () => {
        state.domeScenario = sc.id;
        renderSandbox();
      });
      actions.append(btn);
    }
    toolbar.append(actions);

    const slotsGrid = el("div", "court-slots-grid");
    const courtDescriptors = [
      {
        code: "YMQ-03",
        title: "羽毛球 YMQ-03",
        slot: "19:00–20:00 (60m)",
        stateText:
          state.domeScenario === "T03_LOCK"
            ? "唯一凭证已锁 · 19请求拦截"
            : state.domeScenario === "T09_OFFLINE"
              ? "后台标：待核实（离线缓存中）"
              : "已核验到场 · 凭证有效"
      },
      {
        code: "YMQ-05",
        title: "羽毛球 YMQ-05",
        slot: "19:00–20:00 (60m)",
        stateText:
          state.domeScenario === "T04_WAITLIST"
            ? "逾10m释放 · 候补#1确认中(5m)"
            : "个人预约待签到（10m宽限）"
      },
      {
        code: "PKQ-01",
        title: "匹克球 PKQ-01",
        slot: "20:00–21:00 (60m)",
        stateText:
          state.domeScenario === "T09_SYNCED"
            ? "离线记录已补传去重 · 对账一致"
            : "公共课程后首尾衔接开放"
      }
    ];

    for (const c of courtDescriptors) {
      const cardBtn = el("button", "court-slot-btn");
      cardBtn.type = "button";
      cardBtn.dataset.wbFocus = `court:${c.code}`;
      cardBtn.setAttribute("aria-pressed", String(state.domeSelectedCourt === c.code));
      cardBtn.addEventListener("click", () => {
        state.domeSelectedCourt = c.code;
        renderSandbox();
      });
      cardBtn.append(
        el("span", "court-slot-name", `${c.title} · ${c.slot}`),
        el("span", "court-slot-meta", c.stateText)
      );
      slotsGrid.append(cardBtn);
    }

    const scenarioDetails = {
      T03_LOCK: {
        badge: "T03 · 原子并发锁通过",
        badgeCls: "swiss-badge is-ok",
        rule: "20 个并发请求同时提交 YMQ-03 19:00–20:00",
        result: "仅生成 1 笔有效订单（VCH-YMQ03-1900）",
        idempotent: "同一用户弱网重复点击提交 · 幂等返回原预约号，零重复扣额",
        log: "20 并发争抢同一场地时段 · 1 笔锁定成功，其余 19 笔有序提示余量不足或进入候补队列。"
      },
      T04_WAITLIST: {
        badge: "T04/T05 · 宽限释放与候补顺延",
        badgeCls: "swiss-badge is-warn",
        rule: "开场后 10 分钟未扫码签到（正常联网状态）",
        result: "宽限届满 1 分钟内自动释放，按序通知候补第 1 顺位",
        idempotent: "候补享有 5 分钟确认窗口，逾期转下一位，原 20:00 结束时刻保持不变",
        log: "YMQ-05 原预约 19:10 未签到已释放 · 候补 #1 收到通知（5 分钟内确认有效，不顺延结束时间）。"
      },
      T09_OFFLINE: {
        badge: "T09 · 弱网离线核销缓存中",
        badgeCls: "swiss-badge is-warn",
        rule: "场馆局部断网，入口改用手持终端扫码签到",
        result: "终端本地加密缓存到场时刻，后台将该时段标为「待核实」",
        idempotent: "离线窗口期内禁止凭后台暂未收到回执而误判用户爽约或重复放号",
        log: "场馆网络中断 · 手持终端已离线登记 YMQ-03 扫码签到，后台状态切换「待核实」保护在场权益。"
      },
      T09_SYNCED: {
        badge: "T09 · 补传去重对账完成",
        badgeCls: "swiss-badge is-ok",
        rule: "场馆网络恢复，手持终端批量上传离线签到流水",
        result: "按凭证号自动去重合并，补写实际签到时间并解除「待核实」",
        idempotent: "分开统计预约单量、扫码签到数与现场抽查实到数（T07 目标一致率 ≥95%）",
        log: "网络恢复 · 离线缓存签到记录已完成补传与幂等去重，前后台排期状态核对一致。"
      }
    }[state.domeScenario];

    const detailCard = el("div", "wb-card");
    const detailHead = el("div", "wb-card-head");
    detailHead.append(
      el("span", "wb-card-title", `统管 18 场地（羽7 / 乒10 / 匹1）· 当前焦点 ${state.domeSelectedCourt}`),
      el("span", scenarioDetails.badgeCls, scenarioDetails.badge)
    );
    detailCard.append(
      detailHead,
      kvRow("触发条件", scenarioDetails.rule),
      kvRow("状态机结果", scenarioDetails.result),
      kvRow("防错与边界准则", scenarioDetails.idempotent)
    );

    return [toolbar, slotsGrid, detailCard, createStatusLogBox("[COURT-FSM]", scenarioDetails.log)];
  }

  function renderSandbox() {
    const activeFocusKey = wbBody.contains(document.activeElement)
      ? document.activeElement?.closest("[data-wb-focus]")?.dataset?.wbFocus
      : null;

    let nodes;
    if (activeSlug === "smart-shuttle") {
      nodes = buildShuttleNodes();
    } else if (activeSlug === "air-dome-booking") {
      nodes = buildAirDomeNodes();
    } else {
      nodes = buildNihaoNodes();
    }

    wbBody.replaceChildren(...nodes);

    if (activeFocusKey) {
      wbBody.querySelector(`[data-wb-focus="${activeFocusKey}"]`)?.focus({ preventScroll: true });
    }
  }

  function selectProject(slug, moveFocus = false) {
    activeSlug = slug;
    for (const tab of tabs) {
      const isSelected = tab.dataset.projectSlug === slug;
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      if (isSelected) {
        panel.setAttribute("aria-labelledby", tab.id);
        if (moveFocus) tab.focus();
      }
    }
    renderSpecSheet(findProject(slug));
    renderSandbox();
  }

  tabs.forEach((tab, idx) => {
    tab.tabIndex = idx === 0 ? 0 : -1;
    tab.addEventListener("click", () => selectProject(tab.dataset.projectSlug, false));
    tab.addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      let nextIdx = idx;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
      if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
      if (e.key === "Home") nextIdx = 0;
      if (e.key === "End") nextIdx = tabs.length - 1;
      selectProject(tabs[nextIdx].dataset.projectSlug, true);
    });
  });

  selectProject(activeSlug, false);

  return {
    updateProjects(nextProjects) {
      if (Array.isArray(nextProjects) && nextProjects.length > 0) {
        projects = [...nextProjects];
        renderSpecSheet(findProject(activeSlug));
      }
    },
    selectProject(slug) {
      if (slug && projects.some((p) => p.slug === slug)) {
        selectProject(slug, false);
      }
    }
  };
}
