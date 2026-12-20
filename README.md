# 博客RN · Rongon's blog（React Native 版）

用 **Expo SDK 58 + React Native 0.88 + TypeScript** 写的个人技术博客。这是站点的 **React Native 端**：
内容与 Web 端同源；页面结构延续已验收的 Flutter 端，**文章正文以 Web 端为基准**（2026-12-20 起：
标题、段落、图片、图注、引用、列表、代码块、表格都按 Web 的 `article.scss` 与 Shiki 主题对齐）。

- 线上接口：`https://www.nognor.com/api`（EdgeOne Functions + PostgreSQL）
- Web 端源码：`../Program2026`　Flutter 端源码：`../flutter`
- 仓库：<https://github.com/Rongon/blog-rn>（Public）

| 首页（深色） | 文章列表 | 我的（浅色） |
| --- | --- | --- |
| ![首页](docs/preview-card-home.png) | ![文章](docs/preview-card-articles.png) | ![我的](docs/preview-card-mine-light.png) |

## 功能

- **五个 Tab**：首页 / 文章 / 项目 / 关于 / 我的，对应 Web 端主导航；版式照 Flutter 手机端。
- **卡片式展示（2026-12-20 本轮 RN 视觉更新）**：暖白 / 深灰大圆角卡片（22px）、细边与轻投影、胶囊标签、暖棕强调条；
  只改 React Native 端的展示风格，其他端、数据、接口、功能和文字内容不变。
- **首页**：大标语 → 海岸题图 → 「最近写的」8 篇 → 「做过的项目」→ 「风景图片」九宫格；右下角悬浮 AI 按钮。
- **文章**：本地搜索（标题、摘要、标签、正文，大小写不敏感）、分类（全部 / 技术 / 旅行）、标签、清除全部筛选、
  每页 8 篇的分页（9 篇 → 2 页）；无结果时提示并可一键清除全部筛选。
- **文章详情**：封面、分类/日期/阅读分钟、标题、摘要、标签、正文、AI 助手按钮；正文不再只显示纯段落：
  自写 `ArticleMarkdown` 渲染标题 / 段落 / 行内代码 / 引用 / 列表 / 有序无序嵌套 / 分割线 / 图片 / 图注 / 代码块 / 表格。
  - 标题与段落字号、行高、字距、上下边距按 Web `article.scss`；h2 有底边线。
  - 图片读取构建期写入的原始宽高，外层 View 用 `aspectRatio` 保比例（`object-fit: cover` 同 Web），1px 细边、图注 14px 次要色。
  - 代码块：构建期用 **Shiki 4.5.0** 生成 `github-light` / `github-dark` 双主题 token，App 按主题取色；左 3px 蓝条、浅底、横向滚动，不在手机里打包 Shiki/WASM。
  - 表格：1px 完整网格线、表头灰底、斑马纹、单元格 nowrap、横向滚动；短表按自然宽度（不拉伸），列宽按 Web 430px 实测校准。
- **评论**：和 Web / Flutter 共用同一套 GitHub 登录评论；评论列表公开可读（实测未登录也能看到已有评论）；
  未登录时评论区提示「评论需要先登录」并提供登录入口；登录后可发评论、删自己的评论（乐观更新、失败回滚、删除前确认）；
  列表加载失败可重试；相对时间。
- **AI 助手**：全屏对话页，流式输出（SSE）→ Markdown 渲染（行内代码、标题、列表、引用、表格、链接）；
  代码块按 Flutter 端 `code_field.dart` 的胶囊 / 图标 / 复制状态实现，语法配色逐项取 Flutter `val_highlight`
  的浅 / 深两套色值，复制按钮用 `expo-clipboard`；支持停止/发送、清空、错误行；会话在内存里，退出再进来还在，App 重启清空。
- **我的**：GitHub 登录/退出（系统浏览器 OAuth + 深链回跳）、三态深浅色（跟随系统 → 浅色 → 深色，持久化）、
  当前 API 地址、站点说明；AI 按钮。
- **离线可读**：文章、封面、题图、九宫格全部随 App 打包；只有登录、评论、AI 需要网络。
- **图标**：本项目自己画的 React Native 原子图标（纸色底 + 墨蓝），**不是 Flutter 默认图标**。

> 本轮范围：**只做 Android**。iOS 目录不提交、不构建，也不在本轮验证。

## 技术栈

| 层 | 选型 | 版本 |
| --- | --- | --- |
| 框架 | Expo SDK / React Native | `expo ~58.1.2` / `react-native 0.88.2` |
| UI 运行时 | React / React DOM / react-native-web | `19.3.0` / `~0.21.4` |
| 路由 | Expo Router（`src/app` 文件路由） | `~58.0.35` |
| 状态 | Zustand | `^5.1.0` |
| 本地存储 | AsyncStorage（主题偏好）、SecureStore（会话 Token） | 随 SDK 锁定 |
| 网络与登录 | fetch 流式读取、expo-web-browser、expo-linking、expo-clipboard | 随 SDK 锁定 |
| AI Markdown | `@ronradtke/react-native-markdown-display` + `prismjs` / `prism-react-renderer`（词法高亮） | `^9.0.3` / `^1.30.0` / `^2.4.1` |
| 文章正文 | 自写 `article-markdown.tsx` + 构建期 `shiki`（github-light / github-dark）；`image-size` 读原图尺寸 | `shiki 4.5.0`（dev） / `image-size ^2.3.0` |
| 构建 | pnpm + Expo CLI + Gradle 9.4.1 + AGP（Expo 模板） | Node 24 / JDK 见验证文档 |

版本是 `pnpm-lock.yaml` 锁定的实际解析值（2026-12-20 验证）。界面图标用 `@expo/vector-icons`（Ionicons + AI 代码块里的
MaterialIcons），没有额外引入专门图标包；代码块等宽字体 `assets/fonts/JetBrainsMono-Regular.ttf` 取自 Flutter 的 `gpt_markdown` 1.4.2。

## 页面与目录

```
src/
  app/
    _layout.tsx           根布局：加载 STSong / JetBrainsMono 字体、主题 hydrate、挂深链登录监听、Stack
    (tabs)/_layout.tsx    底部 5 Tab（JS Tabs，Web 预览与真机一致）
    (tabs)/index.tsx      首页
    (tabs)/articles.tsx   文章列表（搜索/筛选/分页）
    (tabs)/projects.tsx   项目列表
    (tabs)/about.tsx      关于
    (tabs)/mine.tsx       我的（登录入口、主题、服务端地址、AI）
    post/[slug].tsx       文章详情 + 评论区
    project/[slug].tsx    项目详情
    ai.tsx                AI 助手全屏页
    auth.tsx              登录回跳中转页（com.rongon.blog.rn://auth）
  components/
    ui.tsx                Page（安全区 + 860 宽度上限）/ Card / Rule / SectionHeader / AppBar / AppButton / Avatar
    cover.tsx             expo-image 封面（自动按 cover/contain 取档位）
    post-card.tsx         文章卡片（圆角卡片：封面在上、标题/摘要/标签在下，和 Flutter 同构）
    comment-section.tsx   登录态评论：加载/空/重试/评论列表/输入框/删除确认
    markdown.tsx          AI 回答的 Markdown 渲染 + 自定义代码块（语法着色/胶囊/复制图标，复制走 expo-clipboard）
    article-markdown.tsx  文章正文（Web 同款标题/段落/图片/图注/引用/列表/代码/表格；按 Web article.scss 校准）
    ai-assistant-button.tsx 悬浮 AI 按钮
  data/
    content.json          构建产物：9 篇文章 + 分类/标签计数 + 搜索用纯段落 + 正文 AST（图片尺寸、Shiki 双主题 token、表格）
    content.ts            查询/筛选/分页/搜索/时间格式化（纯函数，可单测）
    site.ts               站点文案、首页题图/九宫格、项目数据
    images.ts             构建产物：路径 → 静态 require 的图片映射
  lib/
    api.ts                API_BASE、AppException（文案 + 是否可重试）、displayNameOf
    auth.ts               GitHub 登录、深链换 token、/api/auth/me、退出、启动恢复
    comments.ts           /api/comments 客户端
    ai.ts                 AI 对话 zustand store（SSE 流式、停止、清空、重试）
    article-layout.ts     正文间距（CSS margin 折叠）与表格列宽估算（按 Web 430px 实测校准）
    sse.ts                SSE 解析器 + 行切分 + 流式 UTF-8 解码（纯函数，可单测）
    format.ts             相对时间
  theme/
    tokens.ts             浅/深两套配色、字号/行高/字重（与 Flutter theme.dart 对齐）+ withAlpha
    theme.ts              三态主题 store（AsyncStorage 键 `ui.theme_mode`）
scripts/
  build-content.mjs       Markdown → JSON；选图片档位；Shiki 双主题 token；图片原尺寸；生成 images.ts
  serve-preview.mjs       本地预览静态包（SPA 回落，默认端口 4174，可用 PORT 覆盖）
  make-icons.py           生成 React Native 原子图标（图标重画时用，需 Pillow）
tests/                    纯逻辑单测（tsx + node:test）
docs/                     预览截图与验证记录
```

## 快速开始

```bash
pnpm install
pnpm test                # 20 个纯逻辑单测（含 AI/正文语法高亮、正文间距与表格列宽）
pnpm exec tsc --noEmit   # 类型检查
pnpm exec expo lint      # Lint
```

### Web 预览（手机小窗）

```bash
pnpm exec expo export --platform web --output-dir dist
node scripts/serve-preview.mjs        # http://127.0.0.1:4174
```

用 Chrome 打开 `http://127.0.0.1:4174`，窗口调到 430×932（或 DevTools 设备模式）即可看手机版式。
预览是单页导出（`web.output: "single"`），直接访问 `/articles` 这类子路由需要上面的回落服务器。

> Web 预览只用于看界面和交互；**GitHub 登录只在 Android App 里走**。在浏览器里点登录会提示「登录只支持 App。」，
> 评论区的登录入口也做同样拦截（`lib/auth.ts` 的 `beginGithubLogin` 在 `Platform.OS === 'web'` 时直接返回）。

### 重新生成内容包

```bash
pnpm content
```

脚本从同级仓库读取：`../Program2026/content/posts/*.md`、`../Program2026/public/images/` 和
`../flutter/app/assets/img`（Flutter 同款封面、题图与九宫格）。产物（`src/data/content.json`、
`src/data/images.ts`、`assets/content/images/`）已随仓库提交，**运行 App 不需要这两个同级目录**；只有改文章后才需要重跑。

- 封面按 Flutter 的 `COVER_BY_SLUG` 映射复制到 `assets/content/images/flutter/`；正文图取 `-1200` 档。
- 每篇的 `paragraphs` 是搜索索引用的纯文本；详情页渲染用 `blocks`（标题、段落、图片宽高、代码 token、表格等）。
- 当前产物：9 篇文章 / 15 个标签 / 41 张图片（5.3 MB）。

### Android 构建

```bash
pnpm exec expo prebuild --platform android --no-install   # 生成 android/（CNG 产物，.gitignore 已忽略）
cd android
.\gradlew.bat assembleRelease --console=plain            # 需要 JBR 25 运行 Gradle + JDK 17 toolchain（见下）与 Android SDK
```

本机这次实际构建用的环境（`D:\Gradle\gradle-home-rn` 等）与验证记录写在 [docs/VERIFICATION.md](docs/VERIFICATION.md)。
产物在 `android/app/build/outputs/apk/release/app-release.apk`。

要点：

- `android/`、`ios/` 是 **Expo Continuous Native Generation 生成物，不要手改**；要改原生行为就改 `app.json` 再 prebuild。
- 本机 JDK 17（`D:\JAVA\JDK\jdk-17`）的 `java.exe` 写盘权限异常（写任何文件都 AccessDenied），
  Gradle 本身用 Android Studio 自带的 JBR（Java 25）启动：`JAVA_HOME=D:\AndroidStudio\jbr`。
- Android 编译还需要 JDK 17 toolchain。Gradle 自动下载（Foojay → GitHub）卡在 0 字节，这次改从
  TUNA 的 Adoptium 镜像下载同一份 Temurin `17.0.21.1+2`（官方 `.sha256.txt` 校验通过），
  解压到 `D:\Gradle\jdks\jdk-17.0.21.1+2`，构建时加
  `-Dorg.gradle.java.installations.paths=D:\Gradle\jdks\jdk-17.0.21.1+2 -Dorg.gradle.java.installations.auto-download=false`。
  完整环境变量见 [docs/VERIFICATION.md](docs/VERIFICATION.md)。
  **PowerShell 里传这两个 `-D...` 参数必须分别加引号**（如 `'-Dorg.gradle.java.installations.paths=...'`），
  否则会被拆成 `-Dorg .gradle...`，Gradle 当作无效参数并回退成自动下载 JDK17（实测卡在 0 字节）；cmd 批处理里没有这个问题。
- Gradle 发行包直连很慢，本地用了华为云镜像下载的**官方同校验和** `gradle-9.4.1-bin.zip`（SHA-256 校验通过）。
- **Android 编译要用 CMake 3.31.6**：AGP 默认的 CMake 3.22.1 自带 Ninja 1.10.2，在 Windows 上遇到
  `node_modules/.pnpm/...` 超过 260 字符的路径会卡在 `manifest 'build.ninja' still dirty / Re-running CMake`
  循环（本次在 `react-native-screens`、`react-native-worklets` 上实际撞到）。按 Expo 官方修复（expo/expo#47377）
  在 `app.json` 的 `expo-build-properties` 里固定 `android.cmakeVersion: "3.31.6"`，prebuild 后
  `android/gradle.properties` 生成 `android.cmakeVersion=3.31.6`，Gradle 日志会打印
  `[ExpoRootProject] Overriding CMake version: 3.31.6`。本机已用 sdkmanager 安装 `cmake;3.31.6`。
- **权限收敛**：Expo 库默认会合并进 `SYSTEM_ALERT_WINDOW`、`VIBRATE`、`ACCESS_NETWORK_STATE`、读写外部存储、
  `USE_BIOMETRIC`/`USE_FINGERPRINT` 等 App 不需要的权限。`app.json` 里 `android.permissions: []` +
  `android.blockedPermissions` 逐项 `tools:node="remove"`，prebuild 后核对合并清单；最终 APK 只有
  `INTERNET` 与 RN/Expo 自动生成的 `com.rongon.blog.rn.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`（与 Flutter APK 对齐）。
- **AI 页键盘**：Android edge-to-edge 下 RN 0.88 的 `KeyboardAvoidingView` 计算高度时漏了底部导航栏 inset，
  键盘弹出会遮住输入框；`src/app/ai.tsx` 用 `behavior="padding"`（非 Web）并把 `insets.bottom` 作为
  `keyboardVerticalOffset` 补上，模拟器实测输入框下沿 1517px < 键盘顶 1520px，完整可见。
- Release 目前用模板默认的 debug 签名（`signingConfigs.debug`，storePassword 为公开的 `android`），
  **只适合自己装手机验收 / 面试演示，不能上架**。要上架需另建正式 keystore 并改签名配置。

## 后端接口约定（与 Web / Flutter 共用）

| 用途 | 方法与路径 | 说明 |
| --- | --- | --- |
| GitHub 登录页 | `GET /api/auth/github/login?redirect_uri=<scheme>` | `redirect_uri` 必须是白名单里的 `com.rongon.blog.rn://auth` |
| 换会话 | `POST /api/auth/token` | `{ code }` → `{ token, user }` |
| 当前用户 | `GET /api/auth/me` | `Authorization: Bearer <token>`，启动时校验恢复 |
| 退出（仅本地） | — | 清 SecureStore 与内存里的会话，不发请求（与 Flutter 端一致） |
| 评论列表 | `GET /api/comments?post=<slug>` | 公开可读，返回 `{ comments: [...] }`；未登录时 UI 仍显示列表并提示「评论需要先登录。」 |
| 发评论 | `POST /api/comments` | `Authorization: Bearer`，`{ postSlug, body, clientId }` → `{ comment }`，`clientId` 用于去重幂等 |
| 删评论 | `DELETE /api/comments/:id` | 仅作者本人，成功返回 204 |
| AI 对话 | `POST /api/ai/chat` | `{ messages: [{ role, content }] }` → `text/event-stream` |

- `API_BASE` 在 `src/lib/api.ts`，默认 `https://www.nognor.com`；可用构建期环境变量 `EXPO_PUBLIC_API_BASE` 覆盖。
- 换 token 的 `code` 只在回跳里用一次；会话 Token 存 **expo-secure-store**（Android Keystore），不是明文 AsyncStorage。
- 没有昵称密码登录、没有用户手动输入后端地址、没有 Supabase 直连——那些是更早版本的遗留，已移除。
- 评论/登录接口的 CORS 与重定向白名单由 Web 后端负责，本仓库只调用，不含任何密钥。
  `com.rongon.blog.rn://auth` 已加入 `Program2026` 白名单并已上线：2026-12-20 01:47 无凭据实测
  `GET /api/auth/github/login?redirect_uri=com.rongon.blog.rn%3A%2F%2Fauth` 返回 **302** 到 GitHub authorize，
  state Cookie 的 `target` 是 RN scheme；Flutter 原 scheme 仍 302，非法 scheme 仍 400。

## 本次与 Flutter 端的对应关系

| Flutter 端做法 | React Native 端做法 |
| --- | --- |
| `theme.dart` 的浅/深色 ColorScheme、M3 字号行高 | `theme/tokens.ts` 的两套 tokens + `theme/theme.ts` 三态 store（`ui.theme_mode` 键同名语义） |
| STSong 字体随 assets 打包 | 同一份 `assets/fonts/STSong.ttf`，`expo-font` `useFonts` 加载；失败不阻塞 |
| `UiShell` 吸顶 AppBar、底部 NavigationBar | `components/ui.tsx` 的 `AppBar` / `Page`，`(tabs)/_layout.tsx` 的 Tabs |
| `build_posts.py` 选封面/纯段落/图片映射 | `scripts/build-content.mjs` 做同样的事（封面映射到 Flutter 同款图） |
| `url_launcher` 系统浏览器 + `app_links` 回跳 | `expo-web-browser.openAuthSessionAsync` + `expo-linking` 事件 + `auth.tsx` 中转页 |
| `flutter_secure_storage` 存会话 | `expo-secure-store` |
| `dio` + SSE 解析 | `expo/fetch` 流式读取 + 自写 `SseParser` / `Utf8StreamDecoder`（均带单测） |
| `gpt_markdown` + `val_highlight` 渲染 AI 回答 | `@ronradtke/react-native-markdown-display` 渲染结构；`prismjs` 分词 + 自写 `syntax.ts` 套 `val_highlight` 1.0.0 的浅/深色；代码块 UI 照 `code_field.dart`（语言胶囊图标、圆形复制按钮、已复制勾、2 秒复位） |
| SharedPreferences 主题偏好 | AsyncStorage（键名、三态循环顺序同 Flutter） |
| Flutter 默认启动图标（遗留） | **换成 RN 原子图标**（`scripts/make-icons.py` 生成，纸色 + 墨蓝） |

## 测试与验证

- 单测：`pnpm test` → 20 项通过（内容包/分页/搜索筛选、SSE 解析、流式 UTF-8、相对时间、异常文案；
  以及 AI 代码高亮的语言别名、TypeScript / bash 分词、浅深色 token 映射）。
- 文章正文对齐 Web 的单测（2026-12-20 新增）：`content.test.ts` 校验 10 张表格 / 23 张正文图 / 24 个代码块均来自构建期、
  代码 token 拼回原文且带多色；`article-layout.test.ts` 校验海岸线图注/段间距（6px / 22px）和首篇文章三张表列宽与 Web 430px
  实测（`[104,225,188]`、`[50,74,52]`、`[154,67,60]`）误差 ≤8px。
- Web 预览走查：首页 / 文章 / 搜索筛选 / 分页 / 详情 / 评论登录提示 / 项目 / 关于 / 我的 / 深浅色 / AI 真实流式回答，
  截图在 `docs/`，清单与日期见 [docs/VERIFICATION.md](docs/VERIFICATION.md)。
- 卡片式展示走查（2026-12-20 15:09–15:17）：Web 430×932 深 / 浅两套主题、九宫格 3×3、文章搜索/分类/分页、评论公开读取与登录提示均正常；
  截图以 `docs/preview-card-*.png` 命名，旧列表式截图已替换。按用户要求没有重跑 Android 模拟器；原生卡片效果待真机/后续验收。
- 文章正文对齐 Web（2026-12-20 17:10–17:20，Web 预览 430×932，浅 / 深两色）：9 篇文章路由全部加载正常；
  首屏文章三张表实测列宽 `[107,224,187]`、`[52,76,52]`、`[160,69,63]`（对应 Web `[104,225,188]`、`[50,74,52]`、`[154,67,60]`），
  短表不拉伸（约 180px vs Web 176px）、宽表可横向滚动，网格线与斑马纹正常；海岸线正文图由错误的高图修正为
  `358×238`、`358×268`、`358×538`… 与原始比例一致，图注与上下段落间距 6px / 22px。截图以 `docs/preview-article-*.png` 开头，
  含 Web 对照的 `preview-article-web-*.png`。
- AI 代码块对齐 Flutter（2026-12-20 14:15 复验）：真实让 AI 输出 TypeScript 函数，浅 / 深色主题下都有
  `typescript` 语言胶囊（终端图标）、圆形复制按钮、`val_highlight` 语法颜色；点复制按钮 aria-label 变「已复制」，
  2 秒后复位（`preview-ai-highlight.png`、`preview-ai-highlight-light.png`、`preview-ai-copied.png`）。
- Android release 构建、APK 字节/签名/权限与模拟器冒烟结果同样记录在 [docs/VERIFICATION.md](docs/VERIFICATION.md)。

## 已知限制

- iOS 未构建、未验证（本轮范围只做 Android）。
- APK 为 debug 证书签名的 release，不可上架；正式发布需要另外生成并妥善保管 release keystore。
- 模拟器里 Chrome 是首次启动的欢迎页，没能走到 GitHub 授权页：**真机上的 GitHub 登录 → 发评论 → 删评论 → 退出**
  这一整条链路尚未端到端验证，留给真机验收（代码路径、深链回跳中转页与未登录提示已实测，见验证文档）。
- AI 会话只存在内存里，App 重启即清空；这是照 Flutter 端的有意行为。
- 登录、评论、AI 依赖线上网络；文章与图片离线可读。
- 内容源是工作室里的同级仓库，`pnpm content` 的路径按本机目录结构写死；别的机器只跑 App 不需要它。

## License

[MIT](LICENSE)
