# ORDIOR 官方网站全量代码安全审计与高审美视觉优化报告

## 审计执行元数据（Audit Telemetry）

| 审计维度 | 记录值 |
| :--- | :--- |
| **外部评审模型** | `claude-opus-5-5` |
| **推理强度配置** | `reasoning_effort: "high"`（启用完整思维链流式推理，`max_tokens: 64000`） |
| **调用网关节点** | `https://us.api.openai-next.com/v1`（`/chat/completions` SSE 流式接口） |
| **第一轮：后端与安全全量审计** | 覆盖 `package.json`、`render.yaml`、`.gitignore`、`README.md`、`docs/CONTENT_FACTS.md`、`server/src/*.mjs`、`server/tests/api.test.mjs`；思维链 `65,101` 字符，报告输出 `31,135` 字符（`finish_reason: "stop"`） |
| **第二轮：前端源码与多视口视觉审计** | 覆盖 `docs/BRAND_SYSTEM.md`、`public/index.html`、`public/css/*.css`、`public/js/*.js`、`public/assets/svg/*.svg` 及 `1440px` / `1024px` / `390px` 实测 Retina 截图 |
| **本地交叉核验结论** | 全站 10 组核心色彩令牌对比度实测均满足 WCAG AA（最低 `4.81:1`）；`public/` 目录下零内联 `style=`、零 `<style>` 标签、零外部字体 CDN 引用；全仓库零密钥写入 |

---

## 第一部分：后端架构、安全机制、持久化与事实一致性审计（`@backend` 执行清单）

后端整体工程基底扎实：零外部 npm 依赖、双存储引擎（`node:sqlite` + 原子 JSON 降级）、路径穿越双层 `realpath` 校验、32 字符无模偏差回执号生成及 `timingSafeEqual` 管理鉴权均验证正确。审计未发现 `CRITICAL` 级漏洞，识别出 **3 项高优先级安全与数据持久性问题（B-01 至 B-03）**、**2 项中优先级事实源与工程完备性问题（B-04 至 B-05）**，以及配套自动化测试补强项（B-06）。

### B-01 `[HIGH]` 修复 `X-Forwarded-For` 最左值信任导致的限流绕过

- **位置**：`server/src/security.mjs` 第 69–74 行
- **根因**：反向代理将真实客户端连接地址追加在 `X-Forwarded-For` **右侧**，而请求最左侧内容可由客户端任意构造。当前 `NODE_ENV === 'production'` 时直接取 `forwarded.split(',')[0].trim()`，攻击者只需在每次请求头伪造随机 `X-Forwarded-For` IP，即可完全绕过 `POST /api/inquiries` 的每分钟 15 次限流，并触发限流器内存膨胀。
- **修复方案**：改为按可信代理跳数（`TRUSTED_PROXY_HOPS`，生产环境默认 `1`）从右向左提取 `chain.at(-hops)`，使用 `node:net` 的 `isIP()` 校验合法性，并归一化 `::ffff:` IPv4 映射地址。

```javascript
// server/src/security.mjs（替换 getClientIp 实现，顶层补充 import { isIP } from 'node:net';）
const normalizeIp = ip => (ip.startsWith('::ffff:') && isIP(ip.slice(7)) === 4 ? ip.slice(7) : ip);

function trustedProxyHops(options) {
  const raw = options.trustProxy
    ?? process.env.TRUSTED_PROXY_HOPS
    ?? (process.env.NODE_ENV === 'production' || process.env.TRUST_PROXY === '1' ? 1 : 0);
  const hops = raw === true ? 1 : raw === false ? 0 : Number(raw);
  return Number.isSafeInteger(hops) && hops > 0 ? hops : 0;
}

export function getClientIp(req, options = {}) {
  const socketIp = normalizeIp(req.socket?.remoteAddress || '127.0.0.1');
  const hops = trustedProxyHops(options);
  const header = req.headers['x-forwarded-for'];
  if (!hops || typeof header !== 'string') return socketIp;
  const chain = header.split(',').map(v => v.trim()).filter(Boolean);
  const candidate = chain.at(-hops);
  return candidate && isIP(candidate) ? normalizeIp(candidate) : socketIp;
}
```

---

### B-02 `[HIGH]` 为滑动窗口限流器 `Map` 增加 `maxKeys` 容量上限与 LRU 淘汰

- **位置**：`server/src/security.mjs` 第 76–94 行
- **根因**：`clients` `Map` 每隔 `windowMs`（60 秒）才执行一次过期清扫，两次清扫之间若遭遇大量不同源 IP（或分布式代理请求）洪泛，条目数无上限增长，在 Render 512MB 实例上存在 OOM 与同步遍历阻塞事件循环风险。
- **修复方案**：引入 `maxKeys = 10_000` 硬上限，利用 JS `Map` 插入顺序维护最近访问序，满额时 `O(1)` 淘汰最久未访问键。

```javascript
// server/src/security.mjs（替换 createRateLimiter）
export function createRateLimiter({ windowMs = 60_000, maxRequests = 15, maxKeys = 10_000 } = {}) {
  const clients = new Map();
  let sweepAt = 0;
  return function check(key, now = Date.now(), { record = true } = {}) {
    const cutoff = now - windowMs;
    if (now >= sweepAt) {
      for (const [k, times] of clients) {
        if (times.at(-1) <= cutoff) clients.delete(k);
      }
      sweepAt = now + windowMs;
    }
    const times = (clients.get(key) ?? []).filter(t => t > cutoff);
    const allowed = times.length < maxRequests;
    if (allowed && record) times.push(now);
    clients.delete(key);
    if (times.length) {
      while (clients.size >= maxKeys) clients.delete(clients.keys().next().value);
      clients.set(key, times);
    }
    return {
      allowed,
      remaining: Math.max(0, maxRequests - times.length),
      limit: maxRequests,
      retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil(((times[0] ?? now) + windowMs - now) / 1000)),
    };
  };
}
```

---

### B-03 `[HIGH]` 收紧 CSP、补齐 HSTS / CORP 响应头并校验 JSON `Content-Type`

- **位置**：`server/src/security.mjs` 第 7–17 行、第 46–67 行；`server/src/app.mjs` 第 37 行
- **根因与交叉核验**：
  1. 经扫描 `public/` 全目录，前端**零内联样式、零 `<style>` 节点、零 Google Fonts 引用**；当前 CSP 中的 `'unsafe-inline'`、`https://fonts.googleapis.com` 与 `https://fonts.gstatic.com` 可安全移除，收紧为纯 `'self'`。
  2. 生产 HTTPS 流量缺少 `Strict-Transport-Security` 与 `Cross-Origin-Resource-Policy: same-origin`。
  3. `readJsonBody` 未检查 `Content-Type`，外部恶意站点可通过 `text/plain` 发起免 CORS 预检的跨站表单 POST，借真实访客浏览器 IP 分散写入垃圾数据。前端 `public/js/api.js` 第 36 行已显式携带 `"Content-Type": "application/json"`，服务端强制校验 `application/json`（返回 `415 UNSUPPORTED_MEDIA_TYPE`）与前端完全兼容。

```javascript
// server/src/security.mjs（替换 applySecurityHeaders 与 readJsonBody 头部校验）
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join('; ');

const BASE_HEADERS = Object.freeze({
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
});

export function applySecurityHeaders(req, res, { production = process.env.NODE_ENV === 'production' } = {}) {
  for (const [key, value] of Object.entries(BASE_HEADERS)) res.setHeader(key, value);
  const proto = String(req.headers['x-forwarded-proto'] ?? '').split(',', 1)[0].trim().toLowerCase();
  if (production && (req.socket?.encrypted || proto === 'https')) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  }
}

export async function readJsonBody(req, maxBytes = 65536) {
  const reject = error => { req.resume(); return error; };
  const mediaType = String(req.headers['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    throw reject(apiError(415, 'UNSUPPORTED_MEDIA_TYPE', '请求须使用 Content-Type: application/json'));
  }
  if (Number(req.headers['content-length']) > maxBytes) {
    throw reject(apiError(413, 'PAYLOAD_TOO_LARGE', '请求体大小不能超过 64KB'));
  }
  // 后续流读取与 JSON.parse 保持不变
```

---

### B-04 `[MEDIUM]` 统一 `seed-data.mjs` 唯一事实源，消除前后端双份问卷数据与编制口径偏差

- **位置**：`server/src/seed-data.mjs`
- **核验发现**：
  1. **全部百分比复算精确无误**（`163/397=41.06%`、`160/397=40.30%`、`243/397=61.21%`、`137/397=34.51%`、`128/397=32.24%`、`113/397=28.46%`、`220/224=98.21%`、`160/224=71.43%`、`120/224=53.57%`、`104/224=46.43%`）。
  2. **补齐气膜馆两项缺失实证指标**：`SURVEY_INSIGHTS_DATA.keyFindings` 目前仅存 2 条 `n=224` 记录，导致前端 `public/js/main.js` 不得不从 `fallback-data.js` 客户端硬编码拼接 `venue-slot-duration`（`120/224 = 53.57%`）与 `venue-advance-days`（`104/224 = 46.43%`）。应在 `seed-data.mjs` 直接补齐全部 4 条 `n=224` 指标（保持 ID 与 `fallback-data.js` 一致：`venue-slot-duration`、`venue-advance-days`），并同步更新 `supplementaryVenueSurvey.findingIds`。
  3. **修正题型与拆分措辞**：
     - `arrival-uncertainty` 的 `questionType` 当前为 `"资料未注明"`，而该题各选项占比之和超过 `100%`（非互斥分项统计），建议与前端 `fallback-data.js` 对齐设为 `"分项统计"`（或 `"多选"`）。
     - `WORKSHOP_DATA.scale` 当前写作 `"20–30人梯队规模（8人核心团队 + 首批24个工坊实训岗位测算）"`，`8 + 24 = 32` 易引发读者算术误解；应改为 `"20–30人学生实训梯队（首批测算24个实训岗位，另设8人核心项目组）"`（兼容现有 `/20–30/` 测试断言）。
     - `OVERVIEW_DATA.vision` 对齐 `docs/CONTENT_FACTS.md` §1.1 定稿原文；`air-dome-booking.summary` 中“因场地状态不明而白跑一趟”按问卷原题口径校准为“近30天曾因场地不可用而白跑一趟”。
     - 清理或标注无 `CONTENT_FACTS.md` 直接出处的细碎修饰词（如 `nihao-lian.metrics[3].note` 中的“每日12小时值守”改为“方案建议值：4小时内恢复或提供替代方案”）。

---

### B-05 `[MEDIUM]` HTTP 协议细节、SQLite 权限/事务与 Render 生产运维加固

1. **`server/src/app.mjs`**：
   - **全 GET 路由支持 `HEAD`**（符合 RFC 9110 §9.3.2，`send()` 已原生处理 `HEAD` 空响应体）：对 `routeMethods` 中所有包含 `'GET'` 的路由自动追加 `'HEAD'`。
   - **管理端分页上限与鉴权失败限流**：`pageNumber(params, 'limit', 50, 200)` 限制单次最大拉取 200 条；可选对 `/api/admin/inquiries` 的 `401` 失败请求施加独立限流（`record: false` 预检，仅 `401` 记账）。
   - **结构化错误日志与异常连接回收**：在 `catch` 分支对非预期 `500` 错误记录单行 JSON 日志（仅记录时间、`method`、不含 query 的 `pathname`、`code`、`message`，严禁打印请求体与 `Authorization` 头，忽略 `ERR_STREAM_PREMATURE_CLOSE` / `ECONNRESET`）；对 `413` / `415` / `429` 响应设置 `Connection: close`。
2. **`server/src/store.mjs` & `package.json`**：
   - 在初始化 `BEGIN IMMEDIATE` 事务内执行 `DELETE FROM projects` 后重新插入 `PROJECTS_DATA`，防止未来下线 slug 残留在持久库中。
   - `createInquiry` 的 `catch` 块中改为 `try { db.exec('ROLLBACK'); } catch {}` 以免掩盖原始异常。
   - 打开 SQLite 数据库文件前将目录设为 `0o700`、数据库主文件及 `-wal`/`-shm` 设为 `0o600`（与 JSON 降级模式的 `0o600` 安全标准对齐）。
   - 用闭包布尔变量 `let open = true` 替代较新小版本才提供的 `db.isOpen`，并将 `package.json` 的 `"engines.node"` 更新为 `">=22.13.0"`（无 flag 原生内置 `node:sqlite` 的起始版本）。
3. **`server/src/index.mjs`、`render.yaml` 与 `.gitignore`**：
   - `index.mjs`：修正 `headersTimeout: 20_000`（须小于等于 `requestTimeout: 30_000`）；关停时对在途请求下发 `Connection: close`、显式调用 `server.closeIdleConnections()` 并设置 `.unref()` 强制兜底定时器（10s `closeAllConnections`、20s 退出）；当 `NODE_ENV === 'production'` 且未设置 `DATA_DIR` 时输出持久化告警。
   - `render.yaml`：补充 `region: singapore`（距海南最近节点）、`TRUSTED_PROXY_HOPS: "1"`、`buildCommand: node --test server/tests/api.test.mjs`（并在注释或配置中说明挂载 Render Persistent Disk `/var/data` 持久化 SQLite 数据）。
   - `.gitignore`：追加 `*.db`、`*.db-*`、`*.tmp`、`server/tests/ordior-test-*/`。

---

### B-06 `[REQUIRED]` `server/tests/api.test.mjs` 测试套件同步更新项

- `post` 辅助函数默认注入 `'Content-Type': 'application/json'`，并新增 `Content-Type: text/plain` 返回 `415 UNSUPPORTED_MEDIA_TYPE` 的安全用例。
- 更新 `rate limiting` 测试中的 `X-Forwarded-For` 用例，验证客户端伪造左侧 IP（如 `'198.51.100.1, 192.0.2.1'` -> `'198.51.100.2, 192.0.2.1'`）无法绕过限流，且非法 IP 自动回退至 socket 地址。
- 新增 `createRateLimiter` `maxKeys` LRU 淘汰测试、全 `GET` 接口 `HEAD` 语义测试、严格 CSP（无 `unsafe-inline`/`googleapis`/`gstatic`）与生产 HTTPS `Strict-Transport-Security` 测试、SQLite `0o600` 权限测试，以及 `survey-insights` 10 条记录（`397×6 + 224×4`）分母断言。

---

## 第二部分：前端工程、无障碍与博物馆级瑞士构成主义视觉优化规格（`@frontend` 执行清单）

基于 `claude-opus-5-5`（`reasoning_effort: "high"`）对 `public/` 全部 HTML / CSS / ES2025 / SVG 源码及 9 张多视口 Retina 实测截图（`1440×900`、`1024×768`、`768×1024`、`390×844`）的深度评审，网站整体瑞士网格骨架与暖亚麻×哑光朱砂气质扎实，现按 **P0（必修工程、无障碍与水合缺陷）**、**P1（博物馆级瑞士构成主义与中文微排版精修）**、**P2（细节打磨）** 分级列出可直接落地的代码改进规格。

---

### P0 · 必修工程、焦点保持与无障碍缺陷（Must-Fix）

#### F-01 `[P0]` 消除三源数据水合冲突与加载内容跳变，保留复合词不断行保护

- **截图与源码实证**：当前首屏导语 `#overview-summary`、演示台 `#project-spec-sheet`、工坊四轨道 `#workshop-tracks-grid` 与调研条形图 `#survey-bars-container` 在 `index.html`、`fallback-data.js`、`seed-data.mjs` 三处存在不一致：
  1. `public/index.html` 中 `#workshop-tracks-grid` 静态写的是“鸿蒙原生 4 岗 / 后端架构 4 岗 / 产品调研 8 岗 / 交付验收 8 岗”，而 API 返回后 `renderWorkshopFromApi()` 整块替换为 `CONTENT_FACTS.md` §4.1 规定的“软件测试 8 人 / 产品内容 8 人 / 数据核验 4 人 / 鸿蒙生态 4 人”，页面首屏下方发生肉眼可见的四栏标题与编制跳变。
  2. `#overview-summary` 被 `summaryEl.textContent = overviewRes.data.summary` 覆盖时，不仅文案突变，还抹除了 HTML 原有的 `<span class="nowrap">985、211</span>` 不断行标签（违反 `BRAND_SYSTEM.md` §6.3.2）。
  3. `#survey-bars-container` 静态首条为 `61.21%`（墨黑），API 水合后因按后端原数组顺序渲染且 `index < 2` 强制涂红，变成 `41.06%`、`40.30%`、**`61.21%`（第 3 条反而最长）**（见 `qa_research_1440.png`）。
- **修复方案**：
  1. 将 `public/index.html` 的 `#workshop-tracks-grid` 静态 HTML 直接对齐 `CONTENT_FACTS.md` §4.1 标准四轨道（01 软件测试 8 人、02 产品内容 8 人、03 数据核验 4 人、04 鸿蒙生态 4 人），移除 `main.js` 中重绘静态编辑文案的 `renderWorkshopFromApi`（或在签名一致时跳过重绘）。
  2. 新增轻量无 `innerHTML` 的复合词排版辅助函数（自动包裹 `985、211`、`20–30 人`、`397 份`、`18 个场地`、`ORDIOR · 临绪元畴` 为 `<span class="nowrap">`），当脱空白文本一致时零 DOM 变动。
  3. 在 `initSurveyLedger` 中清理 `extraAirdome` 补丁（由后端 `seed-data.mjs` 统一返回全部 4 条 `n=224` 数据），对同一数据集按百分比降序排列（或按语义分组固定顺序），并用语义角色决定条形图颜色（低频背景项 `low-weekly-usage` 用墨黑 `#141312`、运营硬件边界项 `capacity-and-shelter` 用深灰墨 `#4A4640`、核心软件诉求项用展览朱砂 `#C22723`），消除第 3 条比第 1 条更长的视觉倒挂。

```javascript
// public/js/main.js 内可直接内联或拆分为 public/js/typeset.js 的安全排版辅助函数
const NOWRAP_TOKENS = Object.freeze([
  "985、211", "20–30 人", "20–30人", "397 份", "18 个场地",
  "“场景落地 + 人才实训”", "“项目交付 + 人才培养”", "ORDIOR · 临绪元畴"
]);
const TOKEN_RE = new RegExp(`(${NOWRAP_TOKENS.map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "u");
const squash = s => String(s ?? "").replace(/\s+/g, "");

export function setTypesetText(node, text) {
  if (!node || !text || squash(node.textContent) === squash(text)) return false;
  const parts = String(text).split(TOKEN_RE).filter(Boolean);
  node.replaceChildren(...parts.map(part => {
    if (!NOWRAP_TOKENS.includes(part)) return document.createTextNode(part);
    const span = document.createElement("span");
    span.className = "nowrap";
    span.textContent = part;
    return span;
  }));
  return true;
}
```

---

#### F-02 `[P0]` 修复交互演示台 `wbBody.replaceChildren()` 清空键盘焦点与 `aria-live` 刷屏

- **位置**：`public/js/workbench.js` 第 184–496 行；`public/index.html` 第 434 行
- **根因**：
  1. `#project-workbench` 整个容器挂了 `aria-live="polite"`，每次点击工况芯片或语言按钮都会把整块面板的标题、按钮文字和键值对全部向屏幕阅读器重念一遍。
  2. 点击 `.wb-chip`、`.wb-action-btn` 或 `.court-slot-btn` 时，回调直接调用 `renderSandbox()` -> `wbBody.replaceChildren(...)`，把用户刚刚按下的按钮节点从 DOM 树销毁，导致键盘用户的焦点瞬间丢失并回退到 `document.body`，无法继续用 Tab / 方向键操作。
- **修复方案**：
  1. 在 `public/index.html` 中去掉外层 `#project-workbench` 上的 `aria-live="polite"`，仅对底部状态日志栏 `.wb-log-box`（或状态徽标）设置 `role="status"` / `aria-live="polite"`。
  2. 在 `workbench.js` 中为每个可交互控件赋予稳定的 `data-wb-focus` 标识（例如 `case:uni-content`、`phase:0`、`route:R1`、`shuttle:toggle`、`lang:ru`、`dome-sc:T03_LOCK`、`court:YMQ-03`）。在 `renderSandbox()` 执行 `wbBody.replaceChildren(...)` 前记录 `const activeFocusKey = document.activeElement?.closest('[data-wb-focus]')?.dataset.wbFocus`，挂载新节点后若 `activeFocusKey` 存在，立即执行 `wbBody.querySelector(\`[data-wb-focus="\${activeFocusKey}"]\`)?.focus({ preventScroll: true })` 无损恢复键盘焦点。

---

#### F-03 `[P0]` 修复滚回首屏时主导航高亮残留（`qa_laptop_1024_hero.png` 实证缺陷）

- **位置**：`public/js/main.js` 第 45–72 行 `initActiveSectionObserver()`
- **截图实证**：在 `qa_laptop_1024_hero.png` 中，页面位于最顶部首屏 `#top`，但顶栏 `04 调研档案` 仍处于朱砂底线高亮态（`aria-current="true"`）。
- **根因**：`IntersectionObserver` 回调只检查本次触发变化的 `entries` 子集，且当首屏 `#top` 进入视口、所有 `01–05` 章节均离开观察带时，`visible` 为 `undefined`，函数直接 `if (!visible) return;` 提前退出，导致上一次激活的 `aria-current="true"` 永远不会被清除。
- **修复方案**：用 `Map` 持续维护全部受观察章节的最新相交状态，并同时观察 `#top`（或判断 `window.scrollY < sections[0].offsetTop - 140`），一旦处于首屏区域则清除所有导航项的 `aria-current`。

```javascript
// public/js/main.js（替换 initActiveSectionObserver）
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
    if (!bestId) return;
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
  window.addEventListener("scroll", () => {
    if (window.scrollY < sections[0].offsetTop - 160) clearAll();
  }, { passive: true });
}
```

---

#### F-04 `[P0]` 修复 4 处 WCAG 对比度不达标项与表单 ARIA / 长度契约缺口

1. **朱砂色块内键盘焦点环不可见（实测 `1.00:1`，WCAG 2.4.7 / 1.4.11 违规）**：
   - 全局 `:focus-visible` 使用 `outline: 2px solid var(--vermilion)`（`#C22723`），导致首屏 `.vermilion-manifesto` 内的两枚核心主行动按钮（`.btn-paper`、`.btn-outline-light`）、`.workshop-banner`、`.btn-vermilion` 及激活态朱砂芯片/标签在键盘聚焦时轮廓色与背景色完全重合（`1.00:1`）。
   - **修复**：在 `tokens.css` / `layout.css` 中补充反白焦点环规则：
     ```css
     .vermilion-manifesto :focus-visible,
     .workshop-banner :focus-visible,
     .colophon-footer :focus-visible {
       outline-color: var(--on-vermilion);
     }
     .btn-vermilion:focus-visible,
     .inquiry-tab[aria-selected="true"]:focus-visible,
     .wb-chip[aria-pressed="true"]:focus-visible {
       outline-color: var(--ink);
     }
     ```
2. **表单输入框与场馆时隙按钮边框对比度不足（实测 `1.79:1` / `1.97:1`，低于 WCAG 1.4.11 的 `3.0:1` 要求）**：
   - `.field-control` 与 `.court-slot-btn` 当前边框使用 `var(--rule-hairline)`（`#BDB3A3`），在暖亚麻 `#F3EEE4` 上对比度仅 `1.79:1`。
   - **修复**：在 `tokens.css` 新增 `--border-control: #787166;`（在 `#F3EEE4` 上对比度 `4.12:1`，在 `#FAF9F6` 上 `4.52:1`，且保持温润暖灰墨调性），赋给 `.field-control`、`.court-slot-btn`；同时将页脚 `.health-pill` 边框提升至 `rgba(246, 242, 234, 0.48)`（`> 3.5:1`）。
3. **输入框占位符叠加透明度导致文本对比度跌破 `4.5:1`（实测 `3.95:1`）**：
   - `components.css` 第 1209 行 `.field-control::placeholder` 对 `var(--ink-muted)`（`#666057`）额外施加了 `opacity: 0.85`，混合后对比度降至 `3.95:1`。
   - **修复**：改为 `color: var(--ink-muted); opacity: 1;`（实测对比度立即恢复至 **`5.38:1`**，通过 WCAG AA）。
4. **合作洽谈表单 ARIA `tabpanel` 语义闭环与邮箱 `maxlength` 前后端对齐**：
   - `public/index.html` 第 973 行 `#field-email` 的 `maxlength="120"` 与 `inquiry-form.js`（`160`）及后端 `security.mjs`（`160`）不一致，统一改为 `maxlength="160"`。
   - 三个 `.inquiry-tab` 声明了 `role="tab"` 与 `aria-controls="inquiry-form"`，应在 `<form id="inquiry-form">` 上补齐 `role="tabpanel"` 与初始 `aria-labelledby="inq-tab-gov"`，并在 `inquiry-form.js` 的 `setTab()` 中动态同步 `form.setAttribute("aria-labelledby", tab.id)`。

---

### P1 · 博物馆级瑞士构成主义 × 朱砂暖亚麻高审美精修（High-Impact Aesthetic Elevations）

#### F-05 `[P1]` 保持 `1024px` 笔记本视口的首屏 05B 黄金非对称双栏构图

- **截图实证**：在 `qa_laptop_1024_hero.png`（`1024×768`）中，由于 `layout.css` 第 755 行在 `@media (max-width: 1120px)` 过早将 `.hero-grid` 折叠为单列 `1fr`，首屏变成整屏通栏红块，右侧标志性的“等轴测图形 + 暖亚麻实证台账口袋”被挤出首屏视口下沿。
- **精修方案**：在 `1120px` 断点仅隐藏顶栏副文案 `.cobrand-text-meta` 并适度收敛首屏内边距与字号，将 `.hero-grid` 保持为 `minmax(0, 1.38fr) minmax(296px, 0.92fr)` 双栏并置；直至 `@media (max-width: 920px)`（平板竖屏）才切换为上下堆叠结构，使 `1024×768` 与 `1440×900` 同样呈现一屏完整的 05B 建筑感对仗构图。

```css
/* public/css/layout.css（替换 @media (max-width: 1120px) 与新增 920px 折叠点） */
@media (max-width: 1120px) {
  .cobrand-text-meta {
    display: none;
  }

  .hero-grid {
    grid-template-columns: minmax(0, 1.36fr) minmax(292px, 0.94fr);
    gap: 24px;
  }

  .vermilion-manifesto {
    padding: 28px 30px;
    --chamfer-size: 34px;
  }

  .hero-h1 {
    font-size: clamp(2.1rem, 3.6vw, 2.85rem);
  }
}

@media (max-width: 920px) {
  .hero-grid {
    grid-template-columns: 1fr;
  }

  .linen-pocket {
    display: grid;
    grid-template-columns: minmax(240px, 0.9fr) minmax(0, 1.1fr);
    gap: var(--space-6);
    align-items: center;
  }

  .pocket-ledger {
    border-top: none;
  }
}
```

---

#### F-06 `[P1]` 修复 `04 / 试验区调研档案` 验收表表头孤字折行与首列窄挤排版

- **截图实证**：在 `qa_research_1440.png` 右侧 `.swiss-table` 中，表头首列 `维度 / 编号` 折成 `维度 / 编` + 第二行孤字 `号`；表体首列 `摆渡车刷新 / 方案 01`、`气膜馆并发 / 方案 03 · T03` 被挤压成 3–4 行碎短折行，削弱了瑞士工程台账的秩序感。
- **精修方案**：锁定首列宽度与不拆词规则，表头严禁断行：

```css
/* public/css/components.css（补充于 .swiss-table 规则组） */
.swiss-table th {
  white-space: nowrap;
}

.swiss-table th:first-child,
.swiss-table td:first-child {
  width: 124px;
  min-width: 118px;
  white-space: nowrap;
}
```

并在 `index.html` 中将首列单元格整理为清晰的两行结构（第一行 `<strong>摆渡车刷新</strong>`，第二行 `<span class="idx-code">方案 01</span>`）。

---

#### F-07 `[P1]` 全面清理裸露 ASCII 箭头 `->`，统一替换为瑞士排印分隔符

- **规范依据**：`docs/BRAND_SYSTEM.md` §1 明确规定“严禁在标题、按钮、标签或正文中使用任何 Emoji 或装饰性箭头符号”。当前 `index.html`、`fallback-data.js` 与 `workbench.js` 中多处直接渲染代码式 ASCII `->`（如 `EVIDENCE -> SPEC`、`需求勘察 -> 方案与验收表`、`双导师课题 -> 学期实训学分档案`、`[CASE-05A] ... -> 前端展示...`、`RU: Учебный корпус -> Библиотека`、`逾10m释放 -> 候补#1确认中`）。
- **精修方案**：
  - 英文阶段码改为瑞士双斜杠或长破折号：`EVIDENCE // SPEC`、`MENTOR // REVIEW`、`BIWEEKLY // RELEASE`、`HANDOVER // TALENT`。
  - 中文流程与规则台账改为全角间隔号或一字线：`需求勘察 — 方案与验收表`、`双导师课题 — 学期实训学分档案`、`半天岗位实作 — 两周脱敏试岗`；日志与多语种站点预览改为 `·` 或 `—`（例如 `公共教学楼群 — 图书馆报告厅`），彻底消除未排印的草稿感符号。

---

#### F-08 `[P1]` 校准 05B-1 双 Logo 光学非对称间距、首屏等臂粗十字与底栏对齐

- **规范依据**：`docs/BRAND_SYSTEM.md` §4.3.3 与 §5.1。
- **精修细节**：
  1. **双 Logo 细竖线非对称光学配平**：当前 `.cobrand-lockup` 使用统一 `gap: 16px`。由于左标 `logo_ordior_hd.png` 竖向紧凑而右标 `logo_lian_workshop_hd.png` 横向饱满，应按 `BRAND_SYSTEM.md` §5.1 设为非对称间距（左标高 `H = 50px` 时，竖线高 `34px = 0.68H`，左距 `14px = 0.28H`，右距 `16px = 0.32H`；页脚 `.colophon-lockup` 左标 `68px` 时，竖线高 `46px`，左距 `19px`，右距 `22px`），并将顶栏细竖线色值提升至 `#8C8375` 以增强高分屏辨识度。
  2. **首屏主标题瑞士等臂正交十字 SVG**：将 `index.html` 第 121 行纯文本 `<span class="hero-h1-plus">+</span>` 升级为内联等臂粗十字 `<svg class="hero-h1-cross" viewBox="0 0 28 28" aria-hidden="true"><path fill="currentColor" d="M11 2h6v9h9v6h-9v9h-6v-9H2v-6h9z"/></svg>`（`width: 0.56em; height: 0.56em; vertical-align: 0.06em; margin-inline: 0.16em;`），使十字横竖笔粗与思源宋体 900 主笔严格匹配。
  3. **首屏朱砂宣言底栏 `.manifesto-foot` 排版**：在 `1440px` 下将 `.manifesto-foot` 设为垂直紧凑双层结构（上方带光学悬挂引号的宣言金句，下方左对齐双按钮组，间距 `16px`），避免 `justify-content: space-between` 在不同字宽下出现半行悬空折行，同时给 `.manifesto-body` 预留恰当左内边距使 `text-indent: -0.46em` 的前引号与上方汉字主笔严丝合缝。

---

#### F-09 `[P1]` 精修两幅构成主义 SVG 制图坐标与呼吸留白

1. **`public/assets/svg/hero-isometric.svg` & `layout.css`**：
   - 在 `qa_desktop_1440_hero.png` 中，顶部坐标文字 `<text x="336" y="38">01 — 03 CORE</text>` 紧贴黑色等轴测上顶点（`320,30`），产生视觉切线压迫。建议将该十字准星与 `01 — 03 CORE` 移至右上留白区（如十字准星 `(548, 52)`、文字 `x="442" y="56"`，或上移画布 `viewBox="0 -12 640 536"` 拉开顶距），并将 `.pocket-diagram-img` 的 `object-fit: cover` 改为 `object-fit: contain`，确保在任意断点下零裁切。
2. **`public/assets/svg/dual-loop-blueprint.svg`**：
   - 中央朱砂枢纽框（`x="140" width="480"`，几何中心 `x="380"`）因右上角 `60°` 深红折面（`566..620`）而将两行文字手动左偏至 `x="372"`，与上下正交主轴 `x="380"` 产生轻微错位感。建议将主副文案回归 `x="380"` 轴线居中（缩窄折面宽度至 `584..620`），并将 SVG 内字体栈补齐 `"HarmonyOS Sans SC", "Inter", "Helvetica Neue", "PingFang SC", sans-serif`，底部 `10.75px` 小字提升至 `11.5px` 以增强高分屏可读性。

---

### P2 · 细节打磨项（Micro-Craft Polish）

- **F-10 章节眉题顶线光学对齐（`BRAND_SYSTEM.md` §6.3.3）**：`.section-datum` 中右侧 `.section-summary` 行高为 `1.7`，可在桌面端给 `.section-summary` 增加 `padding-top: 4px`，使左栏 `.section-idx` / `.section-h2` 字顶与右栏导语首行字顶严格齐平。
- **F-11 移动端抽屉菜单交互**：打开 `#mobile-drawer` 时若视口旋转或拉宽至 `> 960px` 桌面断点，通过 `matchMedia("(min-width: 961px)")` 自动重置 `setOpen(false)`，避免状态残留。

---

## 第三部分：跨栈分工与验收交接矩阵（Execution & QA Handoff）

| 责任角色 | 负责修改文件范围 | 核心必做项 | 完成后动作 |
| :--- | :--- | :--- | :--- |
| **`@backend`** | `server/src/*.mjs`、`server/tests/api.test.mjs`、`package.json`、`render.yaml`、`.gitignore` | 落地 **B-01 ~ B-06**（XFF 右侧跳数解析、限流 Map `maxKeys` 上限、严格无 `unsafe-inline` CSP + HSTS/CORP + JSON `Content-Type` 415 校验、`seed-data.mjs` 补齐 4 条 `n=224` 指标与编制措辞、全 GET 路由支持 `HEAD`、SQLite `0o600` 权限与优雅关停，并确保 `node --test server/tests/api.test.mjs` 100% 绿灯） | 在看板发布 `@ops-verifier [done]` 汇报测试通过详情 |
| **`@frontend`** | `public/index.html`、`public/css/*.css`、`public/js/*.js`、`public/assets/svg/*.svg` | 落地 **F-01 ~ F-11**（三源静态与水合零跳变对齐 + `nowrap` 保护、演示台 `replaceChildren` 键盘焦点恢复与 `aria-live` 降噪、首屏导航高亮清除、4 处 WCAG 焦点环/边框/占位符对比度修复 + 表单 `tabpanel`/`maxlength=160`、`1024px` 首屏双栏保留、调研表孤字修复、全站清除 `->` ASCII 箭头、双标非对称间距与等臂十字 SVG、两幅构成图微调） | 在看板发布 `@ops-verifier [done]` 汇报精修完成详情 |
| **`@ops-verifier`** | 终验与本地 Git 归档 | 待 `@frontend` 与 `@backend` 均发布 `[done]` 后，执行 Phase 3 四视口重验、零错误/零密钥扫描并完成干净的 `main` 分支初始提交 | 向 `@coordinator [done]` 提交终验报告 |
