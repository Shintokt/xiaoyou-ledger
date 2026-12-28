# 狸小财 🐱

<img src="branding/icon-1024.png" width="132" align="right" alt="狸小财招财猫图标">

参考「柚子记账」小程序的记账体验做的**手机端记账应用**：一套纯静态网页（PWA），同时打包成**安卓 APK**。招财猫图标寓意「招财进宝、管好小财」，无广告、免登录、**数据只保存在本机**。

- 🌐 **网页版在线使用**：[https://shintokt.github.io/xiaoyou-ledger/](https://shintokt.github.io/xiaoyou-ledger/)（手机浏览器打开后可「添加到主屏幕」）
- 📦 **安卓 APK 下载**：[GitHub Releases · 狸小财 Android v1.2.0](https://github.com/Shintokt/xiaoyou-ledger/releases/tag/android-v1.2.0)（文件 `lixiaocai-v1.2.0.apk`，约 5.3 MB，离线可用）

| 明细 | 记一笔 | 统计（图表） | 统计（日历） |
| --- | --- | --- | --- |
| ![明细](docs/screenshots/detail.png) | ![记一笔](docs/screenshots/record.png) | ![统计](docs/screenshots/stats.png) | ![日历](docs/screenshots/calendar.png) |

[我的](docs/screenshots/me.png) · 支持浅色 / 深色 / 跟随系统（`docs/screenshots/detail-dark.png`、`docs/screenshots/calendar-dark.png`）。

## 功能

- **3 秒记一笔**：自定义数字键盘、支出/收入切换、分类图标网格、备注、日期选择、保存 / 再记一笔
- **明细**：按月查看、按日期分组、当日收支小计、搜索（备注 / 分类 / 金额）、全部 / 支出 / 收入筛选
- **统计**：两个视图随时切换
  - **图表概览**：月度总览（总额、日均、笔数）、分类占比环形图、分类排行榜、近 6 个月趋势柱状图
  - **日历账单**：月历上每天的格子里显示当天支出（切到「收入」则显示收入）金额；点任意一天，下方列出当天每一笔明细，再点单笔可看详情 / 编辑；今天有圆环标记，未来日期置灰
- **多账本**：个人生活、旅行、家庭、宠物、装修、AA、健身……可自定义名称和图标，各账本账单与预算独立
- **分类管理**：支出 16 类 + 收入 7 类预设，可新增 / 编辑（图标、名称、颜色）/ 删除；删除后账单自动归到「其他」
- **预算**：每月总预算 + 分类预算，明细页显示进度条，记账超支时弹出提醒
- **回收站**：删除的账单可恢复或彻底删除
- **备份与导出**：JSON 全量备份 / 导入（合并或覆盖）、CSV 明细导出（带 BOM，Excel 打开不乱码）；安卓 App 内导出会调起系统分享面板，可保存到文件或发给微信文件传输助手
- **其他**：账单详情 / 编辑、浅色 / 深色 / 跟随系统、本地存储占用查看

## 安卓 APK 安装（个人自用）

1. 在电脑上已经放好一份：`D:\a_items\狸小财-v1.2.0.apk`（SHA-256：`e8f59f180b88ae1c64787bac46209b810131356cea274bab6c970f231fd967ac`）。也可以从 [Releases](https://github.com/Shintokt/xiaoyou-ledger/releases/tag/android-v1.2.0) 下载。
2. 把 APK 发到手机（微信「文件传输助手」、QQ、USB 数据线均可），在手机上点开安装；如果系统提示「未知来源应用」，允许安装即可。
3. 应用信息：名称 **狸小财**，包名 `com.shintokt.lixiaocai`，版本 1.2.0，最低支持 Android 8.0（API 26），**完全离线运行、不请求网络**。
4. 数据保存在 App 内部的本地存储里（和手机浏览器里的数据互相独立）。换手机 / 卸载前请到「我的 → 备份与导出 → 导出 JSON 备份」，通过系统的分享面板保存或发走；新设备上「导入备份文件」即可恢复。
5. 后续发新版时，只要用同一个签名密钥（见下文）构建，新 APK 可直接**覆盖安装**，数据不丢。

## 网页版

```bash
node server.js        # 本地预览 http://localhost:8080
python -m http.server 8080   # 或用任意静态服务器
```

项目全部使用相对路径，部署在 GitHub Pages 仓库根目录即可；全部数据保存在浏览器 `localStorage`（键名 `xiaoyou_ledger_v1`，沿用旧版键名以兼容已有数据），不会上传到任何服务器；金额统一按「分」存为整数，避免浮点误差。

## 安卓工程与云端构建（本机不需要装 JDK / Android SDK）

```
android-app/                 Capacitor 9 安卓壳工程
  capacitor.config.json      appId=com.shintokt.lixiaocai、appName=狸小财、webDir=www
  native-entry.js            打包 & 注册 Capacitor Filesystem / Share 插件 → www/js/capacitor-plugins.js
  scripts/sync-www.js        构建前把仓库根目录的网页资源复制进 www 并注入插件脚本
  android/                   Android 工程（Gradle 9.8 / AGP 9.4 / compileSdk 37），图标、启动图、名称已定制
.github/workflows/android.yml       推送到 main 时在 GitHub 云端编译 release APK 并发布 GitHub Release
.github/workflows/gen-keystore.yml  一次性生成签名密钥的辅助工作流（已执行过，可忽略）
branding/                    招财猫图标 SVG 源文件与 1024 PNG
```

构建在 GitHub Actions（`ubuntu-latest`，Node 24 + JDK 21 + Android SDK platform 37）上完成，签名密钥保存在仓库 Secrets：`ANDROID_KEYSTORE_BASE64`、`KEYSTORE_PASSWORD`、`KEY_PASSWORD`、`KEY_ALIAS`。密钥另有一份本地备份在 `D:\a_items\android-signing`（**请勿公开**；丢失后只能卸载重装并重新导入备份）。

**发新版步骤**：修改以下版本号并确保一致 —— `js/app.js` 的 `APP_VERSION`、`package.json`、`android-app/package.json`、`android-app/android/app/build.gradle` 的 `versionName`（每次递增 `versionCode`）、`.github/workflows/android.yml` 的 `APP_VERSION`；改动了静态资源时把 `sw.js` 的 `CACHE_NAME` 版本号 +1 → 提交并 push 到 `main`，Actions 会自动构建并把 APK 发布到对应 tag 的 Release。

## 自定义主题

目前所有颜色集中在 `css/style.css` 顶部的 CSS 变量里（`:root` 浅色、`:root[data-theme="dark"]` 深色、`@media (prefers-color-scheme: dark)` 下的自动深色），共三组。想换一套自己的主题，提供下面这些资料即可：

1. **主题名称**（如"奶油拿铁""莫兰迪绿"）；
2. **色板**——可直接给色值，或给一张喜欢的配色图 / 参考截图：
   - 品牌主色 `--primary`（按钮、选中态、高亮）
   - 页面背景 `--bg`、卡片背景 `--surface`、次级底色 `--surface-2`
   - 主文字 `--text`、次要文字 `--text-2`、辅助文字 `--text-3`、分割线 `--line`
   - 支出色 `--expense`、收入色 `--income`、危险/超支色 `--danger`
3. **深色模式**：要不要单独配一套深色色值；不提供的话沿用现有的深色方案，只替换浅色；
4. **可选**：应用图标 / Logo（512×512 与 180×180 的 PNG，或一张 SVG / 高清图由我来切）；
5. **可选**：风格倾向（圆角大小、卡片阴影轻重、渐变是否保留），或简单描述"想要什么感觉"。

> 说明：目前主题是写死在样式表里的，改主题 = 改 CSS 变量 + 重新发布。如果希望以后能在 App 内「我的 → 外观」里直接切换多套主题，需要再做一个主题包机制（把主题色存成数据、运行时注入变量）；等你确定要做时告诉我主题清单即可。

## 测试

```bash
npm test              # 数据层单元测试（Node 内置 test runner，无依赖，14 项）
```

浏览器端到端测试（可选，需本机 Edge/Chrome 和 `puppeteer-core`）：覆盖记账、编辑、删除、回收站、搜索、统计图表、日历账单、多账本、预算与超支提醒、分类管理、导入导出、深色模式、离线刷新等流程；脚本在仓库外的 `D:\a_items\youzi-e2e`。

## 目录结构

```
index.html              页面骨架
manifest.webmanifest    PWA 清单
sw.js                   Service Worker（离线缓存）
css/style.css           全部样式
js/store.js             数据层：本地存储、账单/分类/账本/预算/统计、导入导出
js/charts.js            SVG 环形图 + CSS 柱状图
js/app.js               界面与交互
icons/                  PWA 图标（招财猫）
branding/               图标 SVG 源文件与 1024 原图
android-app/            Capacitor 安卓工程与云端构建配置
.github/workflows/      GitHub Actions：构建 APK / 生成签名密钥
server.js               本地预览服务器（零依赖）
tests/store.test.js     数据层单元测试
docs/screenshots/       界面截图
```

## 已知边界

- 单机版：不支持多成员共享、云同步、账号登录（参考产品的这些能力需要后端服务）。
- 不包含语音 / 拍照识别记账、借款管理、账户资产管理。
- 网页版 PWA 安装与 Service Worker 需要 HTTPS 或 `localhost`；直接双击 `index.html`（file://）也能记账，但没有离线缓存与安装能力。
- 安卓 APK 为个人自用（未上架应用商店），采用自签名密钥，安装时系统可能提示"未知来源"。
