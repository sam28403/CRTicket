# 构建与部署

[返回 README](../README.md)

文中源码路径和命令均以仓库根目录为基准。

## 构建

### 环境要求

- Node.js 最低版本为 `24.11.0`，推荐使用 `26.x`。
- npm：建议使用与 Node.js 配套的最新版本

发布和 GitHub Pages 部署工作流均使用 Node.js 26。发布流程运行回归测试、构建网页前端和五个桌面安装包。
桌面客户端内置查询服务，无需单独部署 Web 后端。打包步骤见[桌面版构建](development.md#桌面版构建)。

### 安装依赖

```bash
npm ci
```

### 开发模式（前端）

```bash
npm run dev
```

默认启动 Vite 开发服务器（通常为 `http://localhost:5173`）。

### 启动后端服务

```bash
node server/app.js
```

后端默认监听 `http://127.0.0.1:3000`，接口前缀如下。

- `/api/user`
- `/api/ticket`
- `/api/left-ticket`
- `/api/train-info`
- `/api/llt-trains`
- `/api/ticket-samples`
- `/api/station`

部署时随服务端代码保留整个 `server/db/timetables/` 目录。路路通仍需从后端加载上游数据包，手动补录在解析后合并。更新路路通补录快照后重启后端。

### 生产构建

```bash
npm run build
```

构建产物输出到 `dist/` 目录。

### GitHub Pages 演示版构建（受限功能）

> GitHub Pages 仅托管静态前端。12306 余票接口不允许来自 `sam28403.github.io` 的跨域请求，也不提供可用的预检响应；浏览器会按同源策略拦截请求。Service Worker、前端 JavaScript 或把解析脚本放进仓库都不能绕过这一限制。车次查询与车站大屏还需要后端访问 12306 和路路通，因此演示版冻结余票监控、车次查询与车站大屏入口。

该模式下会做如下限制：

- 允许访问展示首页（`#/`）、车票制作（`#/ticket`）、票价计算（`#/price`）、价格列表（`#/price/list`）和铁路旅游（`#/article`）。
- 铁路旅游文章由浏览器直接从 GitHub 获取。车次和车站卡片可展示，点击后提示改用 PC 版或 Android 版查看详情。
- `#/monitor`、`#/train`、`#/list`、`#/station`、`#/history`、`#/login`、`#/register`、`#/user`、`#/debug` 及其他路径均重定向回首页，带查询参数的地址同样受限；
- 首页“票价计算”入口可用，票价计算页面保留“价格列表”入口，隐藏需要后端的“车次查询”按钮；
- `MainView` 右上角“余票监控”、“车次查询”、“车站大屏”和“历史记录”按钮均禁用；
- 车票预览下方“存储到账户”按钮禁用。

构建方式：

```bash
npm run build:ghpages
```

其本质是使用 Vite 的 `--mode ghpages` 加载根目录下的 `.env.ghpages`，其中包含：

```bash
VITE_DEPLOY_TARGET=github
```

余票监控、车次查询与车站大屏仍可在本地完整服务中使用。若未来另行部署 HTTPS 后端代理，可在构建时将 `VITE_API_BASE_URL` 指向该服务，并在后端 `ALLOWED_ORIGINS` 中加入 Pages 域名；完成部署和安全验证后，再单独放开 `/monitor`、`/train` 和 `/station`。不要使用公开 CORS 代理：查询内容和访问来源会交给第三方，稳定性与限流也无法控制。

GitHub Actions 工作流 `.github/workflows/deploy-to-pages-repo.yml` 在推送 `main` 时设置 `VITE_DEPLOY_TARGET=github`，运行 `npm run build` 并发布 `dist/`。Pages 仅部署静态前端，余票监控、车次查询与车站大屏入口保持冻结。

### 本地预览构建产物

```bash
npm run preview
```

### 完整服务与日志

开发时可运行 `npm run dev:full` 同时启动前端和后端，预览时可运行 `npm run preview:full`。
生产部署仅将 `dist/` 作为静态目录，并将 `/api` 反向代理到 `127.0.0.1:3000`。
生产环境需配置 HTTPS 和 `ALLOWED_ORIGINS`，具体要求见[安全修复记录与部署说明](../SECURITY.md)。
构建、测试、运行及诊断日志统一放在项目根目录的 `log/`，写入前先创建该目录。
