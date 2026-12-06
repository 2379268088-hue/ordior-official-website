# 海南临绪元畴智能科技有限公司 (ORDIOR) 视觉与设计系统规范

本文档统一提炼自团队三套定稿视觉母版：**V3 国际瑞士·网格构成主义版**（`v3_swiss_constructivist.html` 及 `V3B联名版`）、**Edition 04《纵横·国际主义排版宣言》**（`04_neo_swiss_manifesto.html` 及 `海报_A3横版_第四版联名`）、**05 朱砂暖亚麻现代主义及 05B-1 细竖线联名终稿**（`05_color_vermilion_linen.html`、`05B_1_hairline_cobrand.html`）。官网前端所有色彩令牌、网格尺度、线框层级、几何构成、双标联名锁定与字体排印均以此为准。

## 1. 审美定调与绝对禁令

整体视觉确立为**瑞士国际主义网格构成 × 朱砂暖亚麻建筑感社论风（Swiss Constructivist × Vermilion Warm Linen Editorial）**。页面以温润的档案级暖亚麻纸本为基底，配合大尺度哑光展览朱砂色块、精密墨黑基准线与 30°/60° 等轴测构成图形，呈现克制、严谨、可核验的园区科创机构气质。

设计禁令：
1. 严禁紫色、蓝紫、霓虹渐变、发光光晕或弥散背景球。
2. 严禁 SaaS 模板常见的圆角毛玻璃卡片（`backdrop-filter` 悬浮卡）、多层漫射阴影、倾斜卡片或跑马灯轮播。
3. 严禁在标题、按钮、标签或正文中使用任何 Emoji 或装饰性箭头符号。
4. 严禁让 1px 纵向网格细线穿过跨栏标题、多栏正文或图表文字。
5. 图片、等轴测图形与交互沙盒下方不放置解释性图注段落；版权或来源统一归入页脚或数据口径栏。

## 2. 统一色彩系统（Unified Palette & CSS Tokens）

### 2.1 三套母版原始色值溯源

| 色彩角色 | V3 瑞士网格构成版 | Edition 04 纵横宣言版 | 05 / 05B 朱砂暖亚麻终稿 | 官网统一语义用途 |
|---|---|---|---|---|
| 暖亚麻主底色 (Warm Linen) | `#FAF9F6` | `#F5F3EE` | `#F3EEE4` | 页面主背景、旗舰阅读底色 |
| 浅纸面高光层 (Paper Light) | `#FAF9F6` | `#F5F3EE` | `#F6F2EA` | 朱砂/深墨底色上的反白文字、交互工作台浅底 |
| 建筑暖灰块 (Warm Ash) | `#E5E3DD` / `#EAE8E2` | `#E6E2D9` | `#D4CBBC` | 次级结构色块、数据对照底面、表头浅底 |
| 展览朱砂主色 (Exhibition Vermilion) | `#D60F1D` | `#CF1F25` | `#C22723` | 核心宣言平面、主行动按钮、一级锚点与核心焦点 |
| 朱砂深折射面 (Vermilion Deep) | `#BC0B17` | `#CF1F25` | `#A81E1B` | 60° 构成切面、主按钮悬停/按压态 |
| 墨黑主色 (Deep Ink) | `#111111` | `#111111` | `#191816` | 主标题、核心正文、粗基准线、页脚沉底巨石块 |
| 次级深灰墨 (Ink Secondary) | `#3E3D3A` | `#4A4843` | `#322E29` / `#524C44` | 辅助正文、表单标签、说明字段 |
| 静默索引灰 (Ink Muted) | `#706E69` | `#4A4843` | `#A9A093` / `#B2A99B` | 英文索引编号、坐标刻度、深底次级文字 |
| 结构细线色 (Hairline Rule) | `#CFCBC2` | `rgba(17,17,17,0.22)` | `#BDB3A3` / `#C7BEB0` | 1px 分栏细线、表格行分隔线、等轴测辅助轴 |
| 联名竖线色 (Co-brand Divider) | `#111111` | `rgba(17,17,17,0.28)` | `#B0A696` | 顶部双 Logo 之间的光学分隔细竖线 |

### 2.2 官网推荐 CSS 变量定义

官网采用 05B 的暖亚麻与哑光朱砂作为主基调，融合 04 的暖灰层与 V3 的高对比墨黑基准线：

```css
:root {
  /* Grounds & Surfaces */
  --bg-linen: #F3EEE4;          /* 全局主背景（05B 暖亚麻） */
  --bg-paper: #FAF9F6;          /* 抬升面板、交互沙盒工作区底色（V3 纸白） */
  --bg-edition: #F5F3EE;        /* 交替章节柔和纸底（04 宣纸暖白） */
  --bg-ash: #E6E2D9;            /* 结构暖灰区、侧边摘要底色（04 暖灰） */
  --bg-monolith: #141312;       /* 页脚沉底建筑块、深色技术模块底色 */

  /* Vermilion System */
  --vermilion: #C22723;         /* 哑光展览朱砂（大面积色块与主按钮，不刺眼） */
  --vermilion-vivid: #CF1F25;   /* 宣言强调红（小体量数字、索引高亮、状态徽标） */
  --vermilion-signal: #D60F1D;  /* 等轴测核心立方体与焦点信号点 */
  --vermilion-deep: #BC0B17;    /* 60° 几何折面与按钮 Active 态 */

  /* Ink & Typography */
  --ink: #141312;               /* 主文字与重基准线（兼顾 #111111 与 #191816） */
  --ink-strong: #111111;        /* 极限对比标题与核心结构线 */
  --ink-secondary: #4A4640;     /* 正文副文案（在 #F3EEE4 上对比度 > 7.8:1） */
  --ink-muted: #6E685F;         /* 编号、英文眉题、时间戳（在 #F3EEE4 上对比度 > 4.6:1） */
  --on-vermilion: #F6F2EA;      /* 朱砂底与深墨底上的主文字 */
  --on-vermilion-sub: rgba(246, 242, 234, 0.88);
  --on-monolith-muted: #B8B0A2; /* 深墨页脚上的次级文字 */

  /* Structural Rules & Hairlines */
  --rule-ink: #141312;
  --hairline: #BDB3A3;          /* 暖亚麻底上的 1px 实色细线 */
  --hairline-crisp: #CFCBC2;    /* 浅纸白底上的 1px 实色细线 */
  --hairline-alpha: rgba(20, 19, 18, 0.20);
  --hairline-on-red: rgba(246, 242, 234, 0.38);
  --hairline-on-dark: rgba(246, 242, 234, 0.22);
  --cobrand-divider: #B0A696;
}
```

无障碍对比度校验要求：所有正文与交互控件满足 WCAG AA（普通文本对比度不低于 `4.5:1`，大号标题不低于 `3.0:1`）。`#6E685F` 为暖亚麻底色上允许的最浅文字灰，严禁将 `#B2A99B` 或 `#CFCBC2` 用于浅底文字（仅限深墨底文字或纯装饰线）。

## 3. 瑞士网格与基准线权重层级（Grid & Datum Rules）

### 3.1 页面容器与分栏网格

- **等边距铁律**：全站所有板块遵循统一的左右外边距（Container Edges），桌面端最大内容宽度 `1360px`（在 `1440px` 视口下左右各留 `40px` 安全边距；大屏居中对齐），`1024px` 下左右 `32px`，`768px` 下左右 `24px`，`390px` 下左右 `20px`。禁止出现单侧溢出或横向滚动条。
- **12 栏 / 6 栏瑞士非对称网格**：桌面端采用 12 栏底层网格（栏间距 `24px` 或 `32px`），常组合为：
  - **主次社论分栏（3 : 9 或 4 : 8）**：左栏放置章节编号（`01` 至 `05`）、衬线大标题与核心论断；右栏展开跨栏正文、双列对照或交互式系统演示台（源自 `05B` Band 3）。
  - **黄金非对称首屏分栏（约 62% : 38%）**：左侧为 45° 切角朱砂宣言平面，右侧间隔固定结构槽后衔接上下 3px 墨线封边的暖亚麻信息口袋（源自 `05B` Band 2）。
  - **留白呼吸栏**：参考 `Edition 04` 的 6 栏法则，允许特定窄栏留空作为视觉呼吸带，避免把每一寸网格填满。

### 3.2 四级水平与垂直线框权重（`6px` / `3px` / `2px` / `1px`）

瑞士排版依靠线重区分信息层级，全站不使用圆角阴影盒，全部采用直角（`border-radius: 0`）：

| 线宽权重 | 颜色令牌 | 适用位置与结构语义 | 母版依据 |
|---|---|---|---|
| `6px` | `var(--ink-strong)` | 页面最顶部机构铭牌冠冕线（Masthead Top Crown）或一级纪念碑模块顶边 | `V3` `.masthead` (`border-top: 6px solid #111111`) |
| `3px` | `var(--rule-ink)` | 主章节起始基准线、首屏右侧“亚麻信息口袋”上下封边线、顶部元数据台账上沿 | `05B` `.linen-pocket`、`05B` `.meta-ledger`、`04` `.rule-heavy` |
| `2px` | `var(--rule-ink)` | 导航栏底边基准线、二级模块分隔线、流程图与架构框主描边 | `V3` `.masthead` 底边、`04` `.rule-med`、`05` `.ed-section-1` |
| `1.5px` | `var(--rule-ink)` 或 `var(--hairline-on-red)` | 朱砂平面内部顶/底分界线、信息口袋内部联动模块分界线、次级小节顶边 | `05B` `.vermilion-top`、`.pocket-linkage`、`.ed-section-2` |
| `1px` | `var(--hairline)` / `var(--hairline-crisp)` | 双栏竖向分隔线、数据表行间细线、背景几何坐标轴、深色页脚内部分隔线 | `04` `.axis`、`05B` `.dual-col-left`、`V3` `.spec-row` |

**细线几何纪律**：
1. 纵向 `1px` 分隔线只能在两栏间距正中垂直延伸，并在触及横向 `2px`/`3px` 基准线或色块边缘时精准截断，做到零像素悬挑（Zero Overhang）。
2. 当下方出现跨多栏标题或通栏交互台时，纵向细线必须在上方基准线处提前终止，绝不穿透文字。

## 4. 标志性建筑几何构成（Signature Architectural Geometry）

### 4.1 45° 切角朱砂宣言平面（Chamfered Vermilion Plane）

源自 `05_color_vermilion_linen.html` 与 `05B_1_hairline_cobrand.html` 的核心视觉识别：
- 背景采用纯正哑光朱砂 `var(--vermilion)`（`#C22723`），绝不叠加渐变或杂色噪点。
- 右下角执行精确的 **45° 建筑倒角切口**，露出底层的暖亚麻纸面：
  ```css
  .vermilion-plane {
    --chamfer: 44px; /* 桌面端 40px-48px，移动端收敛至 24px */
    background: var(--vermilion);
    color: var(--on-vermilion);
    clip-path: polygon(
      0 0,
      100% 0,
      100% calc(100% - var(--chamfer)),
      calc(100% - var(--chamfer)) 100%,
      0 100%
    );
  }
  ```
- 内部结构分为三段：顶部眉题栏（左列领域属性，右列 `ORDIOR · 临绪元畴`，下衬 `1.5px` 半透明亚麻白细线）、中部思源宋体/Noto Serif SC 超粗体主标题、底部双模式核心宣言（上衬 `1.5px` 半透明亚麻白细线）。

### 4.2 暖亚麻建筑信息口袋（Architectural Linen Pocket）

与左侧朱砂平面并置的右侧结构模块（宽度约占首屏 34% 至 38%，左侧留 `32px` 至 `48px` 结构间距）：
- 仅设上下两条 `3px solid var(--rule-ink)` 水平重线，左右两侧完全敞开，不画封闭边框。
- 自上而下三层对齐：
  1. 顶部左置 **等轴测双层空间投影徽标**（`84×84` SVG：`#BDB3A3` 1px 30° 辅助轴 + `#191816` 2.2px 上下互锁菱形平面 + 中心 `#C22723` 朱砂菱形核），右置中英双语分类标签。
  2. 中部为大字号 DIN Tabular 核心实证指标（如 `20–30 人` 学生实训梯队、`397 份` 园区样本实证）。
  3. 底部以 `1.5px solid var(--rule-ink)` 分隔，展示独家联动载体 **鸿蒙双创工坊**（海南黎安数字科技发展有限公司旗下）。

### 4.3 构成主义 30°/60° 等轴测几何与正交系统图（Constructivist Isometric & Rectilinear Diagrams）

源自 `V3` 与 `Edition 04` 的几何图形语言，用于首屏空间构成及 `01 / 产教融合双模式` 架构图：
1. **ORDIOR 三翼开放立方体等轴测结构**：
   - 严格遵循 `30° / 60° / 90°` 等轴测数学角度（水平夹角 `30°`，`dx : dy = 1.732 : 1`）。
   - 外层为 120° 旋转对称的三翼开放等轴测折臂（墨黑 `#111111` 或反白 `#F6F2EA`），中心嵌套三面体朱砂核心立方体（顶面、左前、右前三个菱形面，中心留出清晰的 Y 型等轴测负空间通道）。
   - 辅以瑞士制图十字准星（Registration Crosshairs `+`）与等宽坐标刻度（如 `30° / 60° ISO`、`01 — 03 CORE`）。
2. **正交一体化路径图（Rectilinear Flow Blueprint）**：
   - 采用纯直角正交折线与实心三角箭头（`stroke-width: 2px`），严禁弯曲贝塞尔虚线或花哨流程图组件。
   - 节点色彩编码：**场景输入节点**（纸白底 + `2px` 墨黑框 + 顶部 `6px` 墨黑冠带） -> **鸿蒙双创工坊中枢节点**（实心朱砂底 + 右上角 `#BC0B17` 60° 深红切面） -> 正交分叉 -> **01 技术价值输出**（实心墨黑底反白字 + 朱砂方点）与 **02 教育价值输出**（纸白底 + `2px` 墨黑框 + 墨黑方点）。
3. **几何方点与等臂十字锚点**：
   - 列表前导符统一使用 `10px × 10px` 或 `12px × 12px` 实心直角正方形（朱砂或墨黑），不使用圆点。
   - 双模式标题中的加号采用瑞士等臂粗十字 SVG（宽高比 `82:20` 的正交朱砂矩形交叉），视觉字重与标题黑体/宋体主笔保持一致。

## 5. 官方品牌资产与双 Logo 联名规范（Brand Assets & Dual-Logo Lockup）

所有官方高清透明底 PNG 资产已部署于 `/website/public/assets/brand/`（前端引用路径 `./assets/brand/<filename>`）：

| 文件名 | 像素尺寸 | 比例属性 | 适用背景与使用场景 |
|---|---|---|---|
| `logo_ordior_hd.png` | `425 × 474` | 竖向紧凑全标 | **联名首选左标**：暖亚麻/浅白背景顶栏联名锁定（含图形、ORDIOR、临绪元畴） |
| `logo_lian_workshop_hd.png` | `817 × 763` | 近方横向联名标 | **联名首选右标（浅底）**：暖亚麻/浅白背景顶栏联名锁定（黎安科创工坊·鸿蒙与AI创新实践） |
| `logo_lian_workshop_light.png` | `1613 × 1505` | 近方横向反白标 | **联名首选右标（深底）**：页脚深墨巨石块（`#141312`）上的反白联名右标 |
| `logo_full_dark.png` | `967 × 1086` | 竖向标准全标 | 浅色背景独立展示 ORDIOR 完整品牌标识（朱砂核+深墨外翼+深色中英字标） |
| `logo_full_light.png` | `967 × 1086` | 竖向反白全标 | 深墨背景（`#141312`）独立或联名展示 ORDIOR 完整标识（朱砂核+反白外翼与字标） |
| `logo_full_cinnabar.png` | `967 × 1086` | 全朱砂标准标 | 特殊浅底纪念碑版式单标使用（勿置于朱砂背景上） |
| `logo_full_mono_black.png` | `967 × 1086` | 纯黑单色全标 | 极简黑白印刷感辅件或浅灰水印 |
| `logo_full_mono_white.png` | `967 × 1086` | 纯白单色全标 | 朱砂实心背景（`#C22723`）上的反白品牌全标 |
| `logo_mark_dark.png` | `560 × 634` | 独立图形徽标 | 移动端紧凑顶栏、页脚铭牌角标、Favicon 源图（浅底适用） |
| `logo_mark_light.png` | `560 × 634` | 独立图形反白标 | 深墨背景上的独立图形徽标 |
| `logo_mark_cinnabar.png` | `560 × 634` | 全朱砂图形标 | 浅色背景章节锚点或图形点缀 |
| `logo_mark_mono_black.png` | `560 × 634` | 纯黑图形标 | 单色图形印记 |
| `logo_mark_mono_white.png` | `560 × 634` | 纯白图形标 | 朱砂色块上的纯白几何图形印记 |
| `logo_wordmark_dark.png` | `967 × 397` | 横向纯字标 | 浅色超窄横条顶栏（高度受限时配合 `logo_mark_dark.png` 横排组合） |
| `logo_wordmark_light.png` | `967 × 397` | 横向反白纯字标 | 深色窄横条反白字标 |

### 5.1 05B-1 机构级细竖线双 Logo 联名锁定比例（Dual-Logo Lockup Math）

由于 `logo_ordior_hd.png` 为纵向延展构图，而 `logo_lian_workshop_hd.png` 视觉体量更宽密，若按相同像素高度排列会导致右标过重。必须严格执行 `05B_1_hairline_cobrand.html` 验证通过的光学配平比例：

1. **左标基准高度 `H`**：桌面端顶栏建议设为 `48px` 至 `56px`（移动端 `36px` 至 `42px`）；页脚区域可设为 `56px` 至 `68px`。
2. **中间垂直细竖线（Hairline Divider）**：
   - 线宽：`1px`（高分屏可用 `1.5px`）。
   - 高度：`0.67 × H`（例如左标 `52px` 高时，竖线高 `35px`，垂直居中对齐）。
   - 颜色：浅底用 `var(--cobrand-divider)`（`#B0A696`），深墨底用 `var(--hairline-on-dark)`（`rgba(246, 242, 234, 0.24)`）。
   - 左右光学非对称间距：左侧间距 `0.28 × H`（如 `14px`–`16px`），右侧间距 `0.31 × H`（如 `16px`–`18px`）；在大尺幅铭牌区可放大至 `0.144 × H` 至 `0.158 × H`（对应展板 `40px` / `44px`）。
3. **右标光学等重高度**：
   - 右标（工坊标识）高度严格设定为 **`0.88 × H` 至 `0.90 × H`**（展板实测值 `244 / 278 = 87.8%`），并附加 `transform: translateY(-1px)` 光学微调，使两枚标识的视觉重心完全齐平。
4. **深色页脚配对**：页脚深墨背景上，左标切换为 `logo_full_light.png`，右标切换为 `logo_lian_workshop_light.png`，遵循完全相同的 `1 : 0.88` 高度比。

## 6. 字体排印体系与微排版规则（Typography & Micro-Typesetting）

### 6.1 四组字体栈配对

```css
:root {
  /* 1. 纪念碑标题与社论大标题：高对比人文衬线 */
  --font-serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "Hiragino Mincho ProN", serif;

  /* 2. 正文、导航、表单与界面控件：瑞士新无衬线 × 现代中文黑体 */
  --font-sans: "Inter", "Helvetica Neue", "PingFang SC", "Hiragino Sans GB", -apple-system, BlinkMacSystemFont, sans-serif;

  /* 3. 统计大数字、章节编号、运行遥测与回执单号：等宽数字工程体 */
  --font-num: "DIN Alternate", "JetBrains Mono", "Avenir Next", "Helvetica Neue", monospace;

  /* 4. 英文品牌副标（ORDIOR）：古典无衬线字标感 */
  --font-brand-en: "Optima", "Avenir Next", "Helvetica Neue", sans-serif;
}
```

### 6.2 网页字号与行高阶梯（Desktop 1440px -> Mobile 390px）

| 层级角色 | 字体栈与字重 | 桌面端推荐尺度 | 移动端推荐尺度 | 行高与字距规范 |
|---|---|---|---|---|
| 首屏主标题 (`h1`) | `--font-serif` `900` / `700` | `clamp(2.75rem, 4.4vw, 4.25rem)` | `2.15rem`–`2.5rem` | `line-height: 1.12`；`letter-spacing: 0.03em` |
| 章节主标题 (`h2`) | `--font-serif` `700` | `clamp(1.85rem, 2.6vw, 2.6rem)` | `1.65rem`–`1.85rem` | `line-height: 1.18`；`letter-spacing: 0.02em` |
| 子模块标题 (`h3`) | `--font-serif` 或 `--font-sans` `700` | `1.25rem`–`1.5rem` | `1.15rem`–`1.25rem` | `line-height: 1.30`；`letter-spacing: 0.015em` |
| 核心实证大数字 | `--font-num` `700` | `clamp(2.75rem, 4vw, 3.75rem)` | `2.5rem` | `line-height: 0.90`；`letter-spacing: -0.03em`；强制 `tabular-nums` |
| 章节索引与英文眉题 | `--font-num` / `--font-sans` `700` | `0.8125rem`–`0.875rem` | `0.75rem`–`0.8125rem` | 全大写，开启 `letter-spacing: 0.12em`–`0.16em` |
| 社论导语 (Lead Prose) | `--font-sans` `500` | `1.125rem`–`1.25rem` | `1.05rem` | `line-height: 1.72`；单行宽度控制在 `34–42` 个汉字以内 |
| 标准正文与表格说明 | `--font-sans` `400` | `1rem` (`16px`) | `0.9375rem`–`1rem` | `line-height: 1.70`；左对齐（避免窄栏两端对齐产生字间裂缝） |
| 交互沙盒状态参数 | `--font-num` `500` / `600` | `0.8125rem`–`0.875rem` | `0.8125rem` | `font-variant-numeric: tabular-nums`；保证数值刷新不抖动 |

### 6.3 中文与双语混排精修细节

1. **悬挂标点（Optical Hanging Punctuation）**：当大字号宣言以中文前引号开头时（如 `“场景落地 + 人才实训”双模式扎根试验区`），对首字符施加负左边距（`text-indent: -0.48em` 或 `margin-left: -0.45em`），使汉字主笔左沿与上方标题及基准线光学齐平。
2. **复合词不断行保护**：对核心专有名词组合使用 `<span class="nowrap">`（`white-space: nowrap`），防止在响应式折行时被拆碎：`985、211`、`20–30 人`、`397 份`、`18 个场地`、`“场景落地 + 人才实训”`、`“项目交付 + 人才培养”`、`ORDIOR · 临绪元畴`。
3. **顶线光学对齐（Cap-Line Alignment）**：在左右社论分栏中，左栏英文编号（如 `01 / CORE MODE`）的字顶需与右栏大字号中文首行字顶对齐（参考 `05B` `.ed-left` 补偿右栏行高半行距的 `padding-top`）。

## 7. 动效克制准则与交互反馈（Motion & Interactive Restraint）

遵循瑞士建筑感与 `design-taste-frontend` / `impeccable` 规范：
- **首屏入场**：仅首屏核心结构在加载时执行一次干脆的基准线展开与内容显现（`data-enter`，时长 `420ms–560ms`，`cubic-bezier(0.22, 1, 0.36, 1)`），禁止滚动逐行淡入（Scroll-jacking / Fade-in-on-every-row）。
- **指针微反馈**：可点击条目或切换卡在悬停时仅做 `translateY(-2px)` 抬升或底边基准线从左向右绘制；主按钮在悬停时切换至 `--vermilion-deep`，点击时下压 `1px`。
- **交互式系统演示台（Product Matrix Workbench）**：在切换 `你好黎安`、`智慧摆渡车`、`气膜体育馆预约` 三个系统或触发“模拟 GPS 断联降级”、“模拟 20 并发锁时隙 / 离线核销”时，采用真实的 DOM 状态切换、时间戳更新与等宽数字跳变，禁止使用无意义的旋转霓虹动效。
- **无障碍减动效**：在 `@media (prefers-reduced-motion: reduce)` 下关闭所有位移动画与自动循环，确保所有内容立即可见、立即可操作。
