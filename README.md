# CR Ticket Maker

[![Web / PC Release](https://img.shields.io/github/v/release/sam28403/CRTicket?style=flat-square&label=Web%20%2F%20PC)](https://github.com/sam28403/CRTicket/releases/latest)
[![Android Release](https://img.shields.io/github/v/release/sam28403/CRTicket-Android?style=flat-square&label=Android)](https://github.com/sam28403/CRTicket-Android/releases/latest)

[![Web Deploy](https://img.shields.io/github/actions/workflow/status/sam28403/CRTicket/deploy-to-pages-repo.yml?branch=main&style=flat-square&label=Web%20Deploy)](https://github.com/sam28403/CRTicket/actions/workflows/deploy-to-pages-repo.yml)
[![PC CI](https://img.shields.io/github/actions/workflow/status/sam28403/CRTicket/desktop.yml?branch=main&style=flat-square&label=PC%20CI)](https://github.com/sam28403/CRTicket/actions/workflows/desktop.yml)
[![Android CI](https://img.shields.io/github/actions/workflow/status/sam28403/CRTicket-Android/ci.yml?branch=master&style=flat-square&label=Android%20CI)](https://github.com/sam28403/CRTicket-Android/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/actions/workflow/status/sam28403/CRTicket/release.yml?style=flat-square&label=Release)](https://github.com/sam28403/CRTicket/actions/workflows/release.yml)

CRTicket 提供网页版和 PC 桌面版，支持制作与导出 CR 样式车票、记录行程、监控余票、查询车次和查看车站大屏。

**生成的车票仅供展示，不能作为乘车凭证。**

## 在线演示

[打开网页版演示](https://sam28403.github.io)

首页可预览 V253 车票制作、行程档案、V3888 国际联运时刻表和余票监控。
要制作自己的车票，请进入 `#/ticket`。演示站点也提供票价计算、价格列表和铁路旅游文章。
账户、历史记录、余票监控、车次查询和车站大屏的实际使用需部署后端。
首页实现说明见[首页展示与交互](docs/home-page.md)。

## 客户端下载

从 [GitHub Releases](https://github.com/sam28403/CRTicket/releases/latest) 下载 PC 正式版。
Windows 提供 x64 和 ARM64 安装程序，macOS 支持 Apple Silicon，Debian 系 Linux 提供 x64 和 ARM64 安装包。
桌面版无需自行部署后端，车票保存在本机。详见[桌面版安装与更新](docs/user-guide.md#桌面版安装与更新)。

Android 客户端已独立维护，见 [CRTicket-Android](https://github.com/sam28403/CRTicket-Android)。

## 支持本项目

CRTicket 是一个免费开源项目，目前不接受任何形式的赞赏。

如果您喜欢这个项目，欢迎将它分享给身边的好友和铁路爱好者。您的标星、下载、反馈和代码贡献，都是对本项目最大的支持！

您也可以通过我的 [YouTube 频道](https://www.youtube.com/@samlab666) 关注更多铁路相关内容。

## 主要功能

- 自定义车票信息和背景，导出 PNG 或 PDF。
- 网页版登录后可保存车票，桌面版导出时自动保存。两者都支持编辑历史车票、查看运转统计与地图、导入导出备份。
- 查询余票，按车站、时间、车次和席别筛选并定时监控，点击余票数量可查看该席别的实际票价。
- 查询车次经停时刻、里程和线路图，浏览路路通离线车次列表。
- 查看当天车站到发大屏和车站地图。
- 阅读铁路旅游文章，查看沿途图片、车次和车站卡片。
- 支持亮色、暗色、高对比度主题，可自行部署运行。

## 快速启动

需要 Node.js `>=24.11.0`，推荐 `26.x`。

```bash
npm install
npm run dev:full
```

打开终端中显示的 Vite 地址，默认是 `http://localhost:5173`。
后端默认监听 `127.0.0.1:3000`，Vite 将 `/api` 请求代理到后端。
余票和时刻表等查询功能需要后端能够访问对应数据源。

也可分别运行 `npm run dev` 和 `node server/app.js`。

生产构建使用 `npm run build`，静态演示版使用 `npm run build:ghpages`。
完整部署方式见[构建与部署](docs/deployment.md)。

## 项目截图

<details>
<summary>展开网页版截图</summary>

![网页版截图 1](Screenshot/Screenshot1.png)
![网页版截图 2](Screenshot/Screenshot2.png)
![网页版截图 3](Screenshot/Screenshot3.png)
![网页版截图 4](Screenshot/Screenshot4.png)
![网页版截图 5](Screenshot/Screenshot5.png)
![网页版截图 9](Screenshot/Screenshot9.png)
![网页版截图 10](Screenshot/Screenshot10.png)
![网页版截图 6](Screenshot/Screenshot6.png)
![网页版截图 7](Screenshot/Screenshot7.png)

</details>

## 车票生成样例

![生成的车票样例](Ticket.png)

## 详细文档

- [项目内使用手册](docs/user-guide.md)
- [Wiki 使用手册](https://github.com/sam28403/CRTicket/wiki/User-Guide)
- [Wiki 常见问题](https://github.com/sam28403/CRTicket/wiki/FAQ)
- [余票监控的车次筛选](docs/user-guide.md#余票监控的车次筛选)
- [余票监控的票价与席别](docs/user-guide.md#余票监控的票价与席别)
- [路路通离线车次](docs/user-guide.md#路路通离线车次)
- [老中铁路时刻表与时区显示](docs/lcr-timetable.md)
- [构建与部署](docs/deployment.md)
- [开发与项目结构](docs/development.md)
- [更新日志维护](docs/changelog.md)
- [普速票价计算器](docs/price-calculator.md)
- [历史记录备份互通](docs/backup-compatibility.md)
- [地图数据与坐标维护](docs/map-maintenance.md)
- [贡献指南](docs/contributing.md)
- [安全修复记录与部署说明](SECURITY.md)

## 许可证

见 [LICENSE](LICENSE)。
