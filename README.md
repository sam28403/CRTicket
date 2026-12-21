# CR Ticket Maker

[![Web / PC Release](https://img.shields.io/github/v/release/sam28403/CRTicket?style=flat-square&label=Web%20%2F%20PC)](https://github.com/sam28403/CRTicket/releases/latest)
[![Android Release](https://img.shields.io/github/v/release/sam28403/CRTicket-Android?style=flat-square&label=Android)](https://github.com/sam28403/CRTicket-Android/releases/latest)

[![Web Deploy](https://img.shields.io/github/actions/workflow/status/sam28403/CRTicket/deploy-to-pages-repo.yml?branch=main&style=flat-square&label=Web%20Deploy)](https://github.com/sam28403/CRTicket/actions/workflows/deploy-to-pages-repo.yml)
[![PC CI](https://img.shields.io/github/actions/workflow/status/sam28403/CRTicket/desktop.yml?branch=main&style=flat-square&label=PC%20CI)](https://github.com/sam28403/CRTicket/actions/workflows/desktop.yml)
[![Android CI](https://img.shields.io/github/actions/workflow/status/sam28403/CRTicket-Android/ci.yml?branch=master&style=flat-square&label=Android%20CI)](https://github.com/sam28403/CRTicket-Android/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/actions/workflow/status/sam28403/CRTicket/release.yml?style=flat-square&label=Release)](https://github.com/sam28403/CRTicket/actions/workflows/release.yml)

用于生成 CR 样式车票的 Web 应用，支持车票导出、历史记录、余票监控、车次查询和车站大屏。

**生成的车票仅供展示，不能作为乘车凭证。**

## 在线演示

[打开网页版演示](https://sam28403.github.io)

首页可预览 V253 车票制作、行程档案、V3888 国际联运时刻表和余票监控。
要制作自己的车票，请进入 `#/ticket`。演示站点也提供票价计算与价格列表。
账户、历史记录、余票监控、车次查询和车站大屏的实际使用需部署后端。
首页实现说明见[首页展示与交互](docs/home-page.md)。

Android 客户端已独立维护，见 [CRTicket-Android](https://github.com/sam28403/CRTicket-Android)。

## 支持本项目

CRTicket 是一个免费开源项目，目前不接受任何形式的赞赏。

如果您喜欢这个项目，欢迎将它分享给身边的好友和铁路爱好者。您的标星、下载、反馈和代码贡献，都是对本项目最大的支持！

您也可以通过我的 [YouTube 频道](https://www.youtube.com/@samlab666) 关注更多铁路相关内容。

## 主要功能

- 自定义车票信息和背景，导出 PNG 或 PDF。
- 登录后保存、修改和下载历史车票，查看运转统计与地图。
- 查询余票，按车站、时间、车次和席别筛选并定时监控，点击余票数量可查看该席别的实际票价。
- 查询车次经停时刻、里程和线路图，浏览路路通离线车次列表。
- 查看当天车站到发大屏和车站地图。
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
