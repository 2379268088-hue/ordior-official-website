// ==========================================================================
// ORDIOR · Main Application Entrypoint (Zero-Build Native ES2025 Module)
// ==========================================================================

import { fetchApi } from "./api.js";
import {
  LOOP_STAGES,
  FALLBACK_OVERVIEW,
  FALLBACK_PROJECTS,
  FALLBACK_SURVEY
} from "./fallback-data.js";
import { buildTypesetFragment, setTypesetText } from "./typeset.js";
import { initWorkbench } from "./workbench.js";
import { initInquiryForm } from "./inquiry-form.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function initMobileMenu() {
  const toggle = document.getElementById("menu-toggle");
  const drawer = document.getElementById("mobile-drawer");
  if (!toggle || !drawer) return;

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "关闭主菜单" : "打开主菜单");
    drawer.dataset.open = String(open);
  }

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    setOpen(!isOpen);
  });

  drawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });

  const desktopMq = window.matchMedia?.("(min-width: 961px)");
  desktopMq?.addEventListener?.("change", (ev) => {
    if (ev.matches) setOpen(false);
  });
}

function initActiveSectionObserver() {
  const navLinks = Array.from(document.querySelectorAll(".primary-nav .nav-link"));
  if (!navLinks.length || !("IntersectionObserver" in window)) return;

  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (!sections.length) return;

  const activeRatios = new Map();
  const clearAll = () => navLinks.forEach((l) => l.removeAttribute("aria-current"));

  const syncNav = () => {
    if (window.scrollY < sections[0].offsetTop - 160) {
      clearAll();
      return;
    }
    let bestId = null;
    let bestRatio = 0;
    for (const [id, ratio] of activeRatios.entries()) {
      if (ratio > bestRatio) {
        bestRatio = ratio;
        bestId = id;
      }
    }
    if (!bestId) {
      clearAll();
      return;
    }
    for (const link of navLinks) {
      if (link.getAttribute("href") === `#${bestId}`) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        activeRatios.set(en.target.id, en.isIntersecting ? en.intersectionRatio : 0);
      }
      syncNav();
    },
    { rootMargin: "-20% 0px -60% 0px", threshold: [0, 0.15, 0.35, 0.6] }
  );

  for (const sec of sections) observer.observe(sec);
  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY < sections[0].offsetTop - 160) clearAll();
    },
    { passive: true }
  );
}

function initLoopStageTabs() {
  const buttons = Array.from(document.querySelectorAll("[data-stage-index]"));
  const panel = document.getElementById("loop-stage-panel");
  const heading = document.getElementById("loop-stage-heading");
  const code = document.getElementById("loop-stage-code");
  const body = document.getElementById("loop-stage-body");
  if (!buttons.length || !panel || !heading || !code || !body) return;

  function selectStage(idx, moveFocus = false) {
    const stage = LOOP_STAGES[idx] || LOOP_STAGES[0];
    buttons.forEach((btn, i) => {
      const selected = i === idx;
      btn.setAttribute("aria-selected", String(selected));
      btn.tabIndex = selected ? 0 : -1;
      if (selected) {
        panel.setAttribute("aria-labelledby", btn.id);
        if (moveFocus) btn.focus();
      }
    });
    setTypesetText(heading, stage.title);
    code.textContent = stage.code;
    setTypesetText(body, stage.body);
  }

  buttons.forEach((btn, idx) => {
    btn.tabIndex = idx === 0 ? 0 : -1;
    btn.addEventListener("click", () => selectStage(idx, false));
    btn.addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      let next = idx;
      if (e.key === "ArrowRight") next = (idx + 1) % buttons.length;
      if (e.key === "ArrowLeft") next = (idx - 1 + buttons.length) % buttons.length;
      if (e.key === "Home") next = 0;
      if (e.key === "End") next = buttons.length - 1;
      selectStage(next, true);
    });
  });
}

function getSemanticBarColor(item) {
  if (item.id === "low-weekly-usage" || item.id === "venue-slot-duration") {
    return "#141312";
  }
  if (item.id === "capacity-and-shelter" || item.id === "venue-advance-days") {
    return "#4A4640";
  }
  return "#C22723";
}

function initSurveyLedger(initialSurvey) {
  let surveyData = initialSurvey || FALLBACK_SURVEY;
  let activeSet = "shuttle";

  const setBtns = Array.from(document.querySelectorAll("[data-survey-set]"));
  const titleEl = document.getElementById("survey-dataset-title");
  const badgeEl = document.getElementById("survey-sample-badge");
  const container = document.getElementById("survey-bars-container");
  const methodEl = document.getElementById("survey-methodology-note");

  function buildBarSvg(percentage, fillColor) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "survey-bar-svg");
    svg.setAttribute("viewBox", "0 0 1000 10");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");

    const bg = document.createElementNS(SVG_NS, "rect");
    bg.setAttribute("x", "0");
    bg.setAttribute("y", "0");
    bg.setAttribute("width", "1000");
    bg.setAttribute("height", "10");
    bg.setAttribute("fill", "#E6E2D9");

    const fg = document.createElementNS(SVG_NS, "rect");
    fg.setAttribute("x", "0");
    fg.setAttribute("y", "0");
    const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
    fg.setAttribute("width", String((clamped * 10).toFixed(1)));
    fg.setAttribute("height", "10");
    fg.setAttribute("fill", fillColor);

    svg.append(bg, fg);
    return svg;
  }

  function renderBars() {
    if (!container) return;
    const allFindings = Array.isArray(surveyData.keyFindings)
      ? surveyData.keyFindings
      : FALLBACK_SURVEY.keyFindings;

    const filtered = allFindings
      .filter((f) =>
        activeSet === "airdome"
          ? Number(f.denominator) === 224 || String(f.domain || "").includes("224")
          : Number(f.denominator) === 397 || !String(f.domain || "").includes("224")
      )
      .sort((a, b) => Number(b.percentage) - Number(a.percentage));

    const maxRows = activeSet === "airdome" ? 4 : 4;
    const listToShow =
      filtered.length > 0 ? filtered.slice(0, maxRows) : FALLBACK_SURVEY.keyFindings.slice(0, 4);

    if (titleEl && badgeEl) {
      if (activeSet === "airdome") {
        titleEl.textContent = "气膜体育馆预约与状态展示问卷（2026 年 11 月）";
        badgeEl.textContent = "有效样本 n = 224（独立分母）";
      } else {
        titleEl.textContent = "园区摆渡车出行实证问卷（2026 年 11 月）";
        badgeEl.textContent = `有效样本 n = ${surveyData.sampleSize || 397}`;
      }
    }

    if (methodEl && surveyData.methodologyNote) {
      setTypesetText(methodEl, surveyData.methodologyNote);
    }

    container.replaceChildren();
    listToShow.forEach((item) => {
      const row = document.createElement("div");
      row.className = "survey-bar-item";

      const top = document.createElement("div");
      top.className = "survey-bar-top";

      const qType =
        item.questionType && item.questionType !== "资料未注明"
          ? `${item.questionType} · `
          : "";
      const denomInfo =
        item.count && item.denominator ? `（${qType}${item.count} / ${item.denominator}）` : "";
      const titleSpan = document.createElement("span");
      titleSpan.className = "survey-bar-title";
      titleSpan.append(buildTypesetFragment(`${item.label}${denomInfo}`));

      const ratioSpan = document.createElement("span");
      ratioSpan.className = "survey-bar-ratio tabular";
      ratioSpan.textContent = `${Number(item.percentage).toFixed(2)}%`;

      top.append(titleSpan, ratioSpan);

      const ensurePeriod = (str) => {
        const s = String(str || "").trim();
        if (!s) return "";
        return /[。！？.!?]$/.test(s) ? s : `${s}。`;
      };
      const cleanSummary = ensurePeriod(item.summary);
      const cleanAction = ensurePeriod(item.systemAction);

      const note = document.createElement("p");
      note.className = "survey-bar-note";
      const fullNote = cleanAction
        ? `${cleanSummary} 工程动作：${cleanAction}`
        : cleanSummary;
      note.append(buildTypesetFragment(fullNote));

      row.append(top, buildBarSvg(item.percentage, getSemanticBarColor(item)), note);
      container.append(row);
    });
  }

  setBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeSet = btn.dataset.surveySet;
      for (const b of setBtns) {
        b.setAttribute("aria-pressed", String(b === btn));
      }
      renderBars();
    });
  });

  renderBars();

  return {
    updateSurvey(nextSurvey) {
      if (nextSurvey && Array.isArray(nextSurvey.keyFindings)) {
        // Deduplicated fallback guard if older snapshot lacks the 2 supplementary n=224 rows
        const extraAirdome = FALLBACK_SURVEY.keyFindings.filter(
          (fb) =>
            fb.denominator === 224 &&
            !nextSurvey.keyFindings.some((existing) => existing.id === fb.id)
        );
        surveyData = {
          ...nextSurvey,
          keyFindings: [...nextSurvey.keyFindings, ...extraAirdome]
        };
        renderBars();
      }
    }
  };
}

function syncWorkshopHeader(workshop) {
  if (!workshop) return;
  const partnerTitle = document.getElementById("workshop-partner-title");
  const summaryCopy = document.getElementById("workshop-summary-copy");
  if (partnerTitle && workshop.partner) setTypesetText(partnerTitle, workshop.partner);
  if (summaryCopy && workshop.summary) setTypesetText(summaryCopy, workshop.summary);
}

async function refreshInquirySummary() {
  const res = await fetchApi("/api/inquiries/summary");
  const totalEl = document.getElementById("inquiry-total-count");
  const slaEl = document.getElementById("inquiry-sla-hours");
  if (!res.ok || !res.data) {
    if (totalEl && totalEl.textContent === "实时同步中") {
      totalEl.textContent = "在线通道开放";
    }
    return;
  }
  if (slaEl && res.data.responseSlaHours) {
    slaEl.textContent = `${res.data.responseSlaHours} 小时内`;
  }
  if (totalEl && typeof res.data.totalReceived === "number") {
    totalEl.textContent = `${res.data.totalReceived} 笔已归档`;
  }
}

async function hydrateFromBackend(workbenchCtrl, surveyCtrl) {
  const [healthRes, overviewRes, projectsRes, workshopRes, surveyRes] = await Promise.all([
    fetchApi("/api/health"),
    fetchApi("/api/overview"),
    fetchApi("/api/projects"),
    fetchApi("/api/workshop"),
    fetchApi("/api/survey-insights")
  ]);

  const healthDot = document.getElementById("footer-health-dot");
  const healthText = document.getElementById("footer-health-text");
  if (healthDot && healthText) {
    if (healthRes.ok) {
      healthDot.removeAttribute("data-state");
      const engine = healthRes.data?.storageEngine ? ` · ${String(healthRes.data.storageEngine).toUpperCase()}` : "";
      healthText.textContent = `API HEALTHY${engine}`;
    } else {
      healthDot.dataset.state = "fallback";
      healthText.textContent = "LOCAL STATIC SNAPSHOT";
    }
  }

  if (overviewRes.ok && overviewRes.data) {
    const companyEl = document.getElementById("overview-company");
    const summaryEl = document.getElementById("overview-summary");
    if (companyEl && overviewRes.data.companyNameZh) {
      setTypesetText(companyEl, overviewRes.data.companyNameZh);
    }
    if (summaryEl && overviewRes.data.summary) {
      setTypesetText(summaryEl, overviewRes.data.summary);
    }
  } else {
    const companyEl = document.getElementById("overview-company");
    if (companyEl) setTypesetText(companyEl, FALLBACK_OVERVIEW.companyNameZh);
  }

  if (projectsRes.ok && Array.isArray(projectsRes.data)) {
    workbenchCtrl.updateProjects(projectsRes.data);
  }

  if (workshopRes.ok && workshopRes.data) {
    syncWorkshopHeader(workshopRes.data);
  }

  if (surveyRes.ok && surveyRes.data) {
    surveyCtrl.updateSurvey(surveyRes.data);
  }

  await refreshInquirySummary();
}

function bootstrap() {
  initMobileMenu();
  initActiveSectionObserver();
  initLoopStageTabs();

  const workbenchCtrl = initWorkbench(FALLBACK_PROJECTS);
  const surveyCtrl = initSurveyLedger(FALLBACK_SURVEY);
  initInquiryForm({
    onSubmitted: () => {
      refreshInquirySummary();
    }
  });

  hydrateFromBackend(workbenchCtrl, surveyCtrl);
}

bootstrap();
