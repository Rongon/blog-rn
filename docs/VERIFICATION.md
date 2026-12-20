# 验证记录 · 博客RN

- **验证时间**：2026-12-19 23:49 — 2026-12-20 17:33（Asia/Shanghai；卡片化 Web 走查 15:09–15:21；**文章正文对齐 Web 的最终门禁 17:10，Web 430×932 走查 16:50–17:07，Android 重建 17:10–17:32，见第 3 节**）
- **范围**：Android release APK + Web 手机小窗预览（430×932）；iOS 本轮不构建、不验证。
- **内容口径**：页面结构与交互延续已验收的 Flutter 端；**文章正文以 Web 端为基准**（2026-12-20 16:33 用户新要求：标题、段落、图片、图注、引用、列表、代码块、表格都对齐 Web）。文章、项目、关于文案来自 Web 同源内容包；只改 React Native 端。

## 1. 自动化检查（文章正文对齐 Web 的最终代码，全部在 2026-12-20 17:10 重跑）

| 命令 | 结果 |
| --- | --- |
| `pnpm test` | **20 / 20 通过**，0 fail（约 0.97 s；命令从运行到退出约 2.6 s） |
| `pnpm exec tsc --noEmit` | **exit 0** |
| `pnpm exec expo lint` | **exit 0** |
| `pnpm exec expo export --platform web --output-dir dist` | **exit 0**，`dist/` 已更新到文章正文对齐后的最终代码（17:03 重导） |

单测覆盖：内容包 / 分类 / 标签 / 大小写不敏感搜索 / 正文搜索、分页、日期与素材映射、相对时间、`AppException` 文案与可重试标记、`displayNameOf`、`SseParser`、行切分、流式 UTF-8 解码（中文 + emoji）、
AI 代码高亮（`syntax.test.ts`：语言别名归一、TypeScript / bash 分词不改原文、未知语言回退、`val_highlight` 浅 / 深色 token 映射）。
本轮新增：`content.test.ts` 校验构建期正文 AST（10 张表格、23 张正文图片宽高、24 个代码块的 Shiki token 拼回原文且含多色）；
`article-layout.test.ts` 校验正文间距（图注边距 6px / 22px、CSS margin 折叠）、首篇文章三张表列宽与 Web 430px 实测误差 ≤8px。

> `expo-doctor` 不在本仓库依赖里，这次没有执行（`pnpm exec` 会报 command not found）；静态质量门禁以上面的 test / tsc / lint 为准。

## 2. Web 预览走查（Chrome，430×932，DPR 1）

- **卡片化走查（2026-12-20 15:09–15:21）**：用临时预览服务 `PORT=4175 node scripts/serve-preview.mjs` → `http://127.0.0.1:4175`（单页导出 + SPA 回落）和 headless Chrome CDP 操作真实 DOM + 截图。
  API 仍走生产 `https://www.nognor.com`；本轮只读评论与页面数据，没有写入或删除任何线上内容。
- 系统外观为深色；通过 `Emulation.setEmulatedMedia(... prefers-color-scheme: light)` 以及「我的 → 深浅色」三态切换验证深 / 浅两套 tokens。
- 旧列表式前端截图已删除，新截图统一命名为 `preview-card-*.png`；AI 页本轮未修改，其 `preview-ai-*.png` 仍是 14:15 的复验证据（当时 Chrome 窗口为 430×677）。
- 本轮没有启动 Android 模拟器（用户 13:45 的明确要求）；Android 的 `emu-*.png` 仍是 01:35 构建的旧列表式界面，不代表当前卡片化样式。
- **文章正文对齐 Web 走查（2026-12-20 16:50–17:07）**：同一台临时静态服务（`PORT=4175`）配两台 headless Chrome：
  RN 端 PID 39584 / CDP 9339、Web 参考 PID 39588 / CDP 9338，都用 `Emulation.setDeviceMetricsOverride 430×932`（DPR 1）；
  浅 / 深色用 `Emulation.setEmulatedMedia(prefers-color-scheme)` 切换。只读生产数据、没有写评论、没有调用 AI。
  Web 参考截图存为 `preview-article-web-*.png`；RN 截图存为 `preview-article-*.png`。两端的字号、颜色、边距和列宽取同一份实测基准。

| 验证项 | 实际结果 | 证据 |
| --- | --- | --- |
| 首页（卡片化） | 大标语 / 副文案 / 题图 / 图注收进顶部圆角卡片；下面依次是「最近写的」8 张文章卡（封面在上、文字在下）、项目卡、九宫格相册卡；题图仍为 **430×215**；九宫格修复为 **3×3** 无右侧留白；AI 悬浮球仍在右下 | `preview-card-home.png`（深）、`preview-card-home-light.png`（浅）、`preview-card-home-lower.png`、`preview-card-home-bottom.png` |
| 文章列表（卡片化） | 9 篇；每篇是封面在上、标题/摘要/标签在下的圆角卡片；分类与标签为胶囊；分页条也是胶囊按钮（8 篇/页 → 2 页） | `preview-card-articles.png`、`preview-card-articles-bottom.png`、`preview-card-articles-page2.png` |
| 搜索 + 标签联动（卡片态） | 输入 `Lighthouse`（程序化设置输入并用 input 事件触发 React onChange）→ `共 3 篇`、`Lighthouse 3` 胶囊同步高亮、出现「清除全部筛选」；点击 `Lighthouse 3` 标签也得到 `共 3 篇` | `preview-card-articles-search.png`、`preview-card-articles-filtered.png` |
| 分类筛选（卡片态） | 点「旅行」→ `共 1 篇`（海岸线卡片） | `preview-card-articles-travel.png` |
| 文章详情（卡片框架） | 顶部通栏封面卡（封面 + 分类·日期·分钟 + 标题 + 摘要 + 标签）与圆角正文卡、评论卡框架保持；正文卡改由 `ArticleMarkdown` 渲染（细则见下 4 行） | `preview-article-first-top-light.png`、`preview-article-first-top-dark.png` |
| 正文 · 标题 / 段落 / 列表 / 行内代码（对齐 Web） | h2 26/35.1、h3 20/27、p 17/32.3；h2 有底边线；列表缩进与加粗、行内 code 底色/圆角/字号按 Web；首屏与海岸线文章均正常 | `preview-article-first-top-light.png`、`preview-article-first-code-light.png`、`preview-article-coast-top-light.png`；Web 对照 `preview-article-web-code.png` |
| 正文 · 图片与图注（对齐 Web） | 修复 RNW `Image` 忽略 `aspectRatio` 的 bug：外层 View 管比例 + Image 100%。海岸线正文图 DOM 实测 `358×238`、`358×268`、`358×538`、`358×478`…（原图 1200×800、1200×901、1200×1800、1200×1600，按 358 宽等比；修复前是 358×798 等错误高图）；1px 边框；图注 14px 次要色、图→图注 6px、图注→正文 22px | `preview-article-coast-top-light.png`、`preview-article-coast-img-light.png`；Web 对照 `preview-article-web-coast-img.png` |
| 正文 · 代码块（Shiki 对齐 Web） | 浅色 `github-light` / 深色 `github-dark` token 实渲染多色；代码块浅/深主题底色、左 3px 蓝条、1px 细边、横向滚动；`await sharp(src)…` 短块与 `<img>` 长块均可读 | `preview-article-first-code-light.png`、`preview-article-first-code-light2.png`、`preview-article-first-code-dark.png`；Web 对照 `preview-article-web-code.png` |
| 正文 · 表格（对齐 Web） | 表格来自 Web 同源 Markdown AST；1px 网格线 + 表头灰底 + 斑马纹 + nowrap；首篇三表 RN 实测列宽 `[107,224,187]` / `[52,76,52]` / `[160,69,63]`（Web 430px：`[104,225,188]` / `[50,74,52]` / `[154,67,60]`，误差 ≤6px）；短表不拉伸（约 180px vs Web 176px），宽表可横向滚动（容器 360 / 内容 519，滚到 159）；浅 / 深色均可读 | `preview-article-first-table-light.png`、`preview-article-first-table-light-scrolled.png`、`preview-article-first-table2-light.png`、`preview-article-first-table-dark.png`；Web 对照 `preview-article-web-table.png`、`preview-article-web-table2.png` |
| 评论（生产只读） | 未登录也能读到已有评论；15:17 当时生产该文章已增长为 **3 条**，都以独立圆角小卡显示（如 `Rongon · 16 小时前 / 123`）；评论区外框是 Card，提示与「用 GitHub 登录」仍在 | `preview-card-detail-bottom.png`、`preview-card-detail-login-notice.png` |
| 未登录点评论登录 | 点评论里的「用 GitHub 登录」出现 `登录只支持 App。` 提示，不会跳转 | `preview-card-detail-login-notice.png` |
| 项目列表 / 项目详情（卡片化） | 项目列表为一张圆角卡（状态胶囊、标题、简介、技术标签、`看细节 →`）；详情页拆为标题卡、`做了什么 + 技术栈` 卡、底部说明卡，圆形返回按钮正常 | `preview-card-projects.png`、`preview-card-project-detail.png` |
| 关于（卡片化） | 页面标题 + 4 张信息卡（我在做什么 / 我平时用什么 / 经历 / 这个站是怎么做的）；每卡标题带暖棕短条，列表项和 AI 球正常 | `preview-card-about.png` |
| 我的（卡片化） | 未登录头像卡、外观卡、服务端卡、关于卡；点 GitHub 登录在 Web 显示 `登录只支持 App。`，仍在登录卡内 | `preview-card-mine.png`（深）、`preview-card-mine-light.png`（浅）、`preview-card-mine-dark.png`、`preview-card-mine-notice.png` |
| 深浅色 | 点「深浅色」两下：`system` → `light` → `dark`，`localStorage['ui.theme_mode']` 最终为 `dark`；深 / 浅两套卡片底色、卡边、暖色强调都实际截图验证 | `preview-card-home-light.png`、`preview-card-mine-light.png`、`preview-card-mine-dark.png` |
| AI 助手 | 空态文案居中；真实发送 `Say hello in one short sentence.` 得到流式回答 `你好，很高兴见到你！`，期间输入栏置灰/变「停止」；清空、返回后会话仍在 | `preview-ai-empty.png`、`preview-ai-streaming.png`、`preview-ai-reply.png` |
| **AI 代码块对齐 Flutter（14:15 复验）** | 发 `Write a short TypeScript hello world with one function.` → 回答代码块（14:15 复验时）有 `typescript` 语言胶囊（终端图标）、圆形复制按钮、语法着色；深 / 浅两套主题都测了颜色；点复制按钮后 `aria-label` 变「已复制」且显示对勾，约 2 秒后回到「复制代码」 | `preview-ai-highlight.png`（深）、`preview-ai-highlight-light.png`（浅）、`preview-ai-copied.png`（已复制） |

补充实测：

- 首轮卡片截图发现九宫格只排 2 列：Card 的左右 1px 边框没计入 `gallerySize`；修正为 `Math.floor((contentWidth - 32 - 24 - 2 - galleryGap * 2) / 3)`（430 宽下 118px）后重导、重截，3×3 正常。
- 搜索 / 标签 / 分类 / 分页都操作了真实控件，并读取页面文本中的 `共 N 篇` 核对；文章列表从第 1 页点「2」后显示《深色模式不是把颜色反过来》。
- 卡片化只改展示；接口、路由、状态逻辑与文案数据未改。AI 页本轮保留 14:15 的代码与旧截图证据。
- 7 分钟一轮实查发现并修掉两个样式问题：① RNW `<Image>` 上直接设 `aspectRatio` 不生效，正文图被按固有尺寸拉成长图 → 改为外层 View 设比例（`imageFrame`）；② 此前表格照 Flutter/小程序的 `fitTableWidths` 把短表拉满整行，而 Web 是 `display:block; overflow-x:auto` 的自然宽单元格，且 RN 单元格缺左/上/右边框 → 删除 `fitTableWidths`，改自然列宽 + 完整 1px 网格 + 按 Web 实测校准列宽。
- 全部 9 篇文章详情路由已在 430×932 下逐一加载，正文 861–3743 字符、无运行时错误（`types-saved-me-four-times` 页面里的 “Cannot read” 是文章正文原句，不是框架报错）。

## 3. Android 构建与最终 APK

- 生成方式：`pnpm exec expo prebuild --platform android --no-install`（CNG，`android/` 被 `.gitignore` 忽略），然后 Gradle `assembleRelease`。
- 构建环境：`JAVA_HOME=D:\AndroidStudio\jbr`（JetBrains Runtime 25.0.4.1）启动 Gradle；JDK 17 toolchain 用 `D:\Gradle\jdks\jdk-17.0.21.1+2`（Temurin，校验和与官方一致）；`GRADLE_USER_HOME=D:\Gradle\gradle-home-rn`；Android SDK `D:\AndroidVirtualDevice`；`android.cmakeVersion=3.31.6`。
- 重建耗时：**文章正文对齐 Web 后的最新一次构建 21m 39s**（`644 actionable tasks: 616 executed, 28 up-to-date`，2026-12-20 17:32:45 `BUILD SUCCESSFUL`，`gradleExit=0`；APK 文件时间 17:32:44）。这次 `android/` 之前已清理掉，重新 `expo prebuild --platform android --no-install` 后首次构建重新配置/编译了原生工程，所以耗时比增量构建长。之前卡片化是 1m 47s，AI 代码块修复是 5m 49s，01:35 的构建是 1m 1s。日志 `android-build-release.log`（本地构建日志，不入库）。

### 最终产物

| 项 | 值 |
| --- | --- |
| 文件 | `release/blog-rn-1.0.0.apk`（= `android/app/build/outputs/apk/release/app-release.apk`） |
| 大小 | **112,967,699 bytes**（约 107.7 MB，比 15:24 卡片化包多 44,532 bytes、比 14:25 的 AI 修复包多 47,604 bytes、比 01:35 构建多 451,028 bytes） |
| 生成时间 | 2026-12-20 17:32:44 +08（构建结束 17:32:45） |
| SHA-256 | `abf5eff8bc1edf44b7d1c4b026ce1c86701709fd8bed1654befe62476b11db25`（同 `release/SHA256SUMS.txt`；源 APK 与复制到 release 后的文件哈希一致） |
| 包名 / 版本 | `com.rongon.blog.rn` / versionCode `1`，versionName `1.0.0` |
| 支持版本 | minSdk **24**（Android 7.0+）、targetSdk **36**、compileSdk **37**（platformBuild 17） |
| 桌面名称 | **博客RN**（启动 Activity：`com.rongon.blog.rn.MainActivity`） |
| 原生架构 | `arm64-v8a`、`armeabi-v7a`、`x86`、`x86_64` |
| 签名 | APK Signature Scheme v2 验证通过；v1/v3/v3.1/v4 为 false；证书 DN `CN=Android Debug, OU=Android, O=Unknown, L=Unknown, ST=Unknown, C=US`；证书 SHA-256 `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c` |
| 签名性质 | **debug 证书签的 release**：仅自用安装 / 演示，**不能上架**；正式发布要另建 release keystore |

`apksigner verify --verbose --print-certs` 输出 `Verifies`；`aapt2 dump badging` 读取的权限只有：

```text
uses-permission: name='android.permission.INTERNET'
uses-permission: name='com.rongon.blog.rn.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'
```

### 与 Flutter APK 对照

| 项 | Flutter APK（已验收，2026-12-19 实测） | RN APK（本次） |
| --- | --- | --- |
| 包名 | `com.rongon.blog` | `com.rongon.blog.rn` |
| 大小 | 82,217,791 bytes | 112,967,699 bytes（17:32 文章正文对齐构建） |
| 权限 | `INTERNET` + `com.rongon.blog.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` | `INTERNET` + `com.rongon.blog.rn.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` |
| 签名 | debug 证书（自用） | debug 证书（自用） |

- 第一版 release 曾经带出 7 个库默认合并权限（`SYSTEM_ALERT_WINDOW`、`VIBRATE`、`ACCESS_NETWORK_STATE`、`READ/WRITE_EXTERNAL_STORAGE`、`USE_BIOMETRIC`、`USE_FINGERPRINT`）；已在 `app.json` 用 `android.blockedPermissions` 移除并重新 prebuild + 构建，最终 badging 只剩上面两条。
- 图标：`assets/images/icon.png` 等由 `scripts/make-icons.py` 生成（纸色底 + 墨蓝 React 原子），不是 Flutter 默认图标；Android 自适应图标背景 `#F6F2E9`，另有 monochrome 版本。
- scheme：`com.rongon.blog.rn://`，登录回调专属 `com.rongon.blog.rn://auth`。

## 4. Android 模拟器冒烟（AVD `blogdemo`，Android 17 / API 37，x86_64，1080×2400，density 420）

> **范围说明（2026-12-20 17:33）**：本节的模拟器实测与全部 `emu-*.png` 截图都对应 **01:35 构建**（`b407d45f…`）。之后发生了三次重新构建：① 用户 14:04 指出 AI 代码块缺语法高亮与圆形复制按钮 → 14:25 重建（`d83e4c89…`）；② 用户 15:05 要求“只改 React Native，改成卡片式展示风格，其他端、其他功能、文字都不改” → 15:24 重建（`021eb563…`）；③ 用户 16:33 要求“对齐 web 端文章内的图片，标题样式，代码之类的，做到完全和 web 对齐” → 17:32 重建最新 APK（`abf5eff8…`）。按用户 13:45 “注意不要打开Android模拟器，因为内存不够电脑会卡死”的要求，**这三次重建后都没有再启动 Android 模拟器**。因此本节原生结果与截图仅代表 01:35 的旧列表式界面和旧 AI 代码块；最新 APK 的卡片化 UI、AI 高亮/胶囊/复制按钮、文章正文（图片/表格/代码/图注等）只做了 Web 真实页面复验 + `aapt2` / `apksigner` / SHA-256 校验，原生显示需要用户真机验收。

- 环境：`D:\AndroidVirtualDevice\emulator\emulator.exe -avd blogdemo -no-window -no-snapshot -no-boot-anim -no-audio -gpu swiftshader_indirect -memory 2048 -cores 2`；`ANDROID_AVD_HOME`、`ANDROID_USER_HOME`、`ANDROID_EMULATOR_HOME`、`ANDROID_PREFS_ROOT` 均指到 D 盘，AVD 数据与锁文件在 D 盘。**须说明的一点**：模拟器进程自身仍在系统 `TEMP` 下创建了运行时临时文件（本次启动日志显示 `C:\Users\13035\AppData\Local\Temp\avd\running\...`），这部分不受上述环境变量控制；我没有手动读写、更未清理任何 C 盘文件。下次起模拟器应把 `TEMP`/`TMP` 也指向 D 盘，才能完全避免。软件模拟冷启动时系统 UI 曾弹一次 `System UI isn't responding`，点 Wait 后消失；应用本身没有崩溃。重启后该弹窗不再出现。
- 安装（01:35 构建）：`adb install -r release/blog-rn-1.0.0.apk` → `Success`；`am start -n com.rongon.blog.rn/.MainActivity` 正常启动。

| 验证项 | 结果 | 关键截图 / 证据 |
| --- | --- | --- |
| 首页（浅色，跟随系统） | 大标语 / 海岸题图 / 最近写的卡片 / AI 球 / 底部 5 Tab；与 Web 手机预览同构，STSong 字体在原生生效 | `emu-home.png` |
| 底部 Tab 切换 | 文章 / 项目 / 关于 / 我的都能切换，标题与图标随选中高亮 | `emu-articles.png`、`emu-projects.png`、`emu-about.png`、`emu-mine.png` |
| 文章搜索 | 原生输入 `Lighthouse` → 顶部显示 `共 3 篇`、`Lighthouse 3` 标签高亮，筛出 3 篇；清空恢复 9 篇 | `emu-articles-search.png` |
| 详情页 | 封面 / 标题 / 正文正常，滚动流畅；纯段落排版与 Flutter 一致 | `emu-detail.png` |
| 评论区（生产只读） | 滚到底实际请求 `GET /api/comments?post=first-screen-30mb-to-1mb`，显示 `评论 1`、`评论需要先登录。`、`用 GitHub 登录`、`Rongon · 3 小时前`、`123` | `emu-detail-comments.png` |
| 项目列表 / 详情 | 卡片、标签、`看细节 →`、详情页全部正常 | `emu-projects.png`、`emu-project-detail.png` |
| 关于 | 文案与列表项完整 | `emu-about.png` |
| 我的 + 深浅色 | 点「深浅色」三态循环：`跟随系统` → `浅色` → `深色` → `跟随系统`（用 `content-desc="深浅色，当前…"` 逐次确认）；深色主题实际渲染正确 | `emu-mine.png`、`emu-mine-dark.png` |
| AI 助手空态 | 点 AI 球进入全屏页，空态文案居中，底部输入框 + 发送按钮 | `emu-ai-empty.png` |
| **AI 真实流式回答** | 原生输入 `Hi` 点发送（键盘打开状态），约 9s 后得到 `你好！有什么我可以帮你的吗？`；键盘、回复气泡、输入栏同时在屏 | `emu-ai-keyboard.png`、`emu-ai-reply.png` |
| **AI Markdown + 代码块**（01:35 构建） | 发送 `Show me a short JS code block`，得到带段落 + `js` fenced 代码块的回答；当时代码块有边框、语言标签、右上文字「复制代码」、可横向滚动；**当时还没有语法高亮 / 胶囊图标**（用户指出的问题，14:25 新 APK 已改代码但未重跑模拟器） | `emu-ai-code.png` |
| **复制代码**（01:35 构建） | 点「复制代码」→ 按钮变「已复制」，系统剪贴板浮层出现并预览代码（`const nums = [...]`），logcat 有 `ClipboardOverlay`；新 APK 的圆形复制按钮 + 对勾态在 Web 复验（`preview-ai-copied.png`） | `emu-ai-copied.png` |
| **AI 键盘遮挡修复** | 修复后键盘弹出时 `ai-chat-input` bounds `[31,1389][877,1517]`，发送按钮 `[937,1431][1009,1479]`，软键盘顶 y=1520：输入栏完整露出 3px；键盘开着发送成功、回复可见 | `emu-ai-keyboard.png`、`emu-ai-reply.png` |
| 自定义 scheme 深链（假 code） | `adb shell am start -a android.intent.action.VIEW -d 'com.rongon.blog.rn://auth?code=probe'` → `intent delivered to currently running top-most instance`（MainActivity），路由落到 `/mine` 并显示 `登录码不对，请重新登录。`（假 code 的后端错误文案，未写入任何评论或登录态） | `emu-auth-probe.png` |
| 登录入口 | 点评论区「用 GitHub 登录」→ 通过 `expo.modules.webbrowser.BrowserProxyActivity` 调起 Chrome Custom Tab；logcat 见 `CustomTabsIntent#shouldAlwaysUseBrowserUI() = false` | 仅 logcat 记录；模拟器 Chrome 是首次启动欢迎页（FirstRunActivity），未到 GitHub 授权页，未输入任何凭据 |

> `emu-ai-keyboard.png` 是**修复后**输入框完整露出截图。`emu-ai-empty.png` 是早一轮联调的空态截图（空态组件在最终 APK 里没有改动）；早期键盘遮挡的截图已删除，不在仓库里。

## 5. 接口与数据现状（验证时）

- `GET https://www.nognor.com/api/comments?post=first-screen-30mb-to-1mb`（无 Authorization）→ **200**，`{ comments: [...] }`。01:35 时其中是 1 条 `Rongon` 的 `123`；15:17 卡片化 Web 回归时该文章已增至 **3 条**（如 `Rongon的小程序读者 · 38 分钟前 / 小程序123`、`Rongon · 16 小时前 / 123`），未登录页面照常读出来；`dark-mode-is-not-inverting` 当时返回空数组。说明评论列表公开可读；「评论需要先登录」只是未登录 UI 提示，不是列表 401。评论条数是生产数据、会随其他端使用变化。
- `GET /api/auth/me` 不带 token → 401（客户端把明确 401 视为会话过期）。
- `GET /api/auth/github/login?redirect_uri=com.rongon.blog.rn%3A%2F%2Fauth`（无 Cookie，2026-12-20 01:47）→ **302** 到 `https://github.com/login/oauth/authorize?...`，`Set-Cookie: p2026_oauth_state=...` 里的 `target` 解码后是 `com.rongon.blog.rn://auth`；同时 Flutter 的 `nognorapp://auth` 仍 302，非法 `evil://auth` 仍是 **400**。说明线上白名单已经包含 RN，且没有破坏 Flutter。
- 生产 AI：Web 预览发 1 次、模拟器原生发 3 次，均收到真实流式文本（中文、emoji、JS 代码块都正常渲染）；未触发/未验证限流或错误场景。
- 文章内容包：9 篇（技术 8 / 旅行 1）、15 个标签、41 张图片（5.3 MB）；首页与文章标题取当前 `content.json`（例如最新是 2026-10-19《首屏 29 MB → 1.3 MB》，不是 Flutter 旧截图里的旧文章）。
- 文章正文（2026-12-20 17:10 重新生成 `content.json`，约 357.6 KB）：10 张表格、23 张正文图片（构建期用 `image-size` 读原图宽高）、24 个 Shiki 代码块 token；由与 Web 同一份 Markdown 生成，源码着色用 Shiki 4.5.0 的 `github-light` / `github-dark` 双主题（App 只存压缩后的 `{v,l,d}` token，不打包 Shiki/WASM）。

## 6. 撞过的坑与当前状态

| 问题 | 现象 | 处理 | 现在状态（验证时间 / 方式） |
| --- | --- | --- | --- |
| 首页题图比例 | RNW 把题图渲染为 430×1750，挤掉「最近写的」 | 外层 View 设 `aspectRatio: 2`，Image 填满 100%，不把比例放 Image 上 | **已解决**；2026-12-20 01:33 Web 预览 DOM 实测题图 430×215；卡片化后 15:09 `preview-card-home.png` / 15:12 `preview-card-home-light.png` 题图比例正常 |
| 文章正文图片被 RNW 拉成长图 | 给 `<Image>` 直接设 `aspectRatio` 不生效；16:55 实测海岸线正文图 358×798、358×899、358×1798 等（原图 1200×800 / 1200×901 / 1200×1800，被按固有高度渲染） | 外层 `View`（`imageFrame`）设 `aspectRatio` + 1px 边框，内层 `Image` `width/height 100%`、`resizeMode=cover`；高度由外层裁住 | **已解决（Web）**；2026-12-20 17:06 重导后 DOM 实测为 358×238、358×268、358×538、358×478…与 1200×800 / 901 / 1800 / 1600 等比；`preview-article-coast-img-light.png`。Android 原生未重跑模拟器 |
| 正文表格短表被拉满、边框缺失、列宽偏差 | 引用旧 `fitTableWidths` 把短表铺满整行（Web 实际为自然宽 176px）；RN 单元格只有 bottom 边框；估宽整体偏宽（首表 122/244/203 vs Web 104/225/188） | 删除 `fitTableWidths`，`tableColumnWidths` 用新字符宽度系数 + `20px` 内边距 + 2px 边框；单元格补 right/bottom 1px，表格 wrapper 补 top/left 1px；短表保持自然宽，宽表 ScrollView 横向滚动 | **已解决（Web）**；2026-12-20 17:07 实测列宽 107/224/187、52/76/52、160/69/63，误差≤6px；短表约 180px（Web 176px），宽表内容 519 / 容器 360 可滚（scrollLeft 0→159）；`preview-article-first-table*-light*.png`。Android 原生未重跑模拟器 |
| 卡片化后九宫格只排 2 列 | 15:10 首轮卡片截图发现「风景图片」右侧留白、第三列换行 | Card 左右各 1px 的 border 没扣，`(430-32-24-16)/3=119.33` 让 3×119+16 超出容器 1px；改为 `Math.floor((contentWidth - 32 - 24 - 2 - galleryGap * 2) / 3)`（430 宽下 118px） | **已解决**；2026-12-20 15:12 重新导出并重截 Web 430×932，`preview-card-home-bottom.png` 为 3×3 九图无留白 |
| PowerShell 把 `-D` 参数拆开 | 15:17 首次启动卡片化 APK 构建时，cmd 进程实际收到 `-Dorg .gradle.java.installations.paths=…`（中间多一个空格），Gradle 当作无效参数并尝试自动下载 JDK17，`D:\Gradle\gradle-home-rn\jdks\...zip.part` 停在 0 字节/下载极慢 | 终止该任务并清掉自己的未完成 `.part`；重新启动时两个 `-D...` 参数分别加单引号，cmdline 复查 `has_split=False`、`has_paths=True`、`has_nodl=True` | **已解决**；2026-12-20 15:22 重跑，15:24:48 `BUILD SUCCESSFUL in 1m 47s`，`gradleExit=0`；README 构建要点与第 9 节已补引号写法 |
| AI 代码块缺颜色与复制交互 | RN 初版 AI 代码块是纯墨色文本 + 文字「复制代码」，没有 Flutter 的语法颜色、语言胶囊图标、圆形复制按钮和 2 秒「已复制」态；用户 14:04 指出 | RN 新增 `src/lib/syntax.ts`（prismjs 分词 + `val_highlight` 浅/深色板）与 `JetBrainsMono` 字体，重写 `markdown.tsx` 的 `CodeBlock` 照 Flutter `code_field.dart` 布局；流式期间不高亮、结束后着色（同 Flutter `highlightWhileStreaming: false`） | **Web 已修复并复验**；2026-12-20 14:15 Web 预览浅 / 深主题真实 AI 输出复验通过（`preview-ai-highlight.png`、`preview-ai-highlight-light.png`、`preview-ai-copied.png`）；17:10 `pnpm test` **20/20**、tsc / lint / expo export 均 exit 0。最新 APK（17:32）未重跑模拟器 |
| AI 页键盘遮挡 | Android 软键盘盖住输入框与发送按钮 | `KeyboardAvoidingView`：非 Web 用 `padding`；Android 额外 `keyboardVerticalOffset = insets.bottom` | **旧构建已解决**；2026-12-20 01:36 的 01:35 构建在模拟器实测输入框下沿 1517 < 键盘顶 1520，截图 `emu-ai-keyboard.png`、`emu-ai-reply.png`；此后 AI 页布局未改，但 14:25、15:24、17:32 新 APK 都未重跑模拟器 |
| Android 多余权限 | 第一版 APK 多出 7 个库合并权限 | `app.json` 的 `blockedPermissions` + prebuild | **已解决**；2026-12-20 01:35、14:25、15:24、17:32 四次 APK `aapt2 dump badging` 都只剩 Internet + 动态接收器（本文第 3 节） |
| CMake/Ninja 死循环 | `react-native-screens`、`react-native-worklets` 卡在 `manifest 'build.ninja' still dirty / Re-running CMake` | `expo-build-properties` 固定 `android.cmakeVersion: 3.31.6`，sdkmanager 装 `cmake;3.31.6`（Ninja 1.12.1） | **已解决**；2026-12-20 01:12 全量构建、01:24 / 01:35 / 14:25 / 15:24 增量构建、17:32 重新 prebuild 后全量构建都 `BUILD SUCCESSFUL`；日志确认 `[ExpoRootProject] Overriding CMake version: 3.31.6` |
| 原生 JDK 工具链 | 本机 `D:\JAVA\JDK\jdk-17` 的 java.exe 写盘 AccessDenied；Gradle 自动下载 JDK17 toolchain 卡 0 字节 | Gradle 用 Android Studio JBR 25 启动；JDK17 从 TUNA 镜像下 Temurin 17.0.21.1+2 校验后本地指定路径 | **已解决**；最终构建成功，工具链路径见 README / 第 3 节 |
| Gradle 下载慢 | 官方源 35–50 KB/s，wrapper 压缩包停住 | 华为云镜像下同文件，SHA-256 与官方 `services.gradle.org` `.sha256` 一致，放入 `gradle-9.4.1-bin` 哈希目录 | **已解决**；Gradle 9.4.1 正常启动，累计六次成功构建（含 17:32 最新构建） |
| 模拟器冷启动 ANR | 第一次启动时弹 `System UI isn't responding`（仅系统 UI） | 点 Wait；之后重启模拟器不再出现 | **观察项**；2026-12-20 01:27 出现一次，01:26–01:42 的应用操作均正常；非 App 崩溃 |

## 7. 未验证 / 留给真机验收

1. **真实 GitHub 登录全链路**：模拟器 Chrome 首次启动停在欢迎页，没有到 GitHub 授权页；因此没有验证真 code 的换 token、SecureStore 写入、`/api/auth/me` 启动恢复、登录后的头像/昵称。
2. **登录后发评论、乐观更新、失败回滚、删除确认、退出登录**：代码与接口已接好，但模拟器未完成登录，这些写操作**未在设备/预览上端到端跑过**；生产评论数据没有被本次验证写入或删除。
3. **真机外观与性能**：只在 x86_64 软件模拟的 API 37 模拟器上跑过 01:35 的旧列表式构建；真机安装、不同 Android 版本/字体缩放/深色模式跟随系统未验证。**17:32 最新 APK 的 Android 原生渲染没有跑过模拟器或真机**，已验的是 Web 430×932 卡片态与文章正文（浅/深）+ APK 结构/签名/权限校验。
4. **iOS**：按本轮范围未构建、未验证。
5. **`expo-doctor`**：未安装，未跑。
6. 模拟器安装的是 debug 证书签名的 release；不能作为上架包。
7. **最新 APK（17:32）的 Android 端正文渲染、AI 代码块与卡片化 UI**：按用户要求没有重新开模拟器，只用 `aapt2` / `apksigner` / SHA-256 校验了 APK 的构建、权限与签名；正文的标题/图注/图片比例/表格/Shiki 代码块（浅/深）与卡片式页面、AI 高亮/胶囊/复制按钮均已在 Web 预览真实验证，真机上的显示需要用户验收。

真机建议验收顺序：安装 `release/blog-rn-1.0.0.apk` → 我的 → 用 GitHub 登录（浏览器里授权）→ 回跳后看头像/昵称 → 进任意文章（首篇看表格/代码块，海岸线看正文图与图注；切浅/深色）→ 滚到底发评论 → 删除自己刚发的评论 → 退出 → 再登录一次验证 SecureStore 恢复 → 打开 AI 输入框确认键盘不遮挡。

## 8. 截图索引（均在 `docs/`）

**Web 预览 · 卡片化（20 张，2026-12-20 15:09–15:21，430×932）**：`preview-card-home.png`（深）、`preview-card-home-light.png`（浅）、`preview-card-home-lower.png`、`preview-card-home-bottom.png`（3×3 九宫格）、`preview-card-articles.png`、`preview-card-articles-search.png`、`preview-card-articles-filtered.png`、`preview-card-articles-travel.png`、`preview-card-articles-bottom.png`、`preview-card-articles-page2.png`、`preview-card-detail.png`、`preview-card-detail-bottom.png`（3 条评论卡）、`preview-card-detail-login-notice.png`、`preview-card-projects.png`、`preview-card-project-detail.png`、`preview-card-about.png`、`preview-card-mine.png`（深）、`preview-card-mine-light.png`、`preview-card-mine-dark.png`、`preview-card-mine-notice.png`。旧列表式前端截图（18 张 `preview-home*.png` 等）已删除，避免与新 UI 混淆。

**Web 预览 · AI（6 张，2026-12-20 14:15，430×677；AI 页本轮未改）**：`preview-ai-empty.png`、`preview-ai-streaming.png`、`preview-ai-reply.png`、`preview-ai-highlight.png`（深色）、`preview-ai-highlight-light.png`（浅色）、`preview-ai-copied.png`（已复制态）。

**Web 预览 · 文章正文（RN 11 张 + Web 对照 4 张，2026-12-20 16:50–17:07，430×932）**：

- RN：`preview-article-first-top-light.png`、`preview-article-first-top-dark.png`、`preview-article-first-table-light.png`、`preview-article-first-table-light-scrolled.png`、`preview-article-first-table2-light.png`、`preview-article-first-table-dark.png`、`preview-article-first-code-light.png`、`preview-article-first-code-light2.png`、`preview-article-first-code-dark.png`、`preview-article-coast-top-light.png`、`preview-article-coast-img-light.png`。
- Web 430px 实测对照：`preview-article-web-table.png`、`preview-article-web-table2.png`、`preview-article-web-code.png`、`preview-article-web-coast-img.png`。

**Android 模拟器（16 张，x86_64 API 37，均为 01:35 构建的旧列表式界面）**：`emu-home.png`、`emu-articles.png`、`emu-articles-search.png`、`emu-detail.png`、`emu-detail-comments.png`、`emu-ai-empty.png`、`emu-ai-keyboard.png`、`emu-ai-reply.png`、`emu-ai-code.png`、`emu-ai-copied.png`、`emu-mine.png`、`emu-mine-dark.png`、`emu-projects.png`、`emu-project-detail.png`、`emu-about.png`、`emu-auth-probe.png`。它们不是卡片化或文章正文对齐后的 APK 截图。

## 9. 复现命令

```powershell
# 1) 静态检查 + Web 导出
pnpm install
pnpm content                             # 改过文章/正文渲染数据后执行（需要同级 Program2026、flutter 仓库）
pnpm test
pnpm exec tsc --noEmit
pnpm exec expo lint
pnpm exec expo export --platform web --output-dir dist
node scripts/serve-preview.mjs          # http://127.0.0.1:4174

# 2) 重新生成 Android 工程（需要 Android SDK + 本机环境见 README）
pnpm exec expo prebuild --platform android --no-install
# Gradle 使用的环境变量（JBR 25 启动 + JDK17 toolchain + SDK + CMake 3.31.6）：
#   JAVA_HOME=D:\AndroidStudio\jbr
#   ANDROID_HOME=D:\AndroidVirtualDevice
#   GRADLE_USER_HOME=D:\Gradle\gradle-home-rn
#   -Dorg.gradle.java.installations.paths=D:\Gradle\jdks\jdk-17.0.21.1+2
#   -Dorg.gradle.java.installations.auto-download=false
cd android
.\gradlew.bat '-Dorg.gradle.java.installations.paths=D:\Gradle\jdks\jdk-17.0.21.1+2' '-Dorg.gradle.java.installations.auto-download=false' assembleRelease --console=plain
# 注意：PowerShell 里两个 -D 参数必须各自加引号，否则会被拆成 "-Dorg .gradle..."，
# Gradle 会退回自动下载 JDK17 并卡住（2026-12-20 15:17 实际踩过；15:22 加引号后 1m47s 构建成功）。
```

> 构建产物 `release/` 与 `android-build-release.log` 被 `.gitignore` 忽略，不进仓库；APK 用文件卡片单独交付。文章内容包更新：`pnpm content`（见 README）。
