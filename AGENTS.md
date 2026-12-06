# AGENTS.md

本文件定义 **海南临绪元畴智能科技有限公司 (ORDIOR · 临绪元畴)** 官方网站仓库的永久工程边界、视觉规范与模型委派铁律。所有参与本仓库开发、评审与部署的智能体均须严格遵守。

## 1. 目录职责边界

- `public/`：零构建前端静态资源（HTML5、CSS Custom Properties、原生 ES2025 Modules、构成主义 SVG 与官方品牌标识），支撑 `/`、`/dual-mode`、`/systems`、`/workshop`、`/research`、`/contact` 六大独立页面路由。
- `server/`：零外部 npm 依赖的 Node.js ESM 全栈服务端（`node:http`、`node:sqlite` 与原子 JSON 降级存储、严格安全响应头、静态路由分发）及 `node:test` 自动化测试套件。
- `docs/`：品牌视觉规范（`BRAND_SYSTEM.md`）、核验事实口径（`CONTENT_FACTS.md`）与安全及架构审计档案。
- 根目录配置：`package.json`、`render.yaml`、`.gitignore`、`README.md`、`AGENTS.md`。

## 2. 后端强制模型委派规则 (`server/`)

`server/` 目录下的**全部代码编写、功能迭代、缺陷修复、安全加固及代码审计**，必须且只能委派给 **Codex CLI** 使用 **`gpt-6.2-astra`** 模型并开启 **`model_reasoning_effort="high"`** 执行；严禁绕过 `gpt-6.2-astra` (`high`) 手工直接改动 `server/` 文件。

标准调用方式：

```bash
/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec \
  -m gpt-6.2-astra \
  -c model_reasoning_effort='"high"' \
  --full-auto \
  -C /Users/zhangzerui/Downloads/绪元/website \
  "<任务或对抗性审计说明>"
```

每次后端变更或审计完成后，必须满足以下门禁方可提交：

1. 运行 `node --test server/tests/api.test.mjs`，全量用例 `100%` 通过（`0 fail`）。
2. 保持零外部 npm 依赖，兼容 Node.js `>=22.13.0`（生产环境固定为 `24.22.3`）。
3. 保持严格 CSP（`default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'`），禁止引入 `'unsafe-inline'`。
4. 确认 `server/data/` 下仅保留 `.gitkeep`，不提交任何 `.sqlite*`、`*.db*` 或 `inquiries*.json` 运行时数据。

## 3. 前端视觉与内容事实红线 (`public/`)

1. **视觉系统**：严格执行 `docs/BRAND_SYSTEM.md` 定义的瑞士国际主义网格构成 × 朱砂暖亚麻社论风格（暖亚麻 `#F3EEE4`、展览朱砂 `#C22723`、深墨 `#141312`、`6px`/`3px`/`2px`/`1px` 基准线层级、`05B-1` `1 : 0.88` 双标光学配平）。严禁紫色或霓虹渐变、圆角毛玻璃卡片、Emoji、裸露 ASCII 箭头以及穿过跨栏文字的 `1px` 细线。
2. **CSP 零内联纪律**：禁止在 HTML 或 JS 中写入内联 `<script>`、内联 `<style>`、`style="..."` 属性或 `on*` 事件属性。
3. **事实与反虚构准则**：所有机构表述、三大园区项目参数、工坊 `8 + 24` 实训编制及独立分母问卷数据（`n = 397` 摆渡车问卷、`n = 224` 气膜馆问卷）严格对齐 `docs/CONTENT_FACTS.md`；交互演示台须明确标示为方案架构交互沙盒，不将模拟状态冒充生产实时监控流。

## 4. 安全与发布卫生

1. 严禁在仓库任何文件、提交说明或日志中写入 API Key、Bearer Token、密码或个人敏感信息。
2. 推送 GitHub `main` 分支及触发 Render Blueprint（`render.yaml`）前，须执行全库密钥扫描与 `git status` 洁净度核查。
