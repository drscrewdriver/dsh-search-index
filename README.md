# dsh-search-index（会话检索）

<p align="center" dir="auto">
  <a href="https://dshfind.com/zh/plugins/drscrewdriver/dsh-search-index?ref=badge" rel="nofollow"><img src="https://raw.githubusercontent.com/drscrewdriver/dsh-search-index/HEAD/assets/dshfind-card.svg" alt="dshfind - dsh-search-index" data-canonical-src="https://dshfind.com/api/badge/drscrewdriver/dsh-search-index" style="max-width: 100%;"></a>
</p>

DSH 插件（**0.4 线**）：**会话标题 / 内容全文检索**，运行在宿主官方 sessionSearch / sessionQuery 服务之上的体验层。插件不保存会话正文，不聚合第二份全文索引，也不依赖 dsh-reference-session-collector。0.3 及以下旧线继续使用 main 分支（自带 FTS5 索引 + DRS 通道）。

- **标题模式** —— 直接读官方会话列表与标题（sessionQuery.listSessions / readTitleSnapshots），输入即出结果；
- **内容模式** —— 调官方 sessionSearch.stream，按会话分组展示标题 + 命中片段与 mark 高亮；支持类型（用户/回复/工具 → 官方字段）、检索域（全部/活跃/归档 → 官方归档集合），日期区间映射到官方 createdAt；相关度排序由官方提供（不再提供「时间排序」与「命中展开」）；
- **命中定位** —— 点结果打开会话，经 sessionQuery.readSurface 取当前表面行并巡逻定位（locate-rows op）；冷数据分档与回溯翻页保留（turnGap > 40 🧊 / > 200 ❄️）；
- **不再提供** —— 独立 SQLite 索引、整理/深度同步/快照导入导出/doctor 诊断/设置卡；内容检索直接透传官方索引的 complete / hasMore，未建完时提示「索引仍在建，结果可能不全」。

> 所有检索与正文读取只走宿主公开服务；官方服务缺席或能力关闭时按空结果/错误码降级，不阻塞对话。

## 入口双形态（宿主代际）

0.4 宿主同时具备 sidebar.workspaces.session.menu.item 与 main 席位时走「插件页式」：侧边栏一行 + 主栏整页 + Ctrl/Cmd+K；否则回退到侧栏底部的弹窗入口。

## 路由契约

所有方法均为 POST /switch-search/api/<method>，经 loopback / trustedHosts 与同源围栏校验；enabled=false 时除自身外全部拒绝。

| 方法 | 作用 |
|---|---|
| list-sessions | 会话列表：sessionQuery.listSessions + readTitleSnapshots，归档位来自 workspaceRegistry.archivedSessionIds |
| content-search | 内容检索：sessionSearch.stream（回退 search），接受 query/limit/types/archived/from/to；返回 items/hasMore/complete/progress，命中经 readSurface 富化 turn/turnGap |
| locate-rows | 当前表面行：sessionQuery.readSurface → {seq,type,text,turn,turnGap}，只读不写 |

## 设置

| 键 | 缺省 | 说明 |
|---|---|---|
| enabled | true | 关闭后子域方法与侧栏入口全部撤下 |
| defaultMode | title | 面板默认模式：title / content |
| rememberQuery | false | 12 小时内记住上次关键词、筛选与滚动位置 |

## 开发

要求 Node >= 22、DSH >= 0.4.0-rc.1 < 0.5.0-0。

pnpm install; npm run typecheck; npm run lint; npm test; npm run build

## TUI 终端面（dsh-tui）

| 命令 | 作用 |
|---|---|
| /sfind | 检索通道状态（官方会话服务可用性、会话数） |
| /sfind <q> | 标题模式（包含匹配） |
| /sfind <q> --content | 内容模式（官方会话索引全文检索） |

## 许可

MIT
