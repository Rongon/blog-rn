# 验证记录 · 博客RN

- **验证时间**：2026-12-19 23:49 — 2026-12-20 14:25（Asia/Shanghai）
- **范围**：Android release APK + Web 手机小窗预览（430×932）；iOS 本轮不构建、不验证。
- **内容口径**：版式 / 交互以已验收的 Flutter 端为准；只替换技术栈。文章、项目、关于文案来自 Web 同源内容包。

## 1. 自动化检查（最终代码，全部在 2026-12-20 14:15 重跑）

| 命令 | 结果 |
| --- | --- |
| `pnpm test` | **16 / 16 通过**，0 fail（约 0.9–1.3 s，两次复跑） |
| `pnpm exec tsc --noEmit` | **exit 0** |
| `pnpm exec expo lint` | **exit 0** |
| `pnpm exec expo export --platform web --output-dir dist` | **exit 0**，`dist/` 已更新到最终代码 |

单测覆盖：内容包 / 分类 / 标签 / 大小写不敏感搜索 / 正文搜索、分页、日期与素材映射、相对时间、`AppException` 文案与可重试标记、`displayNameOf`、`SseParser`、行切分、流式 UTF-8 解码（中文 + emoji）、
代码高亮（`syntax.test.ts`：语言别名归一、TypeScript / bash 分词不改原文、未知语言回退、`val_highlight` 浅 / 深色 token 映射）。

> `expo-doctor` 不在本仓库依赖里，这次没有执行（`pnpm exec` 会报 command not found）；静态质量门禁以上面的 test / tsc / lint 为准。

## 2. Web 预览走查（Chrome，430×932，DPR 1）

- 预览服务：`node scripts/serve-preview.mjs` → `http://127.0.0.1:4174`（单页导出 + SPA 回落）。
- 走查方式：Chrome CDP 操作真实 DOM + 截图；API 走生产 `https://www.nognor.com`，只做了读取和 AI 对话，没写入线下数据。
- 系统外观为深色，所以默认截图是深色主题；「我的」里切到浅色后验证了浅色 token 与持久化。
- 2026-12-20 14:15 复验 AI 代码块时，Chrome 窗口为 **430×677**（本机屏幕 1366×768，可用高度 720，放不下 932 高）；
  宽度仍是手机版 430，页面可在窗口内滚动。

| 验证项 | 实际结果 | 证据 |
| --- | --- | --- |
| 首页 | 大标语 → 题图 → 「最近写的」→「做过的项目」→ 「风景图片」九宫格；题图在 RNW 下比例正确渲染为 **430×215**，AI 悬浮球在各页右下 | `preview-home.png`、`preview-home-lower.png`、`preview-home-bottom.png` |
| 文章列表 | 9 篇、分类胶囊、标签、分页（8 篇/页 → 2 页）；顶部副标题为 `REACT NATIVE · VUE 3 · EDGEONE · POSTGRESQL` | `preview-articles.png`、`preview-articles-bottom.png`、`preview-articles-page2.png` |
| 搜索 + 标签联动 | 输入 `Lighthouse` → 共 3 篇，`Lighthouse 3` 标签同步高亮，出现「清除全部筛选」；清空恢复 9 篇 | `preview-articles-filtered.png` |
| 分类筛选 | 点「旅行」→ 共 1 篇（海岸线）；点「全部」恢复 | `preview-articles-travel.png` |
| 文章详情 | 封面 / 分类·日期·分钟 / 标题 / 摘要 / 标签 / 纯段落正文 / AI 球；页面可滚到底 | `preview-detail.png`、`preview-detail-bottom.png` |
| 评论（生产只读） | 未登录也能读到已有评论；显示「评论 1」、登录提示、GitHub 登录按钮与 `Rongon · xx 小时前 / 123` | `preview-detail-comments.png` |
| 未登录点评论登录 | 出现 `登录只支持 App。` 提示，不会跳转 | `preview-detail-login-notice.png` |
| 项目列表 / 项目详情 | 项目卡片与 `看细节 →`；详情页 title / 做了什么 / 技术栈 / 底部说明完整 | `preview-projects.png`、`preview-project-detail.png` |
| 关于 | 站点文案、履历条目、分隔线、AI 球均正常 | `preview-about.png` |
| 我的 | 未登录态、GitHub 登录按钮、外观 / 服务端 / 关于三段；点登录在 Web 显示 `登录只支持 App。` | `preview-mine.png`、`preview-mine-notice.png` |
| 深浅色 | 点一次系统→浅色（背景变纸白、文字变墨色，`localStorage['ui.theme_mode'] = light`），再点两次回到 `system` | `preview-mine-light.png` |
| AI 助手 | 空态文案居中；真实发送 `Say hello in one short sentence.` 得到流式回答 `你好，很高兴见到你！`，期间输入栏置灰/变「停止」；清空、返回后会话仍在 | `preview-ai-empty.png`、`preview-ai-streaming.png`、`preview-ai-reply.png` |
| **AI 代码块对齐 Flutter（14:15 复验）** | 发 `Write a short TypeScript hello world with one function.` → 回答代码块（14:15 复验时）有 `typescript` 语言胶囊（终端图标）、圆形复制按钮、语法着色；深 / 浅两套主题都测了颜色；点复制按钮后 `aria-label` 变「已复制」且显示对勾，约 2 秒后回到「复制代码」 | `preview-ai-highlight.png`（深）、`preview-ai-highlight-light.png`（浅）、`preview-ai-copied.png`（已复制） |

补充实测：

- 首页曾经在 RNW 上被撑成约 430×1750（`react-native-web` 的 Image 按源图比例展示，忽略 style 上的 `aspectRatio`）；改成外层 View 控比例 + 图片 100% 填充后 DOM 量为 **430×215**（见「当前状态」一节）。
- 搜索 / 标签 / 分类 / 清空 / 分页都直接操作了真实按钮，并读取页面文本中的 `共 N 篇` 核对。
- 浏览器里把标签 `旅行` + 搜索同时清掉时，`清除全部筛选` 能一次恢复。

## 3. Android 构建与最终 APK

- 生成方式：`pnpm exec expo prebuild --platform android --no-install`（CNG，`android/` 被 `.gitignore` 忽略），然后 Gradle `assembleRelease`。
- 构建环境：`JAVA_HOME=D:\AndroidStudio\jbr`（JetBrains Runtime 25.0.4.1）启动 Gradle；JDK 17 toolchain 用 `D:\Gradle\jdks\jdk-17.0.21.1+2`（Temurin，校验和与官方一致）；`GRADLE_USER_HOME=D:\Gradle\gradle-home-rn`；Android SDK `D:\AndroidVirtualDevice`；`android.cmakeVersion=3.31.6`。
- 重建耗时：AI 代码块修复后的最终一次增量重建 **5m 49s**（`644 actionable tasks: 74 executed, 570 up-to-date`，2026-12-20 14:25 完成）；此前 01:35 的构建是 `1m 1s`。日志 `android-build-release.log`（本地构建日志，不入库）。

### 最终产物

| 项 | 值 |
| --- | --- |
| 文件 | `release/blog-rn-1.0.0.apk`（= `android/app/build/outputs/apk/release/app-release.apk`） |
| 大小 | **112,920,095 bytes**（约 107.7 MB，比 01:35 构建多 403,424 bytes：JetBrainsMono 字体 + prismjs/Highlighter） |
| 生成时间 | 2026-12-20 14:25:17 +08 |
| SHA-256 | `d83e4c89bbb19715e6933380a142a93693ec7e3154b76f15ae9b3e273ab08fa1`（同 `release/SHA256SUMS.txt`） |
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
| 大小 | 82,217,791 bytes | 112,920,095 bytes（14:25 构建） |
| 权限 | `INTERNET` + `com.rongon.blog.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` | `INTERNET` + `com.rongon.blog.rn.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` |
| 签名 | debug 证书（自用） | debug 证书（自用） |

- 第一版 release 曾经带出 7 个库默认合并权限（`SYSTEM_ALERT_WINDOW`、`VIBRATE`、`ACCESS_NETWORK_STATE`、`READ/WRITE_EXTERNAL_STORAGE`、`USE_BIOMETRIC`、`USE_FINGERPRINT`）；已在 `app.json` 用 `android.blockedPermissions` 移除并重新 prebuild + 构建，最终 badging 只剩上面两条。
- 图标：`assets/images/icon.png` 等由 `scripts/make-icons.py` 生成（纸色底 + 墨蓝 React 原子），不是 Flutter 默认图标；Android 自适应图标背景 `#F6F2E9`，另有 monochrome 版本。
- scheme：`com.rongon.blog.rn://`，登录回调专属 `com.rongon.blog.rn://auth`。

## 4. Android 模拟器冒烟（AVD `blogdemo`，Android 17 / API 37，x86_64，1080×2400，density 420）

> **范围说明（2026-12-20 14:25）**：本节的模拟器实测与截图对应 **01:35 构建**（`b407d45f…`）。14:04 用户指出 AI 代码块缺语法高亮与圆形复制按钮后，只改了 JS 代码与字体资源，14:25 重新编出最终 APK（`d83e4c89…`，已做构建/签名/权限校验）；按用户 13:45 的要求**没有再次启动 Android 模拟器**，所以新 APK 的 Android 端 AI 代码块**没有重新跑模拟器验证**，该修复只在 Web 预览（430×677）浅 / 深主题下复验通过（见第 2 节与第 6 节）。其余页面的原生表现来自 01:35 构建，对应源码未改动。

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

- `GET https://www.nognor.com/api/comments?post=first-screen-30mb-to-1mb`（无 Authorization）→ **200**，`{ comments: [...] }`，其中 1 条 `Rongon` 的 `123`；`dark-mode-is-not-inverting` 当时返回空数组。说明评论列表公开可读；「评论需要先登录」只是未登录 UI 提示，不是列表 401。
- `GET /api/auth/me` 不带 token → 401（客户端把明确 401 视为会话过期）。
- `GET /api/auth/github/login?redirect_uri=com.rongon.blog.rn%3A%2F%2Fauth`（无 Cookie，2026-12-20 01:47）→ **302** 到 `https://github.com/login/oauth/authorize?...`，`Set-Cookie: p2026_oauth_state=...` 里的 `target` 解码后是 `com.rongon.blog.rn://auth`；同时 Flutter 的 `nognorapp://auth` 仍 302，非法 `evil://auth` 仍是 **400**。说明线上白名单已经包含 RN，且没有破坏 Flutter。
- 生产 AI：Web 预览发 1 次、模拟器原生发 3 次，均收到真实流式文本（中文、emoji、JS 代码块都正常渲染）；未触发/未验证限流或错误场景。
- 文章内容包：9 篇（技术 8 / 旅行 1）、15 个标签、41 张图片（5.3 MB）；首页与文章标题取当前 `content.json`（例如最新是 2026-10-19《首屏 29 MB → 1.3 MB》，不是 Flutter 旧截图里的旧文章）。

## 6. 撞过的坑与当前状态

| 问题 | 现象 | 处理 | 现在状态（验证时间 / 方式） |
| --- | --- | --- | --- |
| 首页题图比例 | RNW 把题图渲染为 430×1750，挤掉「最近写的」 | 外层 View 设 `aspectRatio: 2`，Image 填满 100%，不把比例放 Image 上 | **已解决**；2026-12-20 01:33 Web 预览 DOM 实测题图 430×215，`preview-home.png` 正常 |
| AI 代码块缺颜色与复制交互 | RN 初版 AI 代码块是纯墨色文本 + 文字「复制代码」，没有 Flutter 的语法颜色、语言胶囊图标、圆形复制按钮和 2 秒「已复制」态；用户 14:04 指出 | RN 新增 `src/lib/syntax.ts`（prismjs 分词 + `val_highlight` 浅/深色板）与 `JetBrainsMono` 字体，重写 `markdown.tsx` 的 `CodeBlock` 照 Flutter `code_field.dart` 布局；流式期间不高亮、结束后着色（同 Flutter `highlightWhileStreaming: false`） | **已修复**；2026-12-20 14:15 Web 预览浅 / 深主题真实 AI 输出复验通过（`preview-ai-highlight.png`、`preview-ai-highlight-light.png`、`preview-ai-copied.png`）；`pnpm test` **16/16**、tsc / lint / expo export 均 exit 0 |
| AI 页键盘遮挡 | Android 软键盘盖住输入框与发送按钮 | `KeyboardAvoidingView`：非 Web 用 `padding`；Android 额外 `keyboardVerticalOffset = insets.bottom` | **已解决**；2026-12-20 01:36 的 01:35 构建在模拟器实测输入框下沿 1517 < 键盘顶 1520，截图 `emu-ai-keyboard.png`、`emu-ai-reply.png`；14:25 新 APK 未重跑模拟器 |
| Android 多余权限 | 第一版 APK 多出 7 个库合并权限 | `app.json` 的 `blockedPermissions` + prebuild | **已解决**；2026-12-20 01:35 及 14:25 两次 APK `aapt2 dump badging` 都只剩 Internet + 动态接收器（本文第 3 节） |
| CMake/Ninja 死循环 | `react-native-screens`、`react-native-worklets` 卡在 `manifest 'build.ninja' still dirty / Re-running CMake` | `expo-build-properties` 固定 `android.cmakeVersion: 3.31.6`，sdkmanager 装 `cmake;3.31.6`（Ninja 1.12.1） | **已解决**；2026-12-20 01:12 全量构建、01:24 / 01:35 / 14:25 三次增量构建都 `BUILD SUCCESSFUL`；日志确认 `[ExpoRootProject] Overriding CMake version: 3.31.6` |
| 原生 JDK 工具链 | 本机 `D:\JAVA\JDK\jdk-17` 的 java.exe 写盘 AccessDenied；Gradle 自动下载 JDK17 toolchain 卡 0 字节 | Gradle 用 Android Studio JBR 25 启动；JDK17 从 TUNA 镜像下 Temurin 17.0.21.1+2 校验后本地指定路径 | **已解决**；最终构建成功，工具链路径见 README / 第 3 节 |
| Gradle 下载慢 | 官方源 35–50 KB/s，wrapper 压缩包停住 | 华为云镜像下同文件，SHA-256 与官方 `services.gradle.org` `.sha256` 一致，放入 `gradle-9.4.1-bin` 哈希目录 | **已解决**；Gradle 9.4.1 正常启动，累计四次成功构建（含 14:25 最终构建） |
| 模拟器冷启动 ANR | 第一次启动时弹 `System UI isn't responding`（仅系统 UI） | 点 Wait；之后重启模拟器不再出现 | **观察项**；2026-12-20 01:27 出现一次，01:26–01:42 的应用操作均正常；非 App 崩溃 |

## 7. 未验证 / 留给真机验收

1. **真实 GitHub 登录全链路**：模拟器 Chrome 首次启动停在欢迎页，没有到 GitHub 授权页；因此没有验证真 code 的换 token、SecureStore 写入、`/api/auth/me` 启动恢复、登录后的头像/昵称。
2. **登录后发评论、乐观更新、失败回滚、删除确认、退出登录**：代码与接口已接好，但模拟器未完成登录，这些写操作**未在设备/预览上端到端跑过**；生产评论数据没有被本次验证写入或删除。
3. **真机外观与性能**：只在 x86_64 软件模拟的 API 37 模拟器上跑过；真机安装、不同 Android 版本/字体缩放/深色模式跟随系统未验证。
4. **iOS**：按本轮范围未构建、未验证。
5. **`expo-doctor`**：未安装，未跑。
6. 模拟器安装的是 debug 证书签名的 release；不能作为上架包。
7. **14:25 新 APK 的 Android 端 AI 代码块渲染**：按用户要求没有重新开模拟器，只用 `aapt2` / `apksigner` 校验了最终 APK 的构建、权限与签名；新的语法着色 / 胶囊 / 复制按钮已在 Web 预览真实验证，真机上的显示需要用户验收。

真机建议验收顺序：安装 `release/blog-rn-1.0.0.apk` → 我的 → 用 GitHub 登录（浏览器里授权）→ 回跳后看头像/昵称 → 进任意文章底部发评论 → 删除自己刚发的评论 → 退出 → 再登录一次验证 SecureStore 恢复 → 打开 AI 输入框确认键盘不遮挡。

## 8. 截图索引（均在 `docs/`）

**Web 预览（24 张）**：`preview-home.png`、`preview-home-lower.png`、`preview-home-bottom.png`、`preview-articles.png`、`preview-articles-filtered.png`、`preview-articles-travel.png`、`preview-articles-bottom.png`、`preview-articles-page2.png`、`preview-detail.png`、`preview-detail-bottom.png`、`preview-detail-comments.png`、`preview-detail-login-notice.png`、`preview-projects.png`、`preview-project-detail.png`、`preview-about.png`、`preview-mine.png`、`preview-mine-light.png`、`preview-mine-notice.png`、`preview-ai-empty.png`、`preview-ai-streaming.png`、`preview-ai-reply.png`、`preview-ai-highlight.png`（14:15 深色）、`preview-ai-highlight-light.png`（14:15 浅色）、`preview-ai-copied.png`（14:15 已复制态）

**Android 模拟器（16 张，x86_64 API 37，均为 01:35 构建）**：`emu-home.png`、`emu-articles.png`、`emu-articles-search.png`、`emu-detail.png`、`emu-detail-comments.png`、`emu-ai-empty.png`、`emu-ai-keyboard.png`、`emu-ai-reply.png`、`emu-ai-code.png`、`emu-ai-copied.png`、`emu-mine.png`、`emu-mine-dark.png`、`emu-projects.png`、`emu-project-detail.png`、`emu-about.png`、`emu-auth-probe.png`

## 9. 复现命令

```powershell
# 1) 静态检查 + Web 导出
pnpm install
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
android\gradlew.bat -p android assembleRelease --console=plain
```

> 构建产物 `release/` 与 `android-build-release.log` 被 `.gitignore` 忽略，不进仓库；APK 用文件卡片单独交付。文章内容包更新：`pnpm content`（见 README）。
