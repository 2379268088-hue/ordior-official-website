// ==========================================================================
// ORDIOR · Segmented 3-Tab Swiss Cooperation & Talent Inquiry Desk (Section 05)
// Wired to POST /api/inquiries with accessible validation & receipt display
// ==========================================================================

import { postInquiry } from "./api.js";

const TAB_CONFIGS = Object.freeze({
  government_enterprise: {
    title: "政企与园区数字化合作",
    note: "面向试验区管理机构、公共场馆、摆渡运营方及入驻企业，对接小程序模块共建、预约调度系统定制与常态化技术运维。",
    orgLabel: "所属单位或部门",
    orgPlaceholder: "例如：园区管理部门 / 场馆运营方 / 入驻企业",
    scopeLabel: "意向合作系统或服务范围",
    messageLabel: "业务场景与对接诉求",
    messagePlaceholder: "请简述当前业务痛点、期望上线周期或运维交接需求（10–2000 字）",
    scopes: [
      "「你好黎安」小程序模块共建与首 90 天运维交接",
      "园区智慧摆渡车定位、五语种端与时刻表调度系统",
      "公共体育场馆排期预约与弱网离线核销平台",
      "入驻企业数字化定制开发与园区实证调研评估"
    ]
  },
  university_coop: {
    title: "高校产教融合共建",
    note: "面向试验区入驻高校学院与中外合作办学机构，对接跨专业实训课题引入、双导师联合带教、课程实践与科创竞赛孵化。",
    orgLabel: "所属高校与学院名称",
    orgPlaceholder: "例如：入驻高校名称 + 学院 / 教研室",
    scopeLabel: "意向产教共建模式",
    messageLabel: "共建课题或联合培养设想",
    messagePlaceholder: "请简述拟开展的课程实践、联合实训人数规模或科研转化合作方向（10–2000 字）",
    scopes: [
      "跨专业真实工程课题引入与双导师联合带教",
      "鸿蒙双创工坊学期实训岗位共建与学分认定对接",
      "园区公共服务调研与数据治理联合课题",
      "大学生创新创业赛事与青年科创项目联合孵化"
    ]
  },
  student_join: {
    title: "学生实训梯队申请",
    note: "面向黎安国际教育创新试验区在读本科生与研究生，开放鸿蒙双创工坊四大工程实训轨道报名与半天岗位样件实作试岗。",
    orgLabel: "所在高校、专业与年级",
    orgPlaceholder: "例：某某大学 · 软件工程 2024 级",
    scopeLabel: "意向申请实训轨道",
    messageLabel: "个人技能栈、每周可投入时长与作品经历",
    messagePlaceholder: "请简述掌握的工具栈、每周可投入时长及课程或项目经历（10–2000 字）",
    scopes: [
      "TRACK 01 · 软件测试与质量验收组（用例设计与并发核验）",
      "TRACK 02 · 产品内容与双语运营组（指南编校与瑞士视觉传达）",
      "TRACK 03 · 数据核验与运行分析组（问卷分母核对与脱敏周报）",
      "TRACK 04 · 鸿蒙生态与全栈跟岗组（小程序前端交互与接口联调）"
    ]
  }
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function initInquiryForm({ onSubmitted } = {}) {
  const form = document.getElementById("inquiry-form");
  if (!form) return;

  const tabs = Array.from(document.querySelectorAll("[data-inquiry-type]"));
  const typeInput = document.getElementById("field-inquiry-type");
  const contextNote = document.getElementById("form-context-note");
  const labelOrg = document.getElementById("label-organization");
  const labelScope = document.getElementById("label-scope");
  const labelMsg = document.getElementById("label-message");

  const fieldName = document.getElementById("field-name");
  const fieldOrg = document.getElementById("field-organization");
  const fieldContact = document.getElementById("field-contact");
  const fieldEmail = document.getElementById("field-email");
  const fieldScope = document.getElementById("field-scope");
  const fieldMessage = document.getElementById("field-message");
  const fieldWebsite = document.getElementById("field-website");

  const errorSummary = document.getElementById("form-error-summary");
  const errorList = document.getElementById("form-error-list");
  const submitBtn = document.getElementById("inquiry-submit-btn");
  const receiptPanel = document.getElementById("inquiry-receipt");
  const receiptCode = document.getElementById("receipt-code");
  const receiptMeta = document.getElementById("receipt-meta");
  const copyBtn = document.getElementById("copy-receipt-btn");

  const fieldMap = {
    name: { input: fieldName, err: document.getElementById("err-name"), label: "联系人姓名" },
    contact: { input: fieldContact, err: document.getElementById("err-contact"), label: "联络方式" },
    email: { input: fieldEmail, err: document.getElementById("err-email"), label: "电子邮箱" },
    message: { input: fieldMessage, err: document.getElementById("err-message"), label: "需求内容" }
  };

  let touched = new Set();

  function setTab(type, moveFocus = false, syncUrl = false) {
    const validType = Object.hasOwn(TAB_CONFIGS, type) ? type : "government_enterprise";
    const cfg = TAB_CONFIGS[validType];
    typeInput.value = validType;

    for (const tab of tabs) {
      const selected = tab.dataset.inquiryType === validType;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected) {
        form.setAttribute("aria-labelledby", tab.id);
        if (moveFocus) tab.focus();
      }
    }

    if (syncUrl && window.location.pathname.replace(/\/+$/, "") === "/contact") {
      const nextUrl =
        validType === "government_enterprise" ? "/contact" : `/contact?tab=${validType}`;
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        window.history.replaceState({ route: "/contact" }, "", nextUrl);
      }
    }

    contextNote.replaceChildren();
    contextNote.append(
      document.createTextNode("当前通道："),
      Object.assign(document.createElement("strong"), { textContent: cfg.title }),
      document.createTextNode(` · ${cfg.note}`)
    );

    labelOrg.textContent = cfg.orgLabel;
    fieldOrg.placeholder = cfg.orgPlaceholder;
    labelScope.textContent = cfg.scopeLabel;

    labelMsg.replaceChildren(
      document.createTextNode(`${cfg.messageLabel} `),
      Object.assign(document.createElement("span"), {
        className: "req-mark",
        textContent: "*"
      })
    );
    labelMsg.lastElementChild.setAttribute("aria-hidden", "true");
    fieldMessage.placeholder = cfg.messagePlaceholder;

    fieldScope.replaceChildren();
    for (const optText of cfg.scopes) {
      const opt = document.createElement("option");
      opt.value = optText;
      opt.textContent = optText;
      fieldScope.append(opt);
    }
  }

  function validateSingle(key) {
    const entry = fieldMap[key];
    if (!entry) return "";
    const val = entry.input.value.trim();
    const len = [...val].length;

    if (key === "name") {
      if (len < 2 || len > 80) return "请填写联系人姓名（2 至 80 个字符）。";
    } else if (key === "contact") {
      if (len < 5 || len > 120) return "请填写有效的电话或微信号（5 至 120 个字符）。";
    } else if (key === "email") {
      if (len > 0 && (len > 160 || !EMAIL_RE.test(val))) {
        return "电子邮箱格式不正确，请填写如 name@domain.com 或留空。";
      }
    } else if (key === "message") {
      if (len < 10 || len > 2000) return "请至少填写 10 个字符的具体说明（上限 2000 字）。";
    }
    return "";
  }

  function renderFieldError(key, msg) {
    const entry = fieldMap[key];
    if (!entry) return;
    if (msg) {
      entry.input.setAttribute("aria-invalid", "true");
      entry.err.textContent = msg;
      entry.err.hidden = false;
    } else {
      entry.input.removeAttribute("aria-invalid");
      entry.err.textContent = "";
      entry.err.hidden = true;
    }
  }

  function validateAll(serverFields = null) {
    const errors = {};
    for (const key of Object.keys(fieldMap)) {
      const msg = serverFields?.[key] || validateSingle(key);
      renderFieldError(key, msg);
      if (msg) errors[key] = msg;
    }

    const entries = Object.entries(errors);
    if (entries.length > 0) {
      errorList.replaceChildren();
      for (const [key, msg] of entries) {
        const li = document.createElement("li");
        const link = document.createElement("a");
        link.href = `#${fieldMap[key].input.id}`;
        link.textContent = `${fieldMap[key].label}：${msg}`;
        link.addEventListener("click", (e) => {
          e.preventDefault();
          fieldMap[key].input.focus();
        });
        li.append(link);
        errorList.append(li);
      }
      errorSummary.hidden = false;
      return false;
    }

    errorSummary.hidden = true;
    errorList.replaceChildren();
    return true;
  }

  for (const key of Object.keys(fieldMap)) {
    const { input } = fieldMap[key];
    input.addEventListener("blur", () => {
      touched.add(key);
      renderFieldError(key, validateSingle(key));
    });
    input.addEventListener("input", () => {
      if (touched.has(key)) {
        renderFieldError(key, validateSingle(key));
      }
    });
  }

  tabs.forEach((tab, idx) => {
    tab.tabIndex = idx === 0 ? 0 : -1;
    tab.addEventListener("click", () => setTab(tab.dataset.inquiryType, false, true));
    tab.addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      let next = idx;
      if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
      if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
      if (e.key === "Home") next = 0;
      if (e.key === "End") next = tabs.length - 1;
      setTab(tabs[next].dataset.inquiryType, true, true);
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    touched = new Set(Object.keys(fieldMap));
    receiptPanel.hidden = true;

    if (!validateAll()) {
      errorSummary.focus();
      return;
    }

    const payload = {
      inquiryType: typeInput.value,
      name: fieldName.value.trim(),
      organization: fieldOrg.value.trim() || undefined,
      contact: fieldContact.value.trim(),
      email: fieldEmail.value.trim() || undefined,
      projectScope: fieldScope.value || undefined,
      message: fieldMessage.value.trim(),
      website: fieldWebsite.value
    };

    const originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "正在提交并生成回执...";

    const result = await postInquiry(payload);

    submitBtn.disabled = false;
    submitBtn.textContent = originalLabel;

    if (!result.ok) {
      if (result.error?.fields) {
        validateAll(result.error.fields);
        errorSummary.focus();
        return;
      }
      errorList.replaceChildren();
      const li = document.createElement("li");
      li.textContent = result.error?.message || "提交未能完成，请稍后重试。";
      errorList.append(li);
      errorSummary.hidden = false;
      errorSummary.focus();
      return;
    }

    errorSummary.hidden = true;

    if (result.data?.ignored) {
      form.reset();
      setTab(typeInput.value, false);
      return;
    }

    const code = result.data?.referenceCode || "ORD-RECEIVED";
    const createdTime = result.data?.createdAt
      ? new Date(result.data.createdAt).toLocaleString("zh-CN", { hour12: false })
      : new Date().toLocaleString("zh-CN", { hour12: false });
    const cfg = TAB_CONFIGS[typeInput.value] || TAB_CONFIGS.government_enterprise;

    receiptCode.textContent = code;
    receiptMeta.textContent = `登记类别：${cfg.title} · 受理时间：${createdTime}。临绪元畴项目组将在 24 小时内通过您填写的联络方式对接，请留存上方回执单号以便查询。`;
    receiptPanel.hidden = false;

    form.reset();
    touched.clear();
    setTab(cfg === TAB_CONFIGS.university_coop ? "university_coop" : cfg === TAB_CONFIGS.student_join ? "student_join" : "government_enterprise", false);
    receiptPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });

    if (typeof onSubmitted === "function") {
      onSubmitted(result.data);
    }
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const code = receiptCode.textContent.trim();
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        copyBtn.textContent = "已复制回执单号";
        setTimeout(() => {
          copyBtn.textContent = "复制回执单号";
        }, 2000);
      } catch {
        copyBtn.textContent = code;
      }
    });
  }

  setTab("government_enterprise", false, false);

  return {
    selectTab(type) {
      if (Object.hasOwn(TAB_CONFIGS, type)) {
        setTab(type, false, false);
      }
    }
  };
}
