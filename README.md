# 海南临绪元畴智能科技有限公司 (ORDIOR) 官方网站

海南临绪元畴智能科技有限公司（ORDIOR · 临绪元畴）立足海南陵水黎安国际教育创新试验区，与海南黎安数字科技发展有限公司旗下鸿蒙双创工坊协同推进园区数字化场景交付与高校工程实训。本仓库包含官网前端与服务端完整源码，可直接通过 GitHub 与 Render Blueprint 部署上线。

Built with zero external npm dependencies on Node.js ESM (`>=22.13.0`, production pinned to `24.22.3`). A single `node:http` process serves static HTML5/CSS/ES2025 modules from `public/` and JSON APIs under `/api/*`, backed by native `node:sqlite` with an atomic JSON file fallback.

## 目录结构 / Repository structure

```text
website/
├── public/                 # 零构建模块化前端静态资源 (HTML5, CSS, ES Modules, SVG, 品牌标识)
├── server/
│   ├── src/
│   │   ├── index.mjs       # HTTP 服务启动入口与优雅停机连接排空
│   │   ├── app.mjs         # 路由分发与请求处理（支持集成测试直接挂载）
│   │   ├── store.mjs       # node:sqlite 存储引擎（0600 权限）与原子 JSON 降级持久化
│   │   ├── seed-data.mjs   # 企业概览、黎安园区三大项目、工坊梯队与双卷调研初始数据
│   │   ├── security.mjs    # 严格 CSP/HSTS/CORP 响应头、可信代理跳数解析、LRU 限流与输入校验
│   │   └── static.mjs      # 静态资源服务、MIME 映射、ETag、Gzip 压缩与路径穿越防护
│   └── tests/
│       └── api.test.mjs    # 基于 node:test 的全接口与安全边界自动化测试套件
├── docs/                   # 品牌视觉规范、核验事实档案与代码安全审计报告
├── render.yaml             # Render Blueprint 基础设施声明文件（新加坡节点）
├── package.json            # 项目元数据与启动、测试脚本
└── .gitignore              # 运行时数据库、环境变量与本地临时文件忽略规则
```

## 本地运行与测试 / Local development and testing

环境要求：Node.js `22.13.0` 及以上版本（推荐 `24.22.3`），无需执行 `npm install`。

```bash
# 运行后端、静态服务与安全边界集成测试
node --test server/tests/api.test.mjs

# 启动本地服务（默认监听 http://0.0.0.0:3000）
PORT=3000 ADMIN_TOKEN=replace-with-local-token node server/src/index.mjs
```

如果当前机器已安装 `npm`，也可以使用脚本别名：

```bash
npm test
npm start
```

## 环境变量说明 / Environment variables

| 变量名 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `PORT` | `3000` | HTTP 监听端口（Render 运行时会自动注入） |
| `HOST` | `0.0.0.0` | 监听网卡地址 |
| `NODE_ENV` | `development` | 运行环境标识，生产环境设为 `production` |
| `TRUSTED_PROXY_HOPS` | 生产环境 `1` / 本地 `0` | 反向代理可信跳数，按右侧可信跳提取真实客户端 IP 进行限流 |
| `DATA_DIR` | `server/data` | SQLite 数据库文件或 JSON 降级文件存放目录 |
| `ADMIN_TOKEN` | 未设置 | 管理端咨询列表接口 (`GET /api/admin/inquiries`) 的 Bearer 访问令牌；未配置时管理接口返回 `503` |

## 页面路由 / Frontend routes

| 路径 | 板块名称 | 内容概览 |
| :--- | :--- | :--- |
| `/` | 首页 | 首屏宣言平面、等轴测指标口袋与 2×2 核心板块导览目录 |
| `/dual-mode` | `01` 双模式 | 产教融合双模式四步闭环架构图与双重价值支柱 |
| `/systems` | `02` 演示台 | 「你好黎安」、智慧摆渡车、气膜体育馆三大方案交互沙盒 |
| `/workshop` | `03` 双创工坊 | 海南黎安数字科技 · 鸿蒙双创工坊协同机制与四轨道实训编制 |
| `/research` | `04` 调研档案 | 园区出行（`n = 397`）与气膜馆（`n = 224`）实证统计及验收口径 |
| `/contact` | `05` 合作与加入 | 政企合作、高校共建、学生梯队申请三通道表单与实时回执（支持 `?tab=` 深链） |

## 接口概览 / API endpoints

| 方法与路径 | 鉴权 | 用途 |
| :--- | :--- | :--- |
| `GET, HEAD /api/health` | 公开 | Render 健康检查探针，返回运行状态与当前存储引擎类型 |
| `GET, HEAD /api/overview` | 公开 | 企业定位、产教融合双模式说明与核心指标 |
| `GET, HEAD /api/projects` | 公开 | 黎安园区数字化项目列表（支持 `?category=` 过滤） |
| `GET, HEAD /api/projects/:slug` | 公开 | 单项工程详情（`nihao-lian`、`smart-shuttle`、`air-dome-booking`） |
| `GET, HEAD /api/workshop` | 公开 | 鸿蒙双创工坊实训梯队、培养方向与交付闭环 |
| `GET, HEAD /api/survey-insights` | 公开 | 黎安园区出行问卷（`n = 397`）与气膜馆预约问卷（`n = 224`）独立分母调研统计 |
| `POST /api/inquiries` | 公开（`application/json`，含限流与蜜罐） | 提交政企合作、高校共建或学生梯队加入申请，返回受理回执编号 |
| `GET, HEAD /api/inquiries/summary` | 公开 | 已受理咨询总量与分类汇总（不含个人敏感信息） |
| `GET, HEAD /api/admin/inquiries` | `Authorization: Bearer <ADMIN_TOKEN>` | 查看已提交的咨询明细记录（支持 `limit` 与 `offset` 分页） |

## GitHub 与 Render Blueprint 部署 / Deployment on Render

### 1. 推送代码至 GitHub

在 `website/` 目录确认状态并将 `main` 分支推送到组织或个人 GitHub 仓库：

```bash
cd website
git remote add origin git@github.com:<your-org>/ordior-official-website.git
git push -u origin main
```

推送前请确认 `.env`、`*.sqlite*`、`*.db*` 与 `server/data/inquiries*.json` 未被纳入版本控制。

### 2. 通过 Render Blueprint 创建服务

1. 登录 [Render Dashboard](https://dashboard.render.com)，点击 **New +** 并选择 **Blueprint**。
2. 关联上述 GitHub 仓库，Render 会自动识别根目录下的 `render.yaml`：
   - 节点区域默认设为 `singapore`（新加坡，兼顾海南及亚太访问延迟）。
   - 构建阶段自动执行 `node --test server/tests/api.test.mjs`，测试全部通过后才会进入发布流程。
   - 启动命令为 `node server/src/index.mjs`，健康检查路径为 `/api/health`。
   - `NODE_VERSION` 固定为 `24.22.3`，`TRUSTED_PROXY_HOPS` 固定为 `"1"`，`ADMIN_TOKEN` 由 Render 自动生成高强度随机密钥（可在控制台 **Environment** 页面查看或轮换）。
3. 点击 **Apply** 完成首次部署，待状态变为 **Live** 后即可通过 `<service-name>.onrender.com` 访问。
4. 如需在实例重启或重新部署之间长期保留线上表单写入的 SQLite 数据，可在付费实例上取消 `render.yaml` 中 `disk` 段落注释（挂载至 `/var/data`），并在环境变量中将 `DATA_DIR` 设为 `/var/data`。

### 3. 绑定自定义域名 / Custom domain setup

1. 进入 Render 服务页面的 **Settings** / **Custom Domains**，点击 **Add Custom Domain**。
2. 输入企业正式域名（例如 `ordior.cn` 或 `www.ordior.cn`），Render 会同时生成根域名与 `www` 子域名的解析指引。
3. 前往域名注册商（阿里云万网、腾讯云 DNSPod 或 Cloudflare）添加 DNS 记录：
   - `www` 子域名：添加 `CNAME` 记录，主机记录填 `www`，记录值指向 `<service-name>.onrender.com`（若使用 Cloudflare，首次验证期间建议将代理状态设为 DNS only）。
   - 根域名（`@`）：若 DNS 服务商支持 `ANAME` 或 `ALIAS` 记录，指向 `<service-name>.onrender.com`；否则按 Render 页面提示添加对应的 `A` 记录 IP。
4. 返回 Render 点击 **Verify**。DNS 生效后，Render 会自动签发并续期 Let's Encrypt TLS 证书，并将全部 HTTP 请求重定向至 HTTPS。
