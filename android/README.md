# 数学保卫战 · 安卓平板版（小米平板 7）

把网页版完整封装成离线 Android 应用：横屏全屏、触屏操作、本地存档、没有广告和联网权限。游戏内容与网页版一致，仍由根目录的 HTML/CSS/JS 提供，安卓层只负责承载、全屏、返回键和触屏细节。

- 安装包：[`dist/MathGarden-Pad7-v5.0.apk`](../dist/MathGarden-Pad7-v5.0.apk)（约 5.6 MiB）
- 应用名：数学保卫战　包名：`com.mathgarden.pad`　版本：5.0.0（versionCode 5）
- 支持：Android 8.0（API 26）及以上，无原生库，平板 / 手机通用
- 适配目标：小米平板 7（11.2 英寸，3200 × 2136，3:2，144 Hz，HyperOS 2 / Android 15）

![智慧游乐岛](../docs/v5/arcade.jpg)

## 安装到小米平板 7

已安装本项目 3.0 或 4.0 时请保留旧应用，直接覆盖安装。5.0 沿用原包名、签名、WebView 本地域名和存档键。卸载会清除本地记录。

### 方式一：USB 调试安装（推荐）

1. 平板打开「设置 → 关于本机」，连续点「OS 版本」开启开发者选项；在「设置 → 更多设置 → 开发者选项」里打开「USB 调试」和「USB 安装」。
2. 用数据线连接电脑，在平板上允许这台电脑调试。
3. 在电脑上执行：

```powershell
adb devices
adb install -r D:\demo\AI\math-garden\dist\MathGarden-Pad7-v5.0.apk
```

### 方式二：拷贝 APK 到平板安装

1. 把 `MathGarden-Pad7-v5.0.apk` 拷到平板的「下载」目录（数据线或网盘下载都可以）。
2. 在「文件管理」里点开 APK，按提示允许「安装未知应用」。HyperOS 可能弹出安全检测或纯净模式提示，选择「继续安装 / 仍要安装」；如果被纯净模式拦住，按提示临时关闭后再装。
3. 安装完成后桌面出现「数学保卫战」图标（绿底金边盾牌，里面有 + 和 ×），点开即玩。

> 首次进入全屏时，Android 可能弹一次系统提示「Viewing full screen / 全屏查看」，点「知道了 / Got it」后就不再出现。也可以用 `adb shell settings put secure immersive_mode_confirmations confirmed` 预先跳过。

## 触屏怎么玩

- **益智乐园**　左上角星星查看分区勋章，右上角进入每日挑战和数织图鉴。底部可切换难度，同屏的「双人对决」每局交换先手。
- **触屏小游戏**　篱笆可点选格子、拖动角标或使用加减按钮。七巧花园支持拖放和点放，仓鼠搬家可滑动或点格移动。蜜蜂编程可单步执行，果汁调配师按整勺增减，宝石密码可点选宝石取回。

- **多解布阵**　首次教学后进入 1-2。点小屋旁的「多解布阵」切换提示方向。出击前只用基础牌找齐两种打法，额外得 5 金币。
- **植物进化**　营地选领队，4 点经验进化，12 点觉醒。左上角「领队技」和「植物技能」各有一次使用机会。
- **随机远征**　营地点帆船，选第一站开始保存。每岛四站，第一站与第三站后可选强化。可随时回营地，再点「继续远征」。

- **点选种植**：先点下方植物卡，再点某一路的空位；也可以按住植物卡直接拖到某一路。
- **收回植物**：点已经种下的植物。安卓版在每个可收回的植物右上角常驻一个红色 **×** 提示（电脑上要鼠标悬停才出现）。
- **查看算式 / 提示 / 重排 / 出击**：与网页版一致。点怪兽或闪电可看算式；左上「提示」看思路，「重排」收回尚未守住的路。
- **返回**：全面屏手势从屏幕边缘向内滑（或三键导航的返回键）：
  1. 有弹窗时，先关闭弹窗（答题、开箱、结算、选路等必须完成的弹窗不会被跳过）；
  2. 自由挑战返回益智乐园，主线战斗或奇遇回营地，未完成的主线可点「继续冒险」；
  3. 已在地图营地时，第一次提示「再按一次返回键退出」，2.5 秒内再按一次才退出应用。
- **存档**：星星、金币、植物与伙伴等级、错题、练习记录、音效开关都保存在应用自己的本地存储里，关掉应用或重启平板不会丢。卸载应用或在系统设置里「清除数据」会清空存档。
- **声音**：右上角喇叭按钮开关音效；音量用平板的媒体音量键。首次点击后才出声是正常现象。

![多解布阵](../docs/v4/dual.jpg)

## 为小米平板 7 做的适配

| 项目 | 处理 |
|---|---|
| 屏幕比例 | 原版舞台是 120 × 78 的固定比例，用 `vw/dvh` 等比缩放。在 3:2 横屏下（按 440 dpi 计算，逻辑视口 1164 × 777 dp），舞台居中占 1117 × 726 dp，上下左右留出草地背景，不拉伸、不裁切。 |
| 横屏 | 清单锁定 `sensorLandscape`，横持两个方向都行；声明 `configChanges`，翻转 180° 不会重载页面。分屏 / 自由窗口改变尺寸时，横竖两套 CSS 布局自动切换。 |
| 全屏 | 沉浸式隐藏状态栏和导航栏（粘性，边缘滑动可临时呼出），内容延伸进挖孔区域；重新获得焦点后自动恢复隐藏。 |
| 触屏手感 | 新增 `pad.css`：去掉触摸设备上粘滞的 `:hover` 位移；保留按压回弹；已种植物常驻 × 收回标识；禁用长按菜单、拖拽图标、文字选择、双击与双指缩放。 |
| 面板与滚动 | 禁用 WebView 自带缩放，并把文字缩放固定为 100%，不受系统字体大小影响；弹窗与学习手册的内层滚动区都使用原生触摸滚动，单指即可滑动。 |
| 游戏节奏 | 全程 `FLAG_KEEP_SCREEN_ON`，布阵思考时屏幕不会自动熄灭。本来就没有倒计时。 |
| 返回键 | 原生 `onBackPressed` 调页面里的 `window.GardenBack()`，按「关弹窗 → 回营地 → 二次确认退出」处理；`enableOnBackInvokedCallback=false` 保证手势返回走同一入口。 |
| 深色模式 | 应用固定浅色主题并关闭 `forceDarkAllowed`，HyperOS 开深色模式也不会把游戏画面反色。 |
| 离线与权限 | 清单里没有任何 `uses-permission`。不申请网络、存储、定位权限，断网、飞行模式照常玩。 |
| 启动 | 启动窗口使用游戏草地绿 `#7CBB41` 和自适应图标，Android 12+ 显示系统启动画面；无白屏闪烁。 |

| 益智乐园 | 森林谜案 |
|---|---|
| ![益智乐园](../docs/v5/zone.jpg) | ![森林谜案](../docs/android/quiz.jpg) |

| 奇遇路线 | 真假宝箱 | 天平寻宝（自由挑战） |
|---|---|---|
| ![选路](../docs/android/routes.jpg) | ![真假宝箱](../docs/android/chests.jpg) | ![天平寻宝](../docs/android/playground.jpg) |

## 工程结构

```
android/
├─ app/
│  ├─ build.gradle                  应用模块：compileSdk 35 / minSdk 26 / targetSdk 35
│  └─ src/main/
│     ├─ AndroidManifest.xml        横屏、无权限、配置变更不重建
│     ├─ java/com/mathgarden/pad/
│     │  └─ MainActivity.java       WebView 宿主、本地资源服务、全屏、返回键
│     ├─ assets/www/                由同步脚本生成，勿手改（index.html、src/、assets/）
│     └─ res/                       自适应图标、启动主题、字符串
├─ pad-web/
│  ├─ pad.css                       触屏适配层（最后加载）
│  └─ pad.js                        返回键桥、长按/手势防护、错误日志
├─ tools/sync-web.cjs               根目录网页 → assets/www 的同步与注入脚本
├─ keystore/math-garden-pad.jks     本地签名密钥（升级安装需同一密钥）
├─ keystore.properties              签名配置（可用环境变量覆盖）
├─ gradlew / gradlew.bat            Gradle Wrapper 8.9
└─ README.md
```

### 它是怎么工作的

- `MainActivity` 用系统 `WebView` 加载 `https://pad.mathgarden.local/index.html`，这个域名并不存在；`shouldInterceptRequest` 把所有请求映射到 `assets/www` 里读取。这样 `localStorage`、`<dialog>`、Web Audio 都按正常 HTTPS 页面工作，同时完全不经过网络，也不需要 `INTERNET` 权限。
- `shouldOverrideUrlLoading` 拦截一切离开本地域名的跳转；`shouldInterceptRequest` 拒绝含 `..` 的路径；`setAllowFileAccess(false)` 不开 `file://`。
- 同步脚本（`tools/sync-web.cjs`）在拷贝网页时额外做两处调整：
  - `index.html`：加上 `pad-app` 类，追加 `pad.css`（放在所有 CSS 之后）和 `pad.js`（放在 `game.js` 之后）；
  - `src/journal.js`：把「数据仅保存在本浏览器」改成「数据仅保存在本设备」。
- 根目录的 `index.html`、`src/`、`assets/` 是 5.0 唯一的网页版内容源。

## 修改网页后重新打包

网页版是唯一内容源。改完根目录的 `index.html`、`src/` 或 `assets/` 后，先同步再打包：

```powershell
cd D:\demo\AI\math-garden
node android\tools\sync-web.cjs

$env:JAVA_HOME = 'D:\Programs\Android\Android Studio\jbr'
$env:ANDROID_HOME = 'D:\Android\Sdk'
cd android
D:\Android\gradle-dist\gradle-8.9\bin\gradle.bat --no-daemon assembleRelease
Copy-Item app\build\outputs\apk\release\app-release.apk ..\dist\MathGarden-Pad7-v5.0.apk -Force
```

- `sync-web.cjs` 会清空并重建 `android/app/src/main/assets/www`，注入失败（找不到锚点）会直接报错退出。
- 只改 `pad-web/pad.css` 或 `pad.js` 也要重新执行同步。
- 也可以直接用 Wrapper：`.\gradlew.bat assembleRelease`。首次会从 `services.gradle.org` 下载 Gradle 8.9；本机已解压在 `D:\Android\gradle-dist\gradle-8.9`，所以上面用了本地路径。
- 构建环境：Android Gradle Plugin 8.7.3 + Gradle 8.9 + JDK 17 及以上（本机用 Android Studio 自带的 JBR 21）+ Android SDK Platform 35、Build-Tools 35.0.0。应用代码没有第三方依赖，Gradle 只需拉取 AGP 构建插件。
- 调试：`assembleDebug` 生成 `app-debug.apk`，自动开启 WebView 远程调试（`chrome://inspect` 或 `adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>`）。Release 包在创建 WebView 之前显式关闭远程调试。

## 签名与升级

- 签名密钥：`keystore/math-garden-pad.jks`，别名 `mathgarden`，RSA 2048，PKCS12，有效期约 30 年；密码在 `keystore.properties`（也可用同名环境变量 `storeFile`、`storePassword`、`keyAlias`、`keyPassword` 覆盖）。
- 这是给本机自用打包的本地演示密钥，不在应用商店上架。**请保留 `keystore/` 和 `keystore.properties`**：以后发布新版本必须用同一个密钥签名，才能直接覆盖安装并保留存档；换了密钥需要先卸载旧版，存档会丢。
- 当前 APK 使用 v2 签名方案，`apksigner verify` 通过。

## 测试记录

### 5.0

- 在小米平板 7 参数的 Android 15 模拟器上，从本项目 4.0 覆盖安装到 5.0。升级前设置的三年级下册和音效关闭状态已保留。横屏可看到全部 20 个入口。实际拖动篱笆围出 3×3 花圃，使用 12 段篱笆，完成后获得 3 星、6 金币和 1 点伙伴经验。
- 通过 `apksigner verify` 校验，安装包与 4.0 使用同一签名证书。测试未使用小米平板 7 真机。
- 用本地 Chromium 的触屏模式测试网页版和平板资源，覆盖六款新游戏通关、原题复盘、双人对决、火柴多解、数织图鉴、数独、星级存档、主线与随机远征。见 [项目测试说明](../README.md#文件与校验)。
- [模拟器拖动篱笆后](../docs/v5/pad-drag.jpg) · [模拟器结算](../docs/v5/pad-finish.jpg) · [竖屏网页](../docs/v5/port.jpg)

### 4.0 历史验证

- 在小米平板 7 参数的 Android 15 模拟器中使用 `adb install -r` 从 3.0 覆盖至 4.0，确认学期选择保留，营地和远征航线正常显示。在远征中放牌后强制停止应用，重新打开并点「继续远征」，原手牌及已放置的植物正确恢复。尚未在物理平板上验证。
- 在 Chromium 中对同步后的平板网页执行了触屏流程测试，覆盖主线暂停、双解奖励、五位领队的技能、远征选路、过岛、刷新恢复、升级和逆风侦察。见 [网页端验证说明](../README.md#文件与校验)。
- [新版营地](../docs/v4/camp.jpg) · [植物进化](../docs/v4/evolution.jpg) · [航线选择](../docs/v4/atlas.jpg) · [强化三选一](../docs/v4/boons.jpg)

### 3.0 历史验证

在 Android 15（API 35）模拟器上按小米平板 7 的屏幕参数验证，**尚未在小米平板 7 真机上实测**：

- 模拟器：3200 × 2136、440 dpi、横屏、Android 15 AOSP x86_64、系统 WebView 124.0.6367.219。
- 页面实测：CSS 视口 1164 × 777，DPR 2.75，根字号 9.312 px，舞台 1117.4 × 726.3 px 居中；`(hover: none)` 命中。
- 验证过的流程：
  - 全新安装启动、营地显示、启动器图标与中文应用名；
  - 「开始冒险」→ 选卡种植 → 触摸拖放（×2 拖到中路）→ 三路命中 → 出击 → 森林谜案；
  - 答错一次出线索并锁定错误项 → 答对得护盾与解析 → 选路弹窗（不可跳过）→ 真假宝箱奇遇；
  - 益智乐园九宫格 → 天平寻宝自由挑战 → 点橡果入盘；
  - 返回键：关闭弹窗、答题中不误退、奇遇回营地并保留进度、继续冒险恢复、自由挑战回乐园、营地第一次返回不退出、第二次返回退出；手势导航下从屏幕边缘内滑同样生效；
  - 结束进程后重新打开，金币、错题、答题轮次等存档仍在；
  - 学习手册内层滚动区可单指滑动；返回键可以关闭弹窗。
- 原版测试仍全部通过：`node tests/check.cjs`、`generator.cjs`、`islands.cjs`、`workshop.cjs`、`voyage.cjs`。
- 用 `aapt2 dump badging` 确认安装包没有 `uses-permission` 条目，应用名「数学保卫战」，`minSdkVersion 26`，`targetSdkVersion 35`。

> 说明：模拟器使用软件渲染（SwiftShader），拖动和截图有明显延迟，不代表真机性能；小米平板 7 的骁龙 7+ Gen 3 硬件加速 WebView 会流畅得多。真机上如遇到显示比例、挖孔遮挡或 HyperOS 安装拦截等具体问题，把截图或现象发回来即可针对性调整。

## 常见问题

- **安装提示「应用未上架 / 存在风险」**：这是侧载 APK 的系统提示，本应用没有联网权限，继续安装即可。
- **想先看网页版**：根目录 `index.html` 保持不变，直接双击即可；两边的存档互不相通。
- **需要横竖屏都锁定吗**：默认只锁横屏。如果把平板放进竖屏支架，游戏不会竖过来；这是为了 3:2 平板的手持体验做的选择。需要竖屏可把 `AndroidManifest.xml` 的 `screenOrientation` 改成 `sensor`，竖屏布局原版已经支持。
- **卸载重装后存档没了**：卸载或清除应用数据会连 WebView 的本地存储一起删除，属正常现象。
