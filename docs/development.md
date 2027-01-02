# 开发与项目结构

[返回 README](../README.md)

文中源码路径和命令均以仓库根目录为基准。

## 项目文件结构

下面按仓库中的项目文件说明用途。`node_modules/` 是 npm 安装目录，`dist/` 是 Vite 构建目录，均为生成内容，不属于源码结构；`server/db/train.db` 是运行时 SQLite 数据库并由 Git 忽略。

<details>
<summary><strong>根目录</strong></summary>

| 文件                                         | 用途                                                             |
| -------------------------------------------- | ---------------------------------------------------------------- |
| `index.html`                                 | Vite 应用入口 HTML，提供 Vue 挂载节点。                          |
| `package.json`                               | 项目元数据、Node.js 版本要求、依赖和 npm 命令。                  |
| `package-lock.json`                          | 锁定 npm 依赖的具体版本，供安装时复现依赖树。                    |
| `vite.config.js`                             | Vue 插件、`@` 源码别名，以及开发／预览时转发 `/api` 到本地后端。 |
| `jsconfig.json`                              | JavaScript 编辑器和 `@` 路径别名的项目配置。                     |
| `.env.ghpages`                               | GitHub Pages 静态构建环境标记。                                  |
| `.gitattributes`                             | Git 对文本和换行符等文件属性的设置。                             |
| `.gitignore`                                 | 排除依赖、构建结果、数据库和本地环境文件等。                     |
| `LICENSE`                                    | 项目许可证。                                                     |
| `SECURITY.md`                                | 安全修复记录和生产部署说明。                                     |
| `README.md`                                  | 项目简介、快速启动和详细文档入口。                   |
| `scripts/run-full.js`                        | 同时启动 Vite 前端与 Express 后端的开发／预览进程管理脚本。      |
| `.github/workflows/deploy-to-pages-repo.yml` | GitHub Actions 的 Pages 部署工作流。                             |
| `.vscode/extensions.json`                    | 推荐的 VS Code 扩展列表。                                        |

</details>

<details>
<summary><strong>前端：<code>src/</code></strong></summary>

| 文件或目录                                                           | 用途                                                                             |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `src/main.js`                                                        | 初始化主题、样式、Vue、Element Plus、Pinia 和路由，并挂载应用。                  |
| `src/App.vue`                                                        | 应用外层组件，渲染当前路由页面。                                                 |
| `src/api.js`                                                         | 前端 API 请求封装。                                                              |
| `src/router/index.js`                                                | 页面路由、部署模式下的访问限制和页面映射。                                       |
| `src/station_name.js`                                                | 车站名称和电报码等车站主数据。                                                   |
| `src/station_supplements.js` | 国内补录站，沿用官方字段顺序，序号从 9999 递减。制票站表优先采用官方同名记录。 |
| `src/stores/user.js`                                                 | Pinia 用户状态。                                                                 |
| `src/config/deploy.js`                                               | 读取部署目标和 API 地址等部署配置。                                              |
| `src/views/HomeView.vue`                                             | 展示首页，包含应用功能和静态演示。                                               |
| `src/components/overview/` | [首页演示](home-page.md)组件及制票、行程档案、国际联运和余票样例。 |
| `changelog/`、`src/utils/updateLog.js` | [版本日志](changelog.md)及站内弹窗的 Markdown 加载和渲染。 |
| `Announcement.md`、`src/utils/announcement.js` | 全局通知正文、弹窗和按内容保存的显示偏好。 |
| `src/components/shareCRTicket.js` | 复制项目分享文案并调用可用的系统分享菜单。 |
| `src/views/ArticleView.vue`、`src/utils/travelArticles.js` | 从 CRTicket-Android 的 `master` 分支读取 `travel/` 文章列表和正文。普通加载失败时可读取本地缓存，手动刷新直接请求网络。 |
| `src/views/MainView.vue`                                             | 车票制作页、车票表单和更新日志入口。                                             |
| `src/views/Monitor.vue`                                              | 余票查询、筛选、定时监控和提醒页面。                                             |
| `src/views/TrainQuery.vue` | 车次经停、时间和里程查询页面，国际联运方案不展示线路图。 |
| `src/views/TrainList.vue`                                            | 路路通与老中铁路离线车次列表，支持按日期筛选、排序和跳转经停详情。               |
| `src/views/Station.Vue`                                              | 当天车站大屏，提供全部信息、出发与到达标签，以及当前时间定位。                   |
| `src/views/HistoryView.vue`                                          | 已保存车票历史及记录操作页面。                                                   |
| `src/views/Login.vue`                                                | 登录页面。                                                                       |
| `src/views/Register.vue`                                             | 注册页面。                                                                       |
| `src/views/User.vue`                                                 | 用户资料、车票统计和运转地图页面。                                               |
| `src/views/Debug.vue`                                                | 调试和诊断页面。                                                                 |
| `src/components/LeftTicketCard.vue`                                  | 余票结果卡片，处理单席别票价切换和布局动画。                                     |
| `src/components/AppBrand.vue`                                        | 登录、注册、历史记录和用户页面共用的品牌标题。                                   |
| `src/components/ThemeSelect.vue`                                     | 外观主题选择控件。                                                               |
| `src/components/TrainRouteMap.vue`                                   | 车次途经站点地图，支持线路居中、全画布拖动缩放和到发时间提示。                   |
| `src/components/StationBoardTable.vue`                               | 车站大屏虚拟表格、桌面与手机布局切换及当前车次定位。                             |
| `src/components/StationBoardMobileRow.vue`                           | 手机端车次信息卡片，字段分列排列，长内容自动换行。                               |
| `src/components/StationLink.vue`                                     | 站名链接，跳转并查询目标车站的当天大屏。                                         |
| `src/composables/useTheme.js`                                        | 主题状态、系统配色同步和持久化逻辑。                                             |
| `src/composables/useTicketShared.js`                                 | 车票和余票页面共用的车站搜索及表单逻辑。                                         |
| `src/composables/useStationBoard.js`                                 | 车站查询、路由站名参数同步、系统时间与跨日刷新。                                 |
| `src/components/CaptchaField.vue` | 登录、注册、修改个人信息和删除账户共用的验证码组件。`scripts/captchaPlugin.js` 在构建时适配 svg-captcha 的字体加载，浏览器按需生成 SVG 并在本地校验。 |
| `src/utils/seatAvailability.js`                                      | 余票数量状态判断和“其他”席别的编码名称。                                         |
| `src/utils/stations.js`                                              | 车站名称搜索和匹配工具。                                                         |
| `src/utils/stationName.js`                                           | 站名空白归一化，以及前后端共用的自由输入校验。                                   |
| `src/utils/maps/stationCoordinates.js`                               | 现役车站及别名的 WGS84 坐标、已核实旧站坐标，以及共用底图加载和显示过滤。        |
| `src/utils/maps/railwayMap.js`                                       | `/user`、`/train` 共用的底图样式及全画布拖动缩放设置。                           |
| `src/utils/maps/trainRouteMap.js`                                    | 按查询站序生成站点和连线，计算默认线路居中视图。                                 |
| `src/utils/maps/stationCoordinates.test.js`、`trainRouteMap.test.js` | 坐标来源、缺失站点、线路适配及地图交互回归测试。                                 |
| `src/utils/ticketShared.js`                                          | 前端车票数据共用处理逻辑。                                                       |
| `src/utils/ticketFields.js`                                          | 前后端共用的车票字段顺序、原始字段取值和备份比较值。                             |
| `src/utils/ticketExport.js` | 车票离屏渲染、PNG 数据生成和下载，供制票页预览及 PNG／PDF 导出、历史车票下载复用。 |
| `src/utils/trainTime.js`                                             | 车次经停时间和跨日展示工具。                                                     |
| `src/utils/trainQueryDate.js`                                        | 车次查询日期范围及格式处理。                                                     |
| `src/utils/trainDisplay.js`                                          | 去除离线方案后缀，统一车次页面及导出文档的显示名称。                             |
| `src/utils/stationBoard.js`                                          | 大屏标签字段、到发时刻排序、车站当地时间及当前车次索引。                         |
| `src/utils/stationNavigation.js`                                     | 车站与车次跳转，保留列车始发日期及完整离线记录号。                               |
| `src/utils/stationBoard.test.js`、`stationNavigation.test.js`        | 大屏日期、排序、可选字段、时间定位及跨日／双车次跳转测试。                       |
| `src/utils/trainInfoPdf.js`                                          | 车次经停信息 PDF 排版与导出。                                                    |
| `src/utils/trainInfoPdf.test.js`                                     | 车次 PDF 导出工具的测试。                                                        |
| `src/assets/styles/App.css`                                          | 应用通用样式。                                                                   |
| `src/assets/styles/theme.css`                                        | 主题色及亮／暗色样式变量。                                                       |
| `src/assets/styles/fonts.css`                                        | 前端字体定义。                                                                   |
| `scripts/demo-font-text.mjs`、`scripts/build-web-fonts.py` | 按字体提取首页演示用字，生成 `src/assets/fonts/` 和 `src/assets/styles/ticket-fonts.css`。 |
| `src/assets/styles/station.css`                                      | 车站大屏标题栏、查询控件及响应式页面布局。                                       |
| `src/assets/styles/History.css`                                      | 历史车票页面样式。                                                               |
| `src/assets/styles/Login.css`                                        | 登录和注册页面样式。                                                             |

</details>

<details>
<summary><strong>后端：<code>server/</code></strong></summary>

| 文件或目录                                              | 用途                                                                                 |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `server/app.js`                                         | Express 服务入口，安装安全中间件并挂载各 API 路由；直接运行时监听 `127.0.0.1:3000`。 |
| `server/auth.js`                                        | 登录身份验证和密码处理辅助逻辑。                                                     |
| `server/security.js`                                    | 请求来源、跨域和安全响应头等服务端安全配置。                                         |
| `server/security.test.js`                               | 服务端安全配置测试。                                                                 |
| `server/db/db.js`                                       | SQLite 数据库连接、初始化和共享数据库设置。                                          |
| `server/db/timetables/llt-offline.json`                            | 路路通离线补录车次。                                                                |
| `server/db/timetables/lcr-offline.json`                            | 老中铁路离线时刻表快照。                                                           |
| `server/db/ticketQueries.js`                            | 添加车票与导入备份共用的车票插入 SQL。                                               |
| `server/db/train.db`                                    | 本地运行生成的 SQLite 数据库文件，包含用户和车票记录；被 `.gitignore` 忽略。         |
| `server/routes/user.js`                                 | 注册、登录、用户资料和账户相关 API。                                                 |
| `server/routes/ticket.js`                               | 车票记录的增删改查 API。                                                             |
| `server/routes/ticketValidation.js`                     | 车票输入数据校验规则。                                                               |
| `server/routes/leftTicket.js`                           | 12306 余票查询 API 及官网查询流程。                                                  |
| `server/routes/leftTicketSeats.js`                      | 余票席别字段解析和归一化。                                                           |
| `server/routes/ticketFares.js`                          | 余票明细中的实际票价和分铺报价解析，也提供车票样本的票价解析。                         |
| `server/routes/leftTicket.test.js`                      | 余票查询路由测试。                                                                   |
| `server/routes/lltskb.js`                               | 路路通车次数据库获取、缓存和经停／里程查询。                                         |
| `server/routes/lltskb.test.js`                          | 路路通数据处理测试。                                                                 |
| `server/routes/lltTrains.js`                            | 离线车次列表和详情 API，按生效日期及循环开行规则筛选。                               |
| `server/routes/lltTrains.test.js`                       | 离线日期筛选、车次排序和详情接口测试。                                               |
| `server/routes/trainInfo.js`                            | 在线车次信息 API，组合 12306、路路通与老中铁路查询结果。                            |
| `server/routes/trainClock.js`                           | 车次信息与离线车次列表共用的时刻转分钟工具。                                         |
| `server/routes/trainInfo.test.js`                       | 车次信息路由测试。                                                                   |
| `server/routes/station.js`                              | 当天车站查询 API、输入校验、数据源降级、缓存与并发请求合并。                         |
| `server/routes/station12306.js`                         | 12306 车站查询及本站到发时刻、可选动态字段归一化。                                   |
| `server/routes/stationLlt.js`                           | 路路通车站索引，按本站到发日反推始发日并筛选开行记录。                               |
| `server/routes/station.test.js`、`stationNames.test.js` | 车站接口、数据源优先级、跨午夜停车、列表外站名及缓存隔离测试。                       |

</details>

<details>
<summary><strong>静态资源：<code>public/</code></strong></summary>

| 文件或目录                                                                                                                                                                                  | 用途                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `public/Blank.jpg`、`Blue_Sister.jpg`、`CIT_Yellow.jpg`、`CR400BF.jpg`、`DF11.jpg`、`DF11G.jpg`、`EMU_Green.jpg`、`FXN5C.jpg`、`Harmony_White.jpg`、`Red.jpg`、`Sanya_1.jpg`、`Sanya_2.jpg` | 车票背景／装饰图片资源。                                                        |
| `public/Picture1.png`                                                                                                                                                                       | 项目页面使用的 PNG 图片资源。                                                   |
| `public/GitHub.gif`                                                                                                                                                                         | GitHub 动画图片资源。                                                           |
| `public/consola.ttf`、`FZCDXK.TTF`、`OCRB.ttf`、`Roboto.ttf`、`google_sans_rounded_regular.ttf`、`simsun.ttf`、`times.ttf`                                                                  | 页面、车票或 PDF 使用的字体文件。                                               |
| `public/maps/china.json`、`laos.json`、`countries.geojson`                                                                                                                                  | 地理边界资源；`china.json` 与 `laos.json` 用于 `/user` 和 `/train` 的共用底图。 |

</details>

<details>
<summary><strong>仓库图片与数据文件</strong></summary>

| 文件或目录                                                                                                            | 用途                                                                     |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `Screenshot/`                                                                                                         | README 使用的网页版截图。                           |
| `Ticket.png` | README 中展示的车票生成样例。 |
| `data/maps/legacy/overpass_station_statuses.json`、`overpass_train_all_statuses.json`、`overpass_train_trainyes.json` | 从根目录归档的旧版 Overpass 查询数据，原样保存，不用于当前地图定位。     |
| `data/maps/legacy/station_exact_results.json`、`station_exact_progress.json`、`station_exact_missing_progress.json`   | 从根目录归档的旧版精确匹配结果和处理进度，不作为现役坐标来源。           |
| `data/maps/station-coordinate-audit/`                                                                                 | 当前原始快照、完整设施目录、逐项核查、来源记录、同名站决策和核查报告。   |
| `scripts/maps/fetch-railway-stations.ps1`                                                                             | 从 Overpass 获取 CN、HK、LA 的站点设施快照，检查完成计数并记录 SHA-256。 |
| `scripts/maps/simplify-railway-names.ps1`                                                                             | 用 Windows 内置简繁转换生成站名变体。                                    |
| `scripts/maps/rebuild-station-coordinates.js`                                                                         | 筛选、匹配和核查源数据，生成报告；加 `--write` 时更新前端坐标查找表。    |
| `scripts/maps/lib/railway-station-audit.js`、`railway-station-audit.test.js`                                          | 设施类型和状态分类、几何坐标、别名及同名地点聚类工具与测试。             |

</details>

> 站名、坐标、地图和这些 JSON 文件属于数据资源；修改前应确认数据来源和用途，避免无关的批量重写。

### 余票监控的票价字段

`GET /api/left-ticket` 在每条车次中返回 `seats`、`seatLabels`、`fares` 和 `berthFares`。手动查询与定时刷新共用此接口。票价只读取本次 12306 余票响应，监控链路无需额外请求公布票价接口。

| 数据 | 解析和返回格式 |
| --- | --- |
| 席别与余票 | `seats` 按席别键返回数量字符串，`seatLabels` 补充一等软座和二等软座的显示名称。可识别的“其他”席别以原始编码作为独立键，`seats.other` 继续用于筛选和提醒。 |
| 席别票价 | `fields[39]`（`yp_info_new`）每 10 位包含席别编码、5 位以角为单位的金额和 4 位余票编码。`fares` 按席别键返回去重、升序排列的元金额数组。 |
| 分铺票价 | `fields[53]`（`bed_level_info`）每 7 位包含席别编码、铺位编码和 5 位以角为单位的金额。`berthFares` 按席别键返回 `{ level, price }` 数组，其中 `3`、`2`、`1` 依次表示上、中、下铺，`price` 以元计。卡片优先显示分铺报价。 |

`fields[27]`（`yb_num`）的席别含义尚未确认。二等包座使用明细编码 `S`，归入二等座一栏。 [12306 查询页脚本](https://kyfw.12306.cn/otn/resources/merged/queryLeftTicket_end_js.js?scriptVersion=1.95066)

### 路路通数据库格式与开行日期

后端和桌面程序启动时在后台核对 `an.db` 文件，缓存保存在进程内。车次列表点击“刷新”时通过 `refresh=1` 直接核对下载源；同一来源返回 ETag 时，后续请求携带 `If-None-Match`，收到 304 则复用缓存。文件变更后即使包内版本号相同，也在校验通过后替换缓存。
距上次成功核对满 7 天后，下一次普通查询在后台再次核对文件，同时立即使用已有缓存。手动刷新等待核对完成，并发检查共用同一请求。更新失败或收到旧包时保留缓存和原计时，后续可重试。

官方主、备包均下载失败、解析失败或版本过旧时，后端读取 [CRTicket-Android 数据目录](https://github.com/sam28403/CRTicket-Android/tree/master/data)，
只在目录顶层的 `YYYYMMDD.db` 文件中选取最新版本。包内版本必须与文件名一致，且不能低于已有缓存。
官方源共用 90 秒时限，GitHub 目录和文件下载另外共用 40 秒。

20261212 版的时刻表继续使用 ZIP 容器、`t.i` 和 `s.i` 字典，以及 `T0.dat` 至 `T19.dat` 的 17 字节车次头和 7 字节停站记录。`t.rule` 和 `xw.dat` 沿用原有开行规则和分段车次格式。

该版 G1012 的起始开行日期为 2026-12-28，截止日期为 2026-12-27。解析器保留原始日期、站序、时刻和里程，倒置的有效期没有可匹配的日期，因此车次列表、离线车次详情及车站查询按日筛选时均不会返回这条记录。无效日期编码、记录截断和索引错误仍会触发校验。

| 数据项 | 20261205 | 20261212 |
| --- | ---: | ---: |
| 车次记录 | 13,588 | 13,943 |
| 停站记录 | 122,225 | 124,448 |
| 车站字典条目 | 3,334 | 3,343 |
| `plat.dat` 参考站台记录 | 85,139 | 175,070 |
| `rwp.dat` 软卧参考票价表大小 | 1,017 字节 | 44,362 字节 |

`rwp.dat` 用于路路通客户端的区间软卧上铺、下铺参考票价。`plat.dat` 和 `rwp.dat` 均在本站当前时刻表解析范围之外。

### 路路通离线详情的方案匹配

`GET /api/llt-trains/detail` 按始发日校验记录的有效期和循环规则，优先采用当天有效的精确记录。
普通车次号也可匹配带方案后缀的记录或双车次中的一段。匹配时忽略方案后缀，省略类别前缀的后续车次沿用首段前缀。
当普通车次号匹配到多个方案时，返回主结果，并通过 `alternatives` 提供其余方案。
从车次列表和车站大屏进入详情时，前端保留所选记录的完整车次号。

在 20261212 数据包中，G3 的旧记录截至 2026-12-27，G3B 从 2026-12-28 起生效。
以 2026-12-31 为始发日查询 G3，手动搜索与列表进入均返回北京南 09:20 至上海虹桥 13:28 的两站记录。

### 路路通离线补录

手工时刻表统一放在 [server/db/timetables/](../server/db/timetables/)。老中铁路快照和日期配置按[老中铁路时刻表维护说明](lcr-timetable.md)更新，国际联运全程表由详情接口单独读取。路路通补录统一在 `supplements.js` 注册。

[武汉新城快线](../server/db/timetables/wuhan.js)按[2026-12-25 公告](https://www.wuhan.gov.cn/zwgk/tzgg/202612/t20261225_2903334.shtml)的三张表录入。每组站名对应各列，始发列填发时、终到列填到时、中间站填到时/发时，不停站填 `null`。里程取路路通 20270105 版各站距武汉东的里程差。黄石北距武汉东 81 公里，C1468、C1478 从黄石北起算，至鄂州为 29 公里。

武咸线记录按小号/大号排序。沿用旧车次 `xw.dat` 的口径，从武汉东出发的列车在咸宁南终到里程切换，从咸宁南出发的列车在始发后的首个停站切换，到达用切换前的号码，发车用切换后的号码。S8518/S8519 和 S8541/S8544 的分量索引 51 越界，S8526/S8527 两段均指向小号，对应新车按同方向其他列车推定。

将 C1401–1444、C1451–1462、C1463–1476、C1477–1492 各分量分别加 7100、7150、7168、7184 得到旧 S 车次。仅对起终站相符且有效期跨越调图日的旧记录将截止日设为 2026-12-27。上游已提供同号完整记录时沿用上游数据。

[杭甬城际](../server/db/timetables/hangzhouNingbo.js)按两张城际时刻表录入。路路通 20270105 版 S2101 和 S2102 双向核对杭州南至宁波的站间里程。S1172 从上虞起算，绍兴、柯桥、钱清分别为 28、38、49 公里，因此柯桥距杭州南 64 − 38 = 26 公里。各车以停站距杭州南的里程与始发站里程之差的绝对值作为累计里程。

以宁波站的 144 公里为基准，S1153、S1156 的牟山至宁波为 64 公里，T7567、T7568 的庄桥至宁波为 8 公里，反推牟山为 80 公里、庄桥为 136 公里。该版路路通未找到慈城停站，按[慈城至庄桥 11 公里](https://zh.wikipedia.org/wiki/慈城站_%28中国铁路%29#相邻车站)推算慈城为 125 公里。三站仅补充线路里程。

V4 和 V24 国内段维护在 [`server/db/timetables/llt-offline.json`](../server/db/timetables/llt-offline.json)，沿用老中铁路离线快照的 JSON 结构。每笔车次记录包含开行区间、循环规则和逐站数据。时刻使用北京时间，到发跨日数以始发日为第 0 天，累计里程从始发站起算。

`schedule.startDate` 和 `schedule.endDate` 均包含在有效期内。循环规则的第 0 位对应 `startDate`，后续各位按日期顺延。V4 和 V24 的有效期从星期三开始，周期为 7 天，星期一和星期五分别对应掩码 32 和 4。两车各站里程取 20261205 版 V3 的总里程减去对应站点在 V3 上的累计里程。时刻与开行日期见[使用手册](user-guide.md#补录车次-v4-和-v24)。

服务成功解析任一路路通数据包后，按完整车次号合并快照中的缺失记录。上游包有同名记录时采用包内记录，包刷新后仍会合并缺失记录。部署更新后的快照时重启后端服务。

### 国际联运参考时刻表

V3、V4、V23、V24 的联运时刻保存在 [`server/db/timetables/international-trains.json`](../server/db/timetables/international-trains.json)。各站按站名、实际车次号、到达、出发的顺序存储，换号站的车次按到达、出发顺序记录，详情返回出发车次。`domesticStations` 标识可跳转至车站大屏的国内停站。始发和终到缺少的到发时刻用 `null`。时刻统一为 UTC+8，跨午夜时累加到发日。快照由车次详情接口提供，独立于离线车次列表及国内段开行规则。

国内站时刻和站间距离沿用现有路路通数据。联运表在二连补齐换号后的到发时刻，境外站取所列时刻表。V4 联运表的国内张家口停站沿用本项目的 11:01 至 11:07。 [V3/4 时刻表](https://zh.wikipedia.org/wiki/V3/4次列车#现行时刻表（2026年起）) [V23/24 时刻表](https://zh.wikipedia.org/wiki/V23/24次列车#现行时刻)

境外站参考铁路合作组织《国际铁路客运运价规程》的运送里程，与国内段 835 公里衔接后推算逐站累计里程。该口径下北京至伊尔库茨克为 2668 公里，开行公告公布的全程是 2666 公里。 [国际客价协约里程表](https://zh.osjd.org/api/media/resources/4518?action=download) [V3/4 开行公告](https://invest.beijing.gov.cn/english/Choose/Under/New/202611/t20261127_4959753.html)

斯柳江卡对应铁路合作组织所称的斯柳迪扬卡 1 站（Слюдянка I）。俄铁列车工作时刻表列出的伊尔库茨克客运站至斯柳江卡站里程相差 126 公里。因此 V4 在该站的累计里程为 126 公里，V3 从项目的伊尔库茨克累计里程回算，为 2542 公里。 [铁路合作组织车站名录](https://zh.osjd.org/api/media/resources/4518?action=download#page=59) [俄铁列车工作时刻表](https://railwayz.info/filez/tt/pass/msk-2020/msk-yarosl-2020.pdf#page=126)

V27、V28 沿用 20261205 版路路通的各方向国内时刻和里程，丹东换挂时刻、朝鲜段停站和里程取联运时刻表。两方向国内经由及里程不同，逐站记录的第五项直接保存各方向的累计里程。联运数据存储各站当地时刻，`foreignTimeZone` 标记境外站采用的时区。判断跨日时先把相邻时刻换算到同一时区，再比较时间。界面可按当地、北京或联运目的国的时区显示，PDF 沿用所选时区。 [V27/28 时刻表](https://zh.wikipedia.org/wiki/V27/28次列车#时刻表) [中朝联运开行公告](https://www.beijing.gov.cn/gate/big5/www.beijing.gov.cn/fuwu/bmfw/sy/jrts/202603/t20260311_4554231.html)

V3701、V3702 的国内站序和里程取自 20261205 版路路通，只含南宁、崇左、凭祥。凭祥口岸的跨境到发与越南时刻取联运时刻表。同登、北江、嘉林距国境线分别为 5、118、162 公里，南宁至国境线为 234 公里，因此全程 396 公里。两方向均在同登换号。 [V3701/3702 时刻表](https://zh.wikipedia.org/wiki/V3701/3702次列车#时刻表) [中方站间运送里程](https://zh.osjd.org/api/media/resources/4518?action=download#page=45) [越方站间运送里程](https://zh.osjd.org/api/media/resources/4518?action=download#page=23)

呼和浩特至乌兰巴托的 V3888/V3889、V3890/V3887 沿用 20261205 版路路通的两方向国内记录。按单个分段车号或简写查询时，按所选始发日选用该方向的国内记录。二连与扎门乌德之间使用 683、684，蒙古国境内使用 033、034。国内段为 472 公里，二连至国境线为 5 公里，国境线至乌兰巴托为 714 公里，因此项目采用 1191 公里的全程参考里程。阿木嘎朗距乌兰巴托 10 公里，只在去程停靠。 [联运时刻表](https://zh.wikipedia.org/wiki/V3888/3889、V3890/3887次列车#现时时刻) [铁路合作组织里程表](https://zh.osjd.org/api/media/resources/4518?action=download) [蒙古铁路站间距离表](https://openjicareport.jica.go.jp/pdf/11234150_02.pdf#page=7)

### 代码维护约定

- 重复的数据处理和导出逻辑优先放入现有工具文件复用；车票字段顺序统一在
  `src/utils/ticketFields.js` 中维护，数据库写入与备份比较使用相同顺序。
- 二维码的尺寸、边距和颜色统一由 `src/utils/ticketShared.js` 提供，页面保留各自的生成与错误处理流程。
- 前端和后端均按共用车票字段顺序生成 JSON 数组指纹，用于识别重复车票。
- 过长的组件属性、参数列表、对象和条件表达式分行书写，保留中文文案、模板文本空白和样式值。
- 整理代码不改变功能、界面、API 路径或数据库结构；不要批量重写站点、坐标、JSON 和地图数据。

整理后可运行以下命令检查现有回归测试和两种前端构建。后端安全测试使用独立内存数据库：

```bash
npm test
npm run build
npm run build:ghpages
```

## 国内补录站维护

首批 354 站取自路路通 20270105 和项目增补车次，与更新前的站表按中文名求差集。
福安更名为福安南，电报码仍为 FAS，旧名保留地图坐标，不另编补录序号。

拼音码和电报码参考[黄河铁路网](https://www.jprailfan.com/tools/stat/)及中文维基百科车站条目。
全拼和简拼按站名读音整理。堡子湾、福临堡取各字拼音首字母，崇信、迪荡、牟山、原林、轸溪取首字拼音首字母和次字拼音前两位。
这七站的拼音码用于本地搜索。未确认的电报码保留空值。不冻泉归入玉树藏族自治州，城市码待核。
其余城市和城市码依据站点坐标、[行政区边界](https://geo.datav.aliyun.com/areas_v3/bound/100000_full_city.json)
及同区域官方站的城市分组推定，江源、姜家沿用项目历史站表。未能确定的字段保留空值。
更新官方列表时保留补录站原序号。制票搜索包含补录站，余票监控的站名建议只使用官方站表。
车站大屏可搜索补录站或直接输入站名，在线查询优先使用官方站表中的电报码；缺少电报码时尝试从 12306 当前站表获取，仍无法获取时按站名请求。

## 桌面版构建

网页和桌面版直接使用同一提交的 `src/` 和铁路查询路由。涉及账户或车票 API 的变更还需核对
`desktop/localApi.js` 的 IndexedDB 实现。

桌面版制票页下载 PDF 或 PNG 时，先校验车票和里程，通过 `/ticket/add` 存入本地历史记录，
再发起下载并重置表单。保存或生成文件失败时保留输入。在同一页面重试导出时，票面信息未变
即可复用已保存的记录。仅网页版显示“存储到账户”按钮。

在根目录运行 `npm ci` 后，首次打包或更新桌面依赖时，运行 WebStorm 的“安装桌面构建依赖”
或执行 `npm run desktop:install`。关闭正在运行的本地打包副本，选择下列运行配置之一。

| WebStorm 配置 | 命令 | 应用标识 |
| --- | --- | --- |
| 构建 CRTicket | `npm run build:desktop` | `cc.samlab.ticket` |
| 构建 CRTicket CI | `npm run build:desktop:ci` | `cc.samlab.ticket.ci` |

构建默认使用当前操作系统和 Node.js 架构。可追加 `-- x64` 或 `-- arm64` 指定架构。
构建任务共用 `desktop/dist/`，请依次运行。安装包输出到 `desktop-out/`。

- Windows 使用 Inno Setup 生成当前用户安装程序，编译器随桌面构建依赖安装。
- macOS 使用 iconutil、codesign 和 hdiutil 生成 Apple Silicon DMG，当前使用本机临时签名。
- Linux 使用 dpkg-deb 生成 amd64 或 arm64 的 Debian 包。
- 正式版与 CI 版分别使用 `desktop/icons/main.png` 和 `desktop/icons/ci.png`，来源为 Android 对应的启动图标前景和背景。软件内部使用原有的白底 `public/Picture1.png`。

推送任意分支或手动运行 Build desktop packages 时，GitHub Actions 构建五个 CI 包。
发布工作流按指定标签构建五个正式版包，核对附件后与网页 ZIP 一同发布。

### 桌面版检查更新

正式版在根组件挂载后静默检查更新，主进程限制每次启动只自动检查一次。首页和制票页版本号旁的“检查更新”可复用进行中的检查并显示结果。
下载进度由根组件统一展示。CI 包不包含更新模块或预加载脚本，网页也不提供入口。
构建时将根目录 `package.json` 的版本写入正式版元数据 `releaseVersion`。
主进程查询 `sam28403/CRTicket` 的 GitHub 最新正式 Release，按数字分段比较版本，
按系统和机器架构匹配发布附件。Windows 和 macOS 在 ARM64 转译环境中选择 ARM64 包，
Linux 额外核对 dpkg 的原生架构。缺少对应包时停止下载。更新发布时要递增版本并保持附件命名一致。

确认下载后，安装包保存在系统下载目录的独立子目录中。下载可取消，只有大小和 GitHub 提供的
SHA-256 均匹配时才保留安装包。安装前请保存工作，也可以稍后从下载目录安装。

- Windows 启动 Inno Setup 后退出应用，按向导完成覆盖安装。
- macOS 打开 DMG 后退出应用，将 CRTicket 拖到 Applications 并确认替换。当前使用临时签名，仍须遵循系统安全提示。
- Debian 系 Linux 通过 pkexec 请求授权并运行 dpkg 安装，成功后退出应用。缺少 pkexec 时尝试系统关联的 DEB 安装器。安装失败时可在下载目录找到已校验的包。
