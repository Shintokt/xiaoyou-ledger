# 小柚记账 🍊

**在线使用：[https://shintokt.github.io/xiaoyou-ledger/](https://shintokt.github.io/xiaoyou-ledger/)**（手机浏览器打开后可「添加到主屏幕」）

参考「柚子记账」小程序的记账体验做的**手机端记账 PWA**：纯静态网页，可"添加到主屏幕"像 App 一样使用，**无广告、免登录、数据只保存在本机**。

| 明细 | 记一笔 | 统计（图表） | 统计（日历） |
| --- | --- | --- | --- |
| ![明细](docs/screenshots/detail.png) | ![记一笔](docs/screenshots/record.png) | ![统计](docs/screenshots/stats.png) | ![日历](docs/screenshots/calendar.png) |

[我的](docs/screenshots/me.png) · 支持浅色 / 深色 / 跟随系统（`docs/screenshots/detail-dark.png`、`docs/screenshots/calendar-dark.png`）。

## 功能

- **3 秒记一笔**：自定义数字键盘、支出/收入切换、分类图标网格、备注、日期选择、保存 / 再记一笔
- **明细**：按月查看、按日期分组、当日收支小计、搜索（备注 / 分类 / 金额）、全部 / 支出 / 收入筛选
- **统计**：包含两个视图，可随时切换
  - **图表概览**：月度总览（总额、日均、笔数）、分类占比环形图、分类排行榜、近 6 个月趋势柱状图
  - **日历账单**：月历展示，每一天的格子里显示当天支出（切到"收入"则显示收入）金额；点任意一天，下方列出当天每一笔明细，再点单笔可看详情 / 编辑；今天有圆环标记，未来日期置灰
- **多账本**：个人生活、旅行、家庭、宠物、装修、AA、健身……可自定义名称和图标，各账本账单与预算独立
- **分类管理**：支出 16 类 + 收入 7 类预设，可新增 / 编辑（图标、名称、颜色）/ 删除；删除后账单自动归到「其他」
- **预算**：每月总预算 + 分类预算，明细页显示进度条，记账超支时弹出提醒
- **回收站**：删除的账单可恢复或彻底删除
- **备份与导出**：JSON 全量备份 / 导入（合并或覆盖）、CSV 明细导出（带 BOM，Excel 打开不乱码）
- **其他**：账单详情 / 编辑、浅色 / 深色 / 跟随系统、PWA 离线可用、本地存储占用查看

## 快速开始（本地预览）

需要 Node.js（用于本地静态服务器和测试）或任意静态服务器。

```bash
node server.js        # 默认 http://localhost:8080
```

或：

```bash
python -m http.server 8080
```

同一 Wi-Fi 下的手机也可以用终端里打印的局域网地址打开（仅预览；PWA 安装与离线缓存需要 HTTPS）。

## 部署到手机（GitHub Pages，免费 HTTPS）

项目全部使用相对路径，放在仓库根目录即可直接运行。

**方式一：网页上传（不用装 Git）**

1. 登录 GitHub，右上角 `+` → **New repository**，仓库名如 `xiaoyou-ledger`，选 Public（Pages 免费版需要公开仓库），创建。
2. 在新仓库页面点 **uploading an existing file**，把本项目里的 `index.html`、`manifest.webmanifest`、`sw.js`、`css/`、`js/`、`icons/` 整个文件夹拖进去（`docs/`、`tests/`、`server.js`、`README.md` 可传可不传），提交。
3. 仓库 **Settings → Pages → Build and deployment**：Source 选 `Deploy from a branch`，Branch 选 `main`、目录 `/ (root)`，保存。
4. 等 1~2 分钟，访问 `https://<你的用户名>.github.io/xiaoyou-ledger/`。

**方式二：命令行（安装 Git 后）**

```bash
git init
git add .
git commit -m "小柚记账 v1.0.0"
git branch -M main
git remote add origin https://github.com/<你的用户名>/xiaoyou-ledger.git
git push -u origin main
```

然后在仓库 Settings → Pages 里开启 `main` 分支即可。

### 在手机上安装

- **安卓 Chrome / Edge**：打开网址 → 右上角菜单 →「添加到主屏幕」/「安装应用」。
- **iPhone Safari**：打开网址 → 分享按钮 →「添加到主屏幕」。
- 安装后从桌面图标进入，全屏无地址栏，**断网也能记账**。

## 数据说明

- 全部数据保存在当前浏览器 `localStorage`（键名 `xiaoyou_ledger_v1`），不会上传到任何服务器；金额统一按「分」存为整数，避免浮点误差。
- 换手机、换浏览器、清除浏览器数据前，请先到 **我的 → 备份与导出 → 导出 JSON 备份**，到新设备上用「导入备份文件」恢复。
- 本地存储上限通常约 5MB，个人记账足够用很多年。更新发布时若修改了静态资源，请把 `sw.js` 里的 `CACHE_NAME` 版本号 +1，用户刷新后即可拿到新版本。

## 测试

```bash
npm test              # 数据层单元测试（Node 内置 test runner，无依赖）
```

浏览器端到端测试（可选，需本机 Chrome/Edge 和 `puppeteer-core`）：覆盖记账、编辑、删除、回收站、搜索、统计、多账本、预算与超支提醒、分类管理、导入导出、深色模式、离线刷新等流程。

## 目录结构

```
index.html              页面骨架
manifest.webmanifest    PWA 清单
sw.js                   Service Worker（离线缓存）
css/style.css           全部样式
js/store.js             数据层：本地存储、账单/分类/账本/预算/统计、导入导出
js/charts.js            SVG 环形图 + CSS 柱状图
js/app.js               界面与交互
icons/                  PWA 图标
server.js               本地预览服务器（零依赖）
tests/store.test.js     数据层单元测试
docs/screenshots/       界面截图
```

## 自定义主题

目前所有颜色集中在 `css/style.css` 顶部的 CSS 变量里（`:root` 浅色、`:root[data-theme="dark"]` 深色、`@media (prefers-color-scheme: dark)` 下的自动深色），共三组。想换一套自己的主题，提供下面这些资料即可：

1. **主题名称**（如"奶油拿铁""莫兰迪绿"）；
2. **色板**——可直接给色值，或给一张喜欢的配色图 / 参考截图：
   - 品牌主色 `--primary`（按钮、选中态、高亮）
   - 页面背景 `--bg`、卡片背景 `--surface`、次级底色 `--surface-2`
   - 主文字 `--text`、次要文字 `--text-2`、辅助文字 `--text-3`、分割线 `--line`
   - 支出色 `--expense`、收入色 `--income`、危险/超支色 `--danger`
3. **深色模式**：要不要单独配一套深色色值；不提供的话会沿用现有的深色方案，只替换浅色；
4. **可选**：应用图标 / Logo（512×512 与 180×180 的 PNG，或一张 SVG / 高清图由我来切）；
5. **可选**：风格倾向（圆角大小、卡片阴影轻重、渐变是否保留），或简单描述"想要什么感觉"。

> 说明：目前主题是写死在样式表里的，改主题 = 改 CSS 变量 + 重新发布。如果希望以后能在 App 内「我的 → 外观」里直接切换多套主题，需要再做一个主题包机制（把主题色存成数据、运行时注入变量）；等你确定要做时告诉我主题清单即可。

## 已知边界

- 单机版：不支持多成员共享、云同步、账号登录（参考产品的这些能力需要后端服务）。
- 不包含语音 / 拍照识别记账、借款管理、账户资产管理。
- PWA 安装与 Service Worker 需要 HTTPS 或 `localhost`；直接双击 `index.html`（file://）也能记账，但没有离线缓存与安装能力。
