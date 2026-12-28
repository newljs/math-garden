# 数学保卫战 6.0 · 小米平板 7 安卓版

[下载 APK](../dist/MathGarden-Pad7-v6.0.apk) · [30 关一览](../README.md#30-关一览) · [简版安装说明](../dist/安装说明.txt)

- 应用名「数学保卫战」，包名 `com.mathgarden.pad`，版本 6.0.0（versionCode 6）。
- 支持 Android 8.0（API 26）及以上，面向小米平板 7 的 3200 × 2136 横屏设计。应用内置所有游戏资源，不需要联网权限。
- **升级请保留原应用，直接覆盖安装。** 本项目 3.0、4.0、5.0 的存档沿用原包名、签名、WebView 本地域名和存档键 `orchard-defense-v1`。卸载应用或清除应用数据会删除记录。

![数学大冒险营地](../docs/v6/camp.jpg)

## 安装到小米平板 7

### 从文件管理安装

1. 将 `MathGarden-Pad7-v6.0.apk` 拷到平板的「下载」目录。
2. 在「文件管理」中点开 APK，核对文件和应用名。首次安装按系统提示选择「安装」，已有本项目旧版选择「更新」。
3. 从桌面打开「数学保卫战」。首次进入全屏时，如出现系统提示，点「知道了」即可。

若提示签名冲突，请停止安装并核对原应用和新版 APK 的来源。保留旧应用，避免丢失存档。

### 通过 USB 安装

平板开启 USB 调试和 USB 安装并连接电脑，确认信任当前电脑后，在项目根目录执行以下命令。

```powershell
adb devices
adb install -r .\dist\MathGarden-Pad7-v6.0.apk
```

## 横屏触控与存档

- **数学大冒险**　点地图角色直接开始任务，或点上方木牌选择关卡。苹果岛依次引水开花、装船、点亮灯塔。点筐再点船或直接拖放，点船上的筐可取回。火车关点圆形道岔切换轨道，再点「发车」。
- **秘境**　同一座岛的三关各得至少一星，点地图上的「隐藏关」→「进入秘境」。每岛首次完成秘境额外获得 12 金币。
- **领队与提示**　点营地「植物进化」选领队。含解谜等任务的关卡通关时，向导植物得 2 点经验，若领队不同则另得 1 点。4 点经验进化，12 点觉醒，分别能为每关提供一次或两次免费任务提示。普通提示每次少一星，通关至少一星。「撤销」和任务面板的「重来」不扣星，也不清除提示记录。
- **经典路线**　点上方木牌 →「经典路线」→ 选择关卡，可玩原有的布阵、推理、奇遇和首领战。点「新冒险」切回。两条路线共享同一位置的最高星级，旧版星级继续计入秘境解锁。
- **守园**　点植物卡再点空位，或直接拖放。点已种植物可收回。「提示」看思路，「重排」收回尚未守住的路上的卡。每守住一波，每张上阵卡给对应植物 1 点经验。领队技和植物技能每波各可用一次。
- **其他模式**　「益智乐园」有 20 款小游戏，可独立选难度。「随机远征」从营地帆船进入，每岛四站，第一、三站后可选强化。选择第一站后自动保存。
- **返回键**　从屏幕边缘内滑或点系统返回键。优先关闭可关闭的弹窗，自由挑战回乐园，主线回营地。再点「继续冒险」可接着玩。已在营地时，2.5 秒内连续返回两次退出。
- **记录**　星级、金币、植物经验、伙伴等级、学习记录、远征进度和音效偏好保存在当前应用。未完成的主线对局仅在本次运行中保留。应用和网页版各自存档。

| 引水开花 | 火车调度 | 甜品店 |
|---|---|---|
| ![水渠](../docs/v6/canal.jpg) | ![道岔](../docs/v6/rail.jpg) | ![订单](../docs/v6/shop.jpg) |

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

| 经典路线的奇遇 | 真假宝箱 | 天平寻宝（自由挑战） |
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
- 根目录的 `index.html`、`src/`、`assets/` 提供游戏内容。

## 修改网页后重新打包

网页版是唯一内容源。改完根目录的 `index.html`、`src/` 或 `assets/` 后，先同步再打包：

```powershell
Set-Location D:\demo\AI\math-garden
node android\tools\sync-web.cjs

$env:JAVA_HOME = 'D:\Programs\Android\Android Studio\jbr'
$env:ANDROID_HOME = 'D:\Android\Sdk'
Set-Location android
D:\Android\gradle-dist\gradle-8.9\bin\gradle.bat --no-daemon assembleRelease
Copy-Item app\build\outputs\apk\release\app-release.apk ..\dist\MathGarden-Pad7-v6.0.apk -Force
```

- `sync-web.cjs` 会清空并重建 `android/app/src/main/assets/www`，脚本找不到注入位置时会报错。打包前请核对同步日志，确认没有跳过引用文件。
- 只改 `pad-web/pad.css` 或 `pad.js` 也要重新执行同步。
- 也可以直接用 Wrapper：`.\gradlew.bat assembleRelease`。首次会从 `services.gradle.org` 下载 Gradle 8.9；本机已解压在 `D:\Android\gradle-dist\gradle-8.9`，所以上面用了本地路径。
- 构建环境：Android Gradle Plugin 8.7.3 + Gradle 8.9 + JDK 17 及以上（本机用 Android Studio 自带的 JBR 21）+ Android SDK Platform 35、Build-Tools 35.0.0。应用代码没有第三方依赖，Gradle 只需拉取 AGP 构建插件。
- 调试：`assembleDebug` 生成 `app-debug.apk`，自动开启 WebView 远程调试（`chrome://inspect` 或 `adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>`）。Release 包在创建 WebView 之前显式关闭远程调试。

## 签名与升级

- 签名密钥：`keystore/math-garden-pad.jks`，别名 `mathgarden`，RSA 2048，PKCS12，有效期约 30 年；密码在 `keystore.properties`（也可用同名环境变量 `storeFile`、`storePassword`、`keyAlias`、`keyPassword` 覆盖）。
- 这是给本机自用打包的本地演示密钥，不在应用商店上架。**请保留 `keystore/` 和 `keystore.properties`**：以后发布新版本必须用同一个密钥签名，才能直接覆盖安装并保留存档；换了密钥需要先卸载旧版，存档会丢。
- 可用 Android SDK Build Tools 的 `apksigner verify --print-certs` 分别查看新版和旧版 APK 的签名证书，核对证书摘要是否一致。

## 历史版本测试记录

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

> 上述内容为旧版本的模拟器记录。模拟器的渲染性能与实机可能不同。

## 常见问题

- **安装时出现风险提示怎么办？** 请核对 APK 来源和签名，无法确认时先保留现有应用。
- **想先看网页版**：根目录 `index.html` 保持不变，直接双击即可；两边的存档互不相通。
- **需要横竖屏都锁定吗**：默认只锁横屏。如果把平板放进竖屏支架，游戏不会竖过来；这是为了 3:2 平板的手持体验做的选择。需要竖屏可把 `AndroidManifest.xml` 的 `screenOrientation` 改成 `sensor`，竖屏布局原版已经支持。
- **卸载重装后存档没了**：卸载或清除应用数据会连 WebView 的本地存储一起删除，属正常现象。
