# Changelog

## 0.10.2 (2027-01-02)

**冻结命中（压缩/改写后不在表面）：点击显示原文，并可定位替换后的行。**

- Host 新增按需路由 `hit-original`：经官方 `sessionQuery.readEvent` 取原始事件文本、`traceEvent` 取表面态与替换链终替 seq；不触碰搜索/预热热路径；服务缺失/无效输入/读失败返回 `{ok:false, code}` 不抛。
- Client 冻结命中点击不再只提示「无法定位」：面板内联展示原文（`<pre>` 可滚动），有替换链时提供「定位替换后的行」按钮，打开会话并定位到终替行（复用既有冷/过冷分档与定位流程）。
- 字典 10 语新增 `frozen.original.{hint,loading,error,jump,noRow}`。
- 测试：新增 `tests/hit-original.test.mjs`（纯函数全分支）、`tests/hit-original-route.test.mjs`（路由/降级）、`tests/client-frozen-original.test.mjs`（结构断言与 10 语键）。
## 0.10.1 (2027-01-02)

**检索结果行显示会话 UUID 与当前标题。**

- 新增 `src/client/session-identity.ts`：`sessionUuid` 去掉 `session-` 前缀展示裸 UUID；`currentSessionTitle` 以 list-sessions 的当前标题为权威、命中自带 title 兜底、空则「未命名」。
- 标题模式与内容模式每行都渲染 `.dsws_rowMeta > .dsws_uuid`（monospace、省略号、`title` 悬浮完整 sessionId）；内容命中的标题改用 `titleById` 的当前标题，避免索引文档滞后标题。
- 测试：新增 `tests/session-identity.test.mjs`（纯函数全分支）与 `tests/client-session-identity.test.mjs`（两处行渲染结构断言）；typecheck / test / lint / build / check:version 全绿。

## 0.10.0 (2027-01-02)

**恢复提示词预热：内容搜索命中后异步计算 turn 索引，冷/冻结命中重新可判定。**

- Host 新增 prewarm-hits：按 sessionId 读取当前表面事件，只在内存缓存 seq→turn 的紧凑索引（TTL 30s、最多 32 会话、单次最多 200 命中 / 16 会话、并发 2）；不再把 readSurface 放回 content-search 热路径。返回 onSurface=false 表示命中事件已被压缩/改写（冻结），不再在当面前表面。
- Client 面板命中后异步调用 prewarm-hits（限制前 100 条）补全 turnGap/onSurface；点击未预热的命中会先等待该次预热再分档。恢复冷命中确认（41–200 回合，预计页数）与过冷（>200 回合）提示；新增冻结命中分档（onSurface=false）及提示文案（10 语）。
- locate-rows 仍按需读取 surface；深加载 loadOlder 与页数预算沿用 0.9.x 实现。
- 测试：official-route 增加预热命中/缓存/冻结用例，client-host-api 增加 prewarmHits 与 classifyHit 冻结用例。

## 0.9.1 (2027-01-02)

**内容搜索热路径修复：去掉逐命中整会话读取，恢复可用性。**

- Host：content-search 不再为每个命中会话同步调用 sessionQuery.readSurface 富化 turn/turnGap（大历史下逐会话读盘导致内容搜索超时）；命中只返回官方字段；list-sessions 按会话 id+updatedAt 缓存标题，重复打开面板不再整库重读会话日志。
- Client：宿主调用超时 10s → 30s（高于宿主 15s 搜索预算），官方超时以宿主错误返回而不是客户端中止。
- 测试：official-search / official-route 更新，typecheck / lint / test / build 全绿。

## 0.9.0 (2027-01-02)

**0.4 线重建：官方 sessionSearch / sessionQuery 体验层。**

- Host 重写为官方服务薄适配：/switch-search/api 只保留 list-sessions、content-search、locate-rows 三个 op；list-sessions 走 sessionQuery.listSessions / readTitleSnapshots + workspaceRegistry.archivedSessionIds；content-search 走 sessionSearch.stream（回退 search），命中经 readSurface 富化 turn/turnGap，并透传 hasMore / complete / progress 与官方 SESSION_SEARCH_* 错误码；locate-rows 走 readSurface。
- 删除独立 SQLite FTS5 引擎、同步 / 整理 / 深同步 / 快照 / doctor / 设置桥与 DRS HTTP / 进程内通道；依赖清空，peer 收窄到 >=0.4.0-rc.1 <0.5.0-0，engines.dsh 同步收窄（Node >=22）。
- Client：面板改用官方命中字段与 highlights（UTF-16 span → mark.dsws_hl），删除排序 / 展开 / 索引运维 / 诊断 / 设置卡与删除按钮；移除 card.tsx、guide*.tsx、bridge-scope.ts 及 DRSC 文案；字典精简为 58 个在用键（10 语）。
- 测试：删除旧引擎 / DRS / BDD 测试，新增 official-search / official-rows / official-route / client-highlight；typecheck / lint / test / build 全绿。
- 仓库从 main 重建 feat/0.4-only 分支（原 0.4-only 尝试的提交不可达）。

## 0.8.44 (2026-12-18)

**bundle 列表磁贴图标转正：新增 icon.svg，package.json 声明 `icon` 字段。**

- 新增 `icon.svg`（固定色，经宿主 `<img>` 渲染为 bundle 列表磁贴）。
- `package.json`：新增 `"icon": "icon.svg"`，`files[]` 收录 `icon.svg`。

## 0.8.44-rc.1 (2026-12-18)

- 预发布：bundle 列表磁贴图标转正（新增 icon.svg + package.json `icon` 字段 + files 收录）；正式版为同构建双发。

## 0.8.43 (2026-12-16)

- 宿主 0.3.0-rc.2：4 条 host peer 枚举尾部补 `0.3.0-rc.2`（dsh-client-locale、dsh-client-ui-settings、dsh-client-ui-settings-general、dsh-client-ui-slots）。

## 0.8.42 (2026-12-14)

- 新特性：标题检索新增会话 id / UUID 命中——查询串可直达 UUID，带 `session-`/`session_` 前缀时剥离前缀再比；纯标题/cwd 命中语义不变。

## 0.8.42-rc.1 (2026-12-14)

- 预发布：标题检索新增会话 id / UUID 命中（查询带 `session-`/`session_` 前缀时自动剥离后再比一次），正式版为同构建双发。

## 0.8.41 (2026-12-14)

- B 切片：BDD 镜像 `bdd/tui-command.feature` 对应 `src/tui-command.ts`；本版无额外内容提交。

## 0.8.41-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/tui-command.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.40 (2026-12-14)

- B 切片：BDD 镜像 `bdd/index.feature` 对应 `src/index.ts`；本版无额外内容提交。

## 0.8.40-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/index.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.39 (2026-12-14)

- A 切片：BDD 镜像 `bdd/host/settings-bridge.feature` 对应 `src/host/settings-bridge.ts`；本版无额外内容提交。

## 0.8.39-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/settings-bridge.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.38 (2026-12-14)

- B 切片：BDD 镜像 `bdd/host/index/sync.feature` 对应 `src/host/index/sync.ts`；本版无额外内容提交。

## 0.8.38-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/index/sync.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.37 (2026-12-14)

- B 切片：BDD 镜像 `bdd/host/index/snapshot.feature` 对应 `src/host/index/snapshot.ts`；本版无额外内容提交。

## 0.8.37-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/index/snapshot.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.36 (2026-12-14)

- B 切片：BDD 镜像 `bdd/host/index/schema.feature` 对应 `src/host/index/schema.ts`；本版无额外内容提交。

## 0.8.36-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/index/schema.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.35 (2026-12-14)

- A 切片：BDD 镜像 `bdd/host/index/rebuild.feature` 对应 `src/host/index/rebuild.ts`；本版无额外内容提交。

## 0.8.35-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/index/rebuild.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.34 (2026-12-14)

- B 切片：BDD 镜像 `bdd/host/index/peers.feature` 对应 `src/host/index/peers.ts`；本版无额外内容提交。

## 0.8.34-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/index/peers.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.33 (2026-12-14)

- B 切片：BDD 镜像 `bdd/host/index/extract.feature` 对应 `src/host/index/extract.ts`；本版无额外内容提交。

## 0.8.33-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/index/extract.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.32 (2026-12-14)

- C 切片：BDD 镜像 `bdd/host/index/engine.feature` 对应 `src/host/index/engine.ts`；本版无额外内容提交。

## 0.8.32-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/index/engine.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.31 (2026-12-14)

- A 切片：BDD 镜像 `bdd/host/index/drs-source.feature` 对应 `src/host/index/drs-source.ts`；本版无额外内容提交。

## 0.8.31-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/index/drs-source.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.30 (2026-12-14)

- B 切片：BDD 镜像 `bdd/host/index/drs-local.feature` 对应 `src/host/index/drs-local.ts`；本版无额外内容提交。

## 0.8.30-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/index/drs-local.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.29 (2026-12-14)

- B 切片：BDD 镜像 `bdd/host/index/drs-contract.feature` 对应 `src/host/index/drs-contract.ts`；本版无额外内容提交。

## 0.8.29-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/index/drs-contract.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.28 (2026-12-14)

- B 切片：BDD 镜像 `bdd/host/index/doctor.feature` 对应 `src/host/index/doctor.ts`；本版无额外内容提交。

## 0.8.28-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/index/doctor.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.27 (2026-12-14)

- A 切片：BDD 镜像 `bdd/host/index/archive-source.feature` 对应 `src/host/index/archive-source.ts`；本版无额外内容提交。

## 0.8.27-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/host/index/archive-source.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.26 (2026-12-14)

- B 切片：BDD 镜像 `bdd/config.feature` 对应 `src/config.ts`；本版无额外内容提交。

## 0.8.26-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/config.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.25 (2026-12-14)

- C 切片：BDD 镜像 `bdd/client/title-filter.feature` 对应 `src/client/title-filter.ts`；本版无额外内容提交。

## 0.8.25-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/title-filter.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.24 (2026-12-14)

- B 切片：BDD 镜像 `bdd/client/star-row-copy.feature` 对应 `src/client/star-row-copy.ts`；本版无额外内容提交。

## 0.8.24-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/star-row-copy.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.23 (2026-12-14)

- A 切片：BDD 镜像 `bdd/client/query-history.feature` 对应 `src/client/query-history.ts`；本版无额外内容提交。

## 0.8.23-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/query-history.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.22 (2026-12-14)

- B 切片：BDD 镜像 `bdd/client/platform.feature` 对应 `src/client/platform.ts`；本版无额外内容提交。

## 0.8.22-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/platform.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.21 (2026-12-14)

- B 切片：BDD 镜像 `bdd/client/panel.feature` 对应 `src/client/panel.tsx`；本版无额外内容提交。

## 0.8.21-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/panel.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.20 (2026-12-14)

- B 切片：BDD 镜像 `bdd/client/locate.feature` 对应 `src/client/locate.ts`；本版无额外内容提交。

## 0.8.20-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/locate.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.19 (2026-12-14)

- A 切片：BDD 镜像 `bdd/client/locate-hud.feature` 对应 `src/client/locate-hud.ts`；本版无额外内容提交。

## 0.8.19-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/locate-hud.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.18 (2026-12-14)

- C 切片：BDD 镜像 `bdd/client/locales.feature` 对应 `src/client/locales.ts`；本版无额外内容提交。

## 0.8.18-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/locales.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.17 (2026-12-14)

- B 切片：BDD 镜像 `bdd/client/index.feature` 对应 `src/client/index.ts`；本版无额外内容提交。

## 0.8.17-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/index.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.16 (2026-12-14)

- B 切片：BDD 镜像 `bdd/client/host-api.feature` 对应 `src/client/host-api.ts`；本版无额外内容提交。

## 0.8.16-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/host-api.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.15 (2026-12-14)

- A 切片：BDD 镜像 `bdd/client/guide.feature` 对应 `src/client/guide.tsx`；本版无额外内容提交。

## 0.8.15-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/guide.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.14 (2026-12-14)

- B 切片：BDD 镜像 `bdd/client/guide-steps.feature` 对应 `src/client/guide-steps.ts`；本版无额外内容提交。

## 0.8.14-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/guide-steps.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.13 (2026-12-14)

- B 切片：BDD 镜像 `bdd/client/card.feature` 对应 `src/client/card.tsx`；本版无额外内容提交。

## 0.8.13-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/card.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.12 (2026-12-14)

- B 切片：BDD 镜像 `bdd/client/bridge-scope.feature` 对应 `src/client/bridge-scope.ts`；本版无额外内容提交。

## 0.8.12-rc.1 (2026-12-14)

- 预发布：BDD 镜像 `bdd/client/bridge-scope.feature` 与本切片同 commit；正式版为同构建双发。

## 0.8.11 (2026-12-14)

**重打 0.8.11：0.8.10 的 tag CI 因 lockfile 未随 peer 声明重生而红。**

- pnpm-lock.yaml 随放宽后的 peer specifier 重生成：CI 的 pnpm install --frozen-lockfile 不再报 ERR_PNPM_OUTDATED_LOCKFILE。
- 代码与声明面与 0.8.10 一致。
- 验证：pnpm install --frozen-lockfile --lockfile-only 退 0；version-guard --check 退 0。

## 0.8.10 (2026-12-13)

**0.3.0-rc.1 兼容声明：宿主上界与 React peer 一并放宽。**

- 声明面：engines.dsh 上界统一到 <0.4.0-0（0.3.0-alpha.1 / 0.3.0-rc.1 放行，0.4 明确不承诺）。
- React peer 按实测判据放宽为 ^18.2.0 || ^19.0.0（无自带副本，无 ReactDOM.render / hydrate / findDOMNode / 字符串 ref / 函数组件 defaultProps 命中）。

## 0.8.7 (2026-12-01)

**同步 CPU 空转修复（issue #7）：稳态归零、单轮预算摊平、可观测。**

- **触发合并（F1）**：`list-sessions` RPC 不再直接 `poll()` 一整轮全量同步，改为 `sync.request('ui')`——与上轮起点间隔不足 `minPassGapMs`（默认 2s）的请求合并到窗口末尾。面板连点 N 次不再等于 N 轮全量列举（这是「持续空转」的直接来源：同步成本挂在 UI 刷新频率上）。
- **脏标记驱动（F2）**：定时器改为「有 `session/event` 写入 / 有预算欠账」才起轮，否则只在 `fullScanEveryMs`（默认 5min）兜底窗口到点后扫一次，防离线外部写入漏检。定时器最小间隔 5s → 15s。空闲 5 分钟应看到 `passesLastMinute == 0`。
- **单轮重读预算（F3）**：宿主每 `readSession()` 内部都要重新列举整个语料（`corpus.load() → listPersisted()`），所以「一轮读 K 个」的真实代价是 O(K×N) 而非 O(K)。预算（`maxReadsPerPass`，默认 64）把单轮真·IO 钉住，欠账进 `retryQueue` 下一轮优先处理（去重、不丢、不重读，最终 pending 归零）。**诚实边界**：预算只摊平单轮时长与事件循环占用，不降低总开销——彻底消除需宿主侧改 `corpus.load()`。
- **观测（F4）**：`status` / `doctor` 新增 `pending` / `lastPassMs` / `lastListMs` / `lastReadCount` / `passesLastMinute`；`lastListMs > 200ms` 时日志提示宿主无列表缓存，升级到 `dsh >= 0.2.3-alpha.1` 可再省一半（上游 `4fb2e4d4fd` 已加 revision 键缓存）。
- **顺带（F5）**：单轮内 `engine.listIndexedSessions()` 由 2 次降为 1 次。
- **回退开关**：`syncDirtyOnly: false` 完全退回 0.8.6 行为（每周期必跑一轮）。
- 新增配置键：`minPassGapMs` / `maxReadsPerPass` / `syncDirtyOnly` / `fullScanEveryMs`（均 volatile，设置卡可读可写、改值热生效）。
- 测试：新增 `tests/sync-trigger.test.mjs`（连点合并）、`tests/sync-dirty.test.mjs`（脏轮决策 + 回退开关）、`tests/sync-budget.test.mjs`（200 会话 / 64 预算：单轮读数、pending 单调下降、零重读）。

## 0.8.6 (2026-12-01)

**标题搜索两处筛选失效修复（issue #6）：归档 chip 判据拿不到字段、关键词非空时日期区间被绕过。**

- **归档位从未离开宿主**：`list-sessions` 有两条互斥返回路径（索引热路径 / 宿主 `sessionQuery` 兜底），此前都没有输出 `archived`。客户端 chip 判据是 `item.archived !== true` / `=== true`，字段缺省 ⇒「活跃」等于「全部」、「归档」恒空。热路径补 `archived: session.archived === true`（引擎早已产出该位）；兜底路径用运行时已有的 `runtime.registry().archivedSessionIds` 补，Set 查找避免大队列 O(n²)。
- **日期区间被整段绕过**：原实现关键词非空时从 `byDomain` 重新起算，丢掉已算好的 `byDate`。三段串联（归档域 → 日期 → 关键词）现由新增 `src/client/title-filter.ts` 的纯函数单点持有，面板只调用不重算。
- 兼容语义不变：`archived` 缺省的旧行仍按「活跃」对待。
- 测试：新增 `tests/switch-list-sessions-archived.test.mjs`（两条返回分支各一例，修复前红）、`tests/client-title-filter.test.mjs`（归档三态 × 关键词 × 日期矩阵 7 例）。

## 0.8.3 (2026-11-26)

**设置卡底栏 Star 快车道：★ 直接打开仓库页（不再只静默收起），隐藏独立成 ×。**

- 新增 `src/client/star-row-copy.ts`（由 `_tools/star-row/sync.mjs` 从 kit 真源生成，禁手改）：GitHub 图标 + owner/repo 链接 ｜ 求星话术 ｜ ★ CTA ｜ × 隐藏。
- **修 S 档旧缺陷**：点 ★ 此前写成 `starDismiss()`，与「别打扰我」合流，仓库页一次都没打开过。现在 ★ 走锚点 click 打开 `REPO_URL`（不写 dismissed），× 才写 `dsh.star.<ns>.dismissed=1` 并收话术与两钮；链接段永留。
- 真源 `STAR:EXTENDED` 段单源维护，A/L 档副本由 sync 整段剥除，已发布 A/L 仓零 diff。
- 文案 10 语按 `documentElement.lang` 前缀自选，不依赖宿主 locale 服务；样式只走 `--dsw-alias-*` 令牌与 `currentColor`，零硬色。
- 契约测试改写：旧断言「点 ★ 只收话术」本身把缺陷锁成了契约，改为「★ 打开仓库页且不写 dismissed / × 才隐藏」。

## 0.8.1 (2026-11-25)

- feat(guide): 「重新查看引导」入口从卡底移到卡顶（`GuidePanel` 之前），并恒定渲染——原来展开与收起两个分支都把它排在内容末尾，收起引导后入口会跳到底部。跳过标记与三步正文逐字未动（`dsh.guide.search-index.skipped`）。

## 0.8.0 (2026-11-24)

- **新增首次使用引导（3 步）**：设置卡顶部三步——先建索引再搜索、两个入口（插件页式侧栏行 + 主栏结果页）、搜不到看状态条。底部恒定重开入口；Skip 与「开始使用」都写 `dsh.guide.search-index.skipped`。
- **引导十语外壳**：七个外壳词自带 zh·en·ja·ko·fr·de·it·ru·es·pt，按 `<html lang>` 取词、认不出落 en；步骤正文 zh/en，其余语种回退 en。
- **与 issue #5 契约对齐**：`tests/drs-missing.test.mjs` 原断言宿主 `error` 含中文散文，而该契约早已删除（宿主只出 `{ code, detail }`，本地化由 client 按码查 `panel.contentErr.*` 字典）。改为断言「宿主不再随 error 下发散文」+「detail 必须回传」，测试重新符合真实行为。
- **bundle 依赖白名单补 `react/jsx-runtime`**：引导件是 .tsx，构建产出该 specifier；它与 `react` 同域同版本，属基线依赖，`client-store` 的「非基线 require」守卫仍只放行宿主已提供的 react 两类。
- **附带语言守卫棘轮**：硬编码 CJK 计数只降不升，引导两文件按设计登记白名单。
- **全量**：全部测试通过（含新增 locale-guard）。

## 0.7.28

**drs 失败面错误码化收口（issue #5）：宿主停拼散文，失败响应 `{ ok:false, code, detail }`，非 zh locale 面板不再混排。**

`content-search` 失败时宿主曾在 `error` 字段里拼 7 档中文散文（`messageForDrsFailure`），非 zh locale 的面板拿到的是英文模板（`panel.contentErr.*` 按码本地化，PR #3）内嵌中文散文的混排输出。本版删除该函数与 `error` 字段：

- **宿主契约**：失败响应只出 `{ ok:false, code, detail }`——`code` 是既有的 7 档档位（browser-access-denied / drs-http-unreachable / drs-http-error / drs-not-activated / drs-missing / drs-empty / drs-schema-mismatch），`detail` 是原始分诊细节（此前 `（…）` 括号后缀的内容），不再有任何宿主侧加工。
- **client 接线**：`{error}` 插槽的数据源从宿主散文换成宿主 `detail`；10 locale × 7 码共 70 条 `panel.contentErr.*` 模板**零改动**（占位符不变）。卡片档位说明（`card.drsReason.*`）本就不消费细节，不受影响。
- **⚠ 字段变化（对外可见）**：直接调 `content-search` 端点的消费方注意——失败分支的 `error` 字段（中文散文）已移除，改读 `detail`（原始细节）。诊断台账（issue #4）记录形状 `{ code, detail, op, at }` 不变。

## 0.7.27

**语料补齐首批（search-index-locale-live-audit 计划 task_9，所有者拍板）：7 语 ×20 个高频可见键，英文中间态从核心交互面退场。**

计划 `.agents/plans/search-index-locale-live-audit/` 的审计结论（宿主源码 0.2.0-rc.2 一手取证）：切换实效由宿主 outlet revision 机制天然保证（每个 slot outlet 订阅 locale revision，切换即全 outlet 重渲染，seat 调用时现读 active locale）——插件侧订阅（候选项 A）与回退链改造（候选项 B）均为重复通道/死路径，不进。唯一真实观感缺口是**覆盖率**：7 语（ja ko fr de it ru es）各缺 61 键（~32%），其中 32 键是 panel/card 运行期可见键，缺键经宿主链落 **en** 中间态（译语+英文混排，非 zh）。

本版补首批 20 键 × 7 语（zh/en 为锚，逐条对齐各语既有术语）：

- **panel 状态条 3 键**：`panel.index.count`（索引 {n}）/ `panel.index.none` / `panel.index.rebuilding`（整理中 {done}/{total}）——面板首屏稳定可见。
- **筛选/标签 4 键**：`domain.all` / `tag.archived` / `date.from` / `date.to`。
- **回溯 HUD 6 键**：`hud.progress·done·jump·fail·retry·close`——超长会话回溯加载时的高频面。
- **冷数据徽标与确认 6 键**：`cold.badge.hint` / `cold.confirm.body·ok·cancel` / `toocold.badge.hint` / `toocold.hint`。
- **深度同步按钮 1 键**：`card.deepSync.btn`。

术语对齐：ja/ko 保留「整理／정리」（与 `panel.deepSync.rebuild` 一致），fr/de/it/ru/es 沿用各自 Reconstruction/Neuaufbau/Ricostruzione/Пересборка/Reconstruyendo 词根；跳转/回溯分别对齐各语 `panel.locate.ok` 的动词（ジャンプ/이동/Atteindre/Springen/Salta/Перейти/Saltar）；关闭/取消复用 `panel.footer.close` 与各语惯例。占位符与 zh 逐一对应（守卫钉死）。

**覆盖率守卫**（`client-locales.test.mjs` 新增 2 用例）：① 首批 20 键十语在场 + 占位符奇偶；② 覆盖率地板——七语 Partial 各 ≥150 键（191 的 ~78%），防倒退，后续批次随批抬高。

门禁：`tsc --noEmit` 0 error；`npm test` 全链 fail 0（含新增 2 用例，locales 套件 10→12）。

余量分期：61−20=41 键待后续批次（可见 12 键：card.deepSync.hint/drs/rebuilding、card.corpusSource(.desc)、card.mode.drs/native、card.drsBaseUrl(.desc)、card.drsStatus.up/down/reading；不可见 29 键：card.meta/drsReason 组、panel.contentErr 组等），分期计划在计划 findings 留档。

## 0.7.26

**面板本地化接线（PR [#3](https://github.com/drscrewdriver/dsh-search-index/pull/3) 合并 + follow-up 实现）：宿主 locale 不再被面板裸中文串旁路。**

astyd256 在 PR #3 里定位并修复了根因：slot 组件不保证从 props 拿到 `t`，`translate()` 此时任 fallback 直接落到 zh 字典——宿主切 en/ru 后面板仍整面中文。修复 = `apply()` 时 `locale.bind(NS)` 绑定插件自己的命名空间为默认席位（`bindDefaultSeat`），`translate()` 回退链变为 **props `t` → defaultSeat → zh 字典 → key**（`typeof locale.bind === 'function'` 守卫降级，旧宿主安全；props 传入的 `t` 仍优先）。

Follow-up（顺着同一思路收口面板全部可见中文）：

- **纯接线 2 处**：`panel.tsx` 的 `'读取会话列表失败'` / `'搜索失败'` 绕过了字典里已有的 `panel.sessionsError` / `panel.contentError` ——新增 bare 变体键（fallback 场景无 error 可填，复用带参键会渲染悬挂冒号）。
- **新键 11 个 × 10 语**：panel 的 `unknownError` / `indexUnreachable`（长句）/ `locate.pending·ok·miss`（定位 HUD 三态）+ card 的 `indexStatus.requestFailed / readFailed / readFailedHint（{error}） / retry`。zh 照抄原串为 canonical（`LocaleKey` 自动入类型），其余 9 语同步补齐。
- **契约测试**：`client-locales.test.mjs` 新增 2 用例——11 键 zh 存在 + en 占位符奇偶；panel.tsx / card.tsx **排除注释后无裸 CJK 运行时串**（两文件注释密集，剥离规则限行首注释形态）。

门禁：`tsc --noEmit` 0 error；`npm test` 全链 fail 0（含新增 2 用例）；`npm run build` 后 lib/client.js 含 defaultSeat 机制与新键。

## 0.7.24

issue [#4](https://github.com/drscrewdriver/dsh-search-index/issues/4) 的第二段：0.7.22 解决了「这一次的失败原因能显示」，这版解决「连续踩坑时怎么把现场带走」。

报 issue 的人拿不到宿主日志 —— 那是进程内的东西。所以诊断必须能在**界面上**完成并**整段带走**。

### 异常台账（`src/host/index/doctor.ts`）

- 内存环形缓冲（50 条），记录每次 `content-search` / `index-deep-sync` 失败的**档位 + 原始 detail + 时刻**。
- **同档位同 detail 只累加计数**：一次搜索会打多次请求，同一个「投影库未建立」几秒内能出现十几次；逐条记会让台账被同一件事塞满，看不出「先后踩了不同的坑」。不同 detail 视为不同的坑（它们要跑的命令不同）。
- 不写盘、重启即清 —— 台账是排查现场，不是审计日志。

### 排查编排（`diagnose` / `renderDoctorReport`）

把「探针现状 + 台账」编排成一份 Markdown 报告，**由因到果**排序，不是由严重到轻：

1. 依赖包能否解析 → 2. DRSC 是否**激活**（装得上 ≠ 激活）→ 3. 投影库文件在不在 → 4. schema 版本 → 5. 宿主是否禁了浏览器访问 → 6. 当前实际通道 → 7. 本地索引 → 8. 历史失败。

每一步都给：**观测到的值**（原样，不美化）+ **为什么重要**（一句话）+ **下一步可执行命令**。命令按平台给（Windows `dir` / POSIX `ls -la`），不是「请检查配置」这种无法执行的措辞。

几条刻意的边界：
- `drs-missing`（包都没装成）时**不再喊「加插件」** —— 那是错的动作，先查解析；
- `drs-schema-mismatch` 只给升级命令，**绝不给清库**（本插件从不清用户投影库）；
- `browser-access-denied` 标 **warn 不标 fail** —— 那是桌面版的既定行为，不是故障；
- `ok` 的步骤**不带 why** —— 「通过却像有问题」的误读比不给解释更糟。

### 面板入口

页脚新增「诊断报告」按钮：生成报告 → 复制到剪贴板 → **顺手清台账**（用户已经贴进 issue 了，留着只会让下次报告带着上一轮的旧失败，干扰判断）。剪贴板被拒时（非安全上下文 / 无权限）把报告打到浏览器控制台，至少能手动捞。

### 契约

新增两条路由方法：`doctor`（返回 `{ ok, report, steps, failures }`，`report` 是整段 Markdown）与 `doctor-clear`（清台账）。客户端只负责复制，**不在浏览器里重拼一份** —— 两边各拼一份迟早分叉。

### 测试

新增 21 条（`tests/doctor.test.mjs`）：台账 6 条（重复合并 / 不同 detail 分开 / 容量淘汰 / 倒序 / 跨 detail 汇总 / clear）+ 编排 11 条（各档位的命令形态、平台差异、错动作拦截、ok 不带 why）+ 报告 4 条（结论前置量化、fail 带命令与解释、台账段、无台账不出空标题）。全量 106 passed / lint 干净 / typecheck 干净。

- i18n: add Portuguese (pt-BR) locale — runtime dictionary, package metadata and README/INSTALL/CHANGELOG mirrors.

## 0.7.23

> 0.7.22 因 npm registry 的 staged-publish 元数据残留（`409 Cannot publish over previously staged version`，同 npm/cli#9889）无法落地，改用 0.7.23 发布。**代码与 0.7.22 完全一致**，本条只为让版本号能落地。

## 0.7.22

issue [#4](https://github.com/drscrewdriver/dsh-search-index/issues/4)（内容搜索不可用）的处理结果：**失败原因此前抓到了但没显示**，这版把三处断链全部接通。报告里那句「装了 dsh-reference-session-collector 还是失败」之所以无从下手，根因不在 DRS 本身，而在诊断信息到不了用户眼前。

- **`detail` 被丢在宿主侧**：`contentSearch` 的 catch 调 `messageForDrsFailure(failure.code)` **没传 `failure.detail`** —— 而 `detail` 恰恰是唯一的分诊依据（`未找到投影库：<完整路径>`、`投影库无法打开：<权限/损坏原因>`、`投影库缺少 meta.schema_version（首轮同步没跑完）`、`投影库内尚无会话行`）。它只进了宿主日志，日志在宿主进程里，报 issue 的人拿不到。现在随 error 一起回传。
- **三档文案吞掉 detail**：`drs-empty` / `drs-not-activated` / `drs-missing` 的兜底文案完全不带 `{detail}` 后缀，而这正是最常命中的三档。补齐。
- **客户端九语无 `{error}` 占位**：`panel.contentErr.*` 的七条文案里，除 `drs-http-error` 外全都没有占位符 —— 即使宿主把 detail 传上来，`translate()` 也无处可插。九语 63 条全部补上。
- **深度同步的失败原因此前完全不可见**：宿主半边一直把原因存进 `deepSync.error`，但面板只画「同步失败」四个字。现在列表区渲染可见的失败块（原样展示原因 + 「重试同步」按钮，复用既有 `startDeepSync`，不新开启动路径），按钮 `title` 在失败时也换成具体原因。
- **顺带补掉一处既有缺口**：`panel.deepSync.*` 六条键此前只有 zh / en，另外七种语言一直靠 zh 回退（那七种语言的用户看到的是中文按钮）。九语补齐。
- 新增测试 9 条：`client-panel-deepsync-error`（4，钉「失败原因必须在界面上可见」——数据在、渲染缺的缺陷形状）、`drs-detail-surface`（5，钉 detail 从 catch 到 UI 的四段链路，含「无 detail 时不留空括号」）。全量 86 passed / lint 干净 / typecheck 干净。

## 0.7.21

- **「保留搜索历史」开关（出厂关）**：再次打开搜索面板时，恢复上次的关键词、检索域、类型筛选、日期范围、面板模式与**列表滚动位置**，覆盖「搜到多个结果、逐个点开确认、回来接着看」这条路径。开关在设置卡「默认搜索模式」下方，出厂 **关**——不改变升级前的行为，也符合「记忆用户输入需要在设置里被同意」。关闭时不写任何快照，并清掉已有快照（否则「关→开」会恢复一个关之前的旧现场）。
- **12 小时 TTL**：没有 TTL 时，隔几天打开看到上次的关键词，第一反应是「搜索坏了」。过期快照在读取时顺手清除。
- **只存检索意图，不存过程态**：冷数据确认卡（`pendingCold`）、深回溯进度（`deepProgress`）、定位巡逻态（`locateStatus`）都是进行中的动作，恢复它们会把用户拖回半截弹窗。快照结构带版本号，字段变更即丢弃旧结构而不是尽力兼容。
- **滚动恢复等异步落定**：内容模式重开会重新发一次 `content-search`，`loading` 期间渲染的是状态行、列表节点还不存在。恢复 effect 依赖 `activeContent.status`，等 `ready` 才写 `scrollTop`；写入前按 `scrollHeight - clientHeight` 收敛（期间删过会话会让行数变少，原位置越界）。
- **两路写盘**：筛选变更防抖 300ms（覆盖「改完就按 F5」）+ 卸载前补写（覆盖「改完立刻点结果 → 面板卸载」这条主路径，此时防抖往往还没落地）。卸载路径读 `latestRef` 而不是闭包里的 state，避免丢掉最后 300ms 内的修改。
- 面板 chips 行尾新增「清除」按钮（仅开关开且存在可清除内容时出现），一键回到空白检索。
- 存储用 `localStorage`（与既有 `sortBy` / `groupMode` 同款），隐私模式或配额异常时静默降级为「不记忆」，不影响搜索本身。
- 文案 9 语全量补齐（`card.rememberQuery*` / `panel.history.clear*`）。

## 0.7.20

- **修复 peer range 让安装器解不出 rc**：0.7.18 把四个 `@deepseek-ai/dsh-client-*` peer 从精确枚举改成有界区间 `>=0.1.0-rc.2 <0.3.0-0`，但 node-semver 只在**共享边界元组**时才让预发布版满足区间——`0.2.1-rc.5` 对 `<0.3.0-0` 的边界是 `0.3.0`，元组不同，于是判定不满足（实测 `semver.satisfies('0.2.1-rc.5','>=0.1.0-rc.2 <0.3.0-0') === false`）。结果 pnpm/npm 装不上 peer，CI 在 install 阶段就红（`ERR_PNPM_OUTDATED_LOCKFILE` / `ETARGET` / `EUSAGE`）。本版把 peer 恢复为精确枚举，`engines.dsh` 保留有界区间——宿主读它时用 `includePrerelease`，只有 npm 解析器需要枚举。**纯元数据修复，运行时代码零 diff**。

## 0.7.19

- 终端面（dsh-tui / Desktop 命令面板同源）：/sfind 终端面（--title/--content 双模）。

## 0.7.15

- **深度同步的落定判据跟上 DRSC 0.2.6 的单轮预算**：`syncing=false` 不再等于「扫完了」——DRSC 给单轮加了时间预算，一轮可能只处理一部分并把剩余记在 `last_sync.deferred`。只看 `syncing` 会把「预算用完」当成落定，接着用**残缺语料**重建本地索引，而那正是深度同步要防的事。现在判据是 `syncing === false && deferred === 0`；旧 DRSC 无该字段 ⇒ 按 0 处理，**新旧两版行为逐行一致**（所以本版可先于 DRSC 0.2.6 发）。180s 等待上限不变，超时仍如实记 `drsSettled:false` 后继续整理。

## 0.7.12

- **搜索冷数据区分与深度回溯定位**：内容命中按回合距分三档——目标距会话最新回合 `turn_gap ≤40` 热（直达）、`41..200` 冷（会话名后标 🧊，点击先弹面板内联确认卡）、`>200` 过冷（标 ❄️，仅打开会话不自动回溯）；已在 DOM 的命中（用户手动翻过页）走 `probeHitInDom` 秒跳豁免。回合富化**零改 DRSC**：进程内臂只读 SQL（`segments.turn` + `sessions.turn_count`），HTTP 臂走 `op=session` 现成 `turn` 字段；富化失败降级 `turnGap=undefined` 按热处理，绝不影响搜索本身。
- **深加载引擎**：官方消息轨同源——翻页优先点宿主「加载更早记录」按钮（原生视图触发面）、退 `conversation.loadOlder()`；定位单元换官方锚点 `[data-chat-anchor-key]`（旧 `MESSAGE_TAGS` 白名单在宿主正文上命中 0，热/冷都沉底的根因）；运行时测页宽 P 后按 `ceil(gap/P)+1` 收紧预算，命中即停；硬封顶 60s / 40 页。
- **回溯 HUD 浮窗**（命令式挂 body，独立于面板生命周期——`open()` 会关面板）：回溯中显「n/pages」+取消；落定**不自动消失**——成功停驻给「跳转（forceLand 立即补滚+高亮）/取消」，未命中给「再试一次（追加翻页预算）」，最多 2 轮重试（每轮在末次预算上加首轮量、硬顶 40 页；显式预算豁免页宽收紧），轮次用尽即终态只剩「关闭」。配色走宿主真实令牌（`--dsw-specific-tip` 等），浅色主题不发黑。
- 契约扩展：`DrsSearchHit`/`HostContentHit` 加 `turn?`/`turnGap?`/`onSurface?` 可选字段（向后兼容）；文案 zh/en 新增 11 键（冷/过冷徽标提示、确认卡、toocold 提示、hud.progress/done/jump/fail/retry/close）。
- 真机回归：冷命中确认→回溯→跳转全链路、热命中直达、二次点击秒跳、失败重试继续往深翻。

## 0.7.11

- **DRSC 未激活检测与激活命令提示**：宿主 bundles 激活只扫 profile 顶层 `dependencies`（`dsh.pluginDependencies` 声明宿主不消费），DRSC 作为本包 npm 传递依赖「装得上、不激活」：包可解析但同步/路由不启动，投影库永远不更新。现在 HTTP 探针拿 404 时新增档位 `drs-not-activated`，`search-status` 附 `notActivated` 字段（即使进程内接穗成功也如实标记），设置卡/面板提示直接给出 `dsh plugin --profile <name> add dsh-reference-session-collector` + 重启宿主。
- `classifyDrsFailure`：404 从 `drs-http-error` 拆出为独立档 `drs-not-activated`（处置动作不同：404=激活插件，其它=查 DRS 健不健康）；`contentTransport='http'` 档下 404 同样直抛此码。
- 九语字典各新增 3 键（`card.drsReason.drs-not-activated` / `card.drsStatus.inactive` / `panel.contentErr.drs-not-activated`），字典契约用例同步扩展到 21 键。
- 新增路由级用例 2 例（未激活接穗标 notActivated / 未激活+无库时档位合并）与通道分派用例 4 例（404 档位、探针、降级、强制 http）；全量 **59 例**。

## 0.7.10

- 九语文案补全：`contentTransport` 设置行、三档通道标签、状态行「当前通道」与六档诊断（`card.drsReason.*` / `panel.contentErr.*`）此前只有 zh/en，其余 7 语靠 zh 回退；现 ja/ko/fr/de/it/ru/es 全部补齐，共 18 键/语。
- 新增字典契约用例：九语字典必须带齐 18 个通道/诊断键，且 `{mode}` / `{error}` 占位符与 zh 逐字一致（`tests/client-locales.test.mjs` 现 8 例）。

## 0.7.9

- 修复启动窗口期 `search-status` 报错 `switch-search: index engine is not open`：引擎在 `setImmediate` 后才 open，而设置卡启动即轮询。现与 `index-status` 同口径用 `engine.isOpen` 判据，启动瞬时也返回可用响应。
- 新增路由级端到端契约 `tests/index-route.test.mjs`（4 例）：最小 fake host 装载 `apply()` 后直接调 `/switch-search/api/*`，在「宿主 403」现场下断言 `content-search` 降级并返回真实命中、`search-status` 报 `mode:'in-process'`、`http` 档仍可复现旧行为、`in-process` 档零 HTTP。
- 降级日志去掉重复的 `[switch-search]` 前缀（`runtime.log` 已统一加）。

## 0.7.8

- **内容检索新增进程内只读通道**：DSH NEXT 桌面版在 web 层对非 renderer 请求一律 403（`Browser access is disabled`，在路由分发**之前**拦住），HTTP 臂在桌面版永远不通。现在 `content-search` 失败即降级为「进程内只读直连 `projection.db`」（`createQueryContext` + `searchGrouped`，命中形状与 HTTP 臂逐字同形），桌面版内容检索恢复可用（issue #1）。
- 新增 `contentTransport`（缺省 `auto`）：`auto`=HTTP 优先、失败降级；`http`=强制 HTTP（旧行为，排查用）；`in-process`=只走进程内只读臂（桌面版）。设置卡新增「DRS 连接方式」三档。
- **只读纪律**：只用 `new DatabaseSync(path, { readOnly: true })`，不建目录、不跑 DDL、不写 `meta`；**禁止**调用 `openProjectionStore`（它会 `mkdir` + `PRAGMA journal_mode`，且 schema 版本不符时 DROP 全表重建 + VACUUM）。schema 不符只报 `drs-schema-mismatch`，**绝不清库**。
- 错误语义从一句 `drs-unavailable` 拆成六档：`browser-access-denied` / `drs-http-unreachable` / `drs-http-error` / `drs-missing` / `drs-empty` / `drs-schema-mismatch`。卡片与搜索页按 code 给本地化处置建议，**不再把 403 说成“没装依赖”**（依赖是本包正式 dependency，装机自带）。
- `search-status` 增 `mode`（http/in-process/none）、`transport`（配置值）、`local{ schemaVersion, expected, sessions, dir }` 与 `detail`；`available` 改为「两臂任一可用」。
- 依赖保持 external（`tsdown neverBundle` 新增 `dsh-reference-session-collector`），运行时按变量说明符动态 import：缺包或 Node<22.5 落 `drs-missing`，插件其余功能零影响。
- 新增 2 个契约测试：`tests/drs-local.test.mjs`（5 例：目录解析/只读不变/schema 闸门不清库/目录不创建/空库）与 `tests/drs-transport.test.mjs`（8 例：403 降级/强制 http/无 provider 旧语义/进程内零 HTTP/probeDetail）。
- 工具链：`eslint` 忽略 `_tmp-*.mjs` 临时脚本；清理 `panel.tsx` 与 `index.ts` 两处未使用声明（基线 lint 由红转绿）。

## 0.7.7

- 修复深度同步在真机上永远 `failed`：触发请求把 `op` 放进了 JSON body，而 DRSC 的 POST 分发只读 `?op=`，落回 400 `unknown POST op: (missing)`。现改为 `POST ?op=sync`（body 保留 `{op:'sync'}` 兼容旧版），并补两条契约用例。
- 修复深度同步「触发即回」后的等待判据：DRSC 的 `last_sync` 是**上一轮已完成结果**（busy 恒 false），旧判据会立即放行。现轮询 `op=status` 的 `syncing`（DRSC 0.2.2 新增的真实在跑旗标），无该字段时退回旧逻辑；落定与否记进 `index-status.deepSync.drsSettled`。
- 文档补「不可与合并包 `dsh-session-steward`（≤0.5.x）同装」：两者同注册 `/switch-search/api`，0.1.5 线宿主启动即 `webserver: duplicate prefix route`（升路径：拆成 `dsh-manage-session` + 本插件）。
- 补「兼容矩阵（0.7.7 实测）」：9 个 rc 入农场 cell 逐格实测（0.1.0-rc.8、0.1.1-rc.2、0.1.2-rc.1、0.1.5-rc.3、0.1.7-rc.2、0.2.0-rc.2、0.2.1-rc.1/rc.2/rc.3），均 200 且设置面语义正确（≤0.1.5 `writable:true`，≥0.1.7 `writable:false`）；剩余 8 个 rc 仍是声明面放行、未逐格实测（README 已如实标注，原始记录见 `docs/compat-matrix-0.7.7.md`）。

## 0.7.6

- 修复设置卡看不到深度同步进度：`index-status` 补 `deepSync` 状态面（0.7.5 只在搜索页读到了它，设置卡的轮询一直拿到 `undefined`）。

## 0.7.5

- 新增「深度同步（drsc）」按钮（搜索页页脚 + 设置卡）：POST drsc {op:'sync'} 慢速重扫修好投影库 → 轮询 op=status 直到 busy=false → 再跑本地索引非破坏性重建；进度经 index-status.deepSync 暴露。

## 0.7.4

- 修复 017+ 整页形态下点击结果不跳转：整页形态的 SwitchPanel 之前拿到了 noop 的 open（提交时只传了 onClose），导致定位巡逻在搜索页上原地打转（沙漏→叉）。现在整页形态先退回会话再打开目标会话。

## 0.7.3

- 修复内容检索的 DRS 同源转发：route 把调用方 Host 透传给 DrsCorpusSource（此前缺省落到 127.0.0.1:8080，实际 DRS 由宿主进程自身端口提供，导致 fetch failed）。

## 0.7.1

- 重打版本号（与 0.7.0 代码内容一致）：pnpm 对同名 `file:` tarball 有内容缓存，
  同版本覆盖重打不会被实装重解析，故以补丁版本强制重新解析。

## 0.7.0

**搜索子域从 dsh-manage-session 拆回本包，DRS 依赖回填。**

### 依赖与配置面

- 新增硬依赖 `dsh-reference-session-collector`（dependencies + `dsh.pluginDependencies`）；
  内容检索改由 DRS 投影库直连（`content-search`），DRS 不可达显式报错、不回退本地索引。
- `corpusSource`（缺省 `'drs'`）与 `drsBaseUrl` 进入配置面（schema + legacy 桥 + describe）。
- 新增 `src/host/settings-bridge.ts`：≤0.1.5 legacy settings 桥（register/get/update）+
  modern 只读投影，`settings-describe` / `settings-mutate` 两个方法。
- 宿主兼容枚举扩到 18 项（0.1.0-rc.2 … 0.2.1-rc.3），修复旧枚举只覆盖 0.2.x 导致
  0.1.x 线装不上的问题。

### 索引实现

- `src/host/index/` 采用合并包版本（含 `drs-source.ts`）：水位同步把 DRS 语料折进本地索引，
  本地引擎只剩会话头元数据 / 标题面；`sync` 增加投影缓存标题第三源。

### 入口双形态（017 分代）

- **≥0.1.7**：`sidebar.panellist` 行（order 5）+ `main` 整页（key `dsh-search-index`），
  点行 / `Ctrl+K` 切主栏整页；面板新增 `variant:'page'`（去遮罩与 portal）。
- **<0.1.7**：保持原样弹窗（底栏入口 + `SwitchPanel` dialog）。
- 代际信号：`sidebar.workspaces.session.menu.item` + `main` 席位探测；两形态互斥。

### 命名空间回归

- 设置命名空间从合并包的 `manage-sessions-search` 回归 `switch-search`，路由前缀同步回
  `/switch-search/api`：旧键不再读取，升级后 `enabled` 等开关**回缺省**（搜索默认开启），
  需重新按需调整一次；索引目录仍沿用 `~/.dsh-switch-search`，老索引无需全量重灌。

### 跨仓契约

- 归档集合只读；行内删除按钮改为跨插件探针（manage-session 的 `directDelete`），
  删除走 `/manage-session/api/session-history-purge`。

0.6.7: host enumeration addendum for DSH 0.2.1-rc.3 (declaration-only bump; contract plane zero diff).

## 0.6.6 (2026-10-18)

- hosts: 追加 0.2.1-rc.2 声明面枚举（34/34 @deepseek-ai/* 宿主 peer 逐包 npm 实测 rc.2 在版；本插件不触 ctx.web provider 与 conversation.input.model.label 槽，代码零改动，纯元数据发版；农场 rc.2 格挂账待命）

所有重要变更与 bug 修复记录于此。版本遵循语义化版本（`dsh plugin --profile web add github:drscrewdriver/dsh-search-index` 安装）。

## 0.6.5 —— 适配 DSH 0.2.1-rc.1（webStartup 接缝修复）

- **装载即运行炸**：宿主 0.2.1-a.2 起删除服务 `webRuntime`、更名 `webStartup`。本版 `inject` 注入主名 `webStartup`，读取面走双名回退链（`ctx.webStartup ?? ctx.webRuntime`），0.2.0 旧代行为不变。
- **清单归一**：`engines.dsh`、四个 `@deepseek-ai/dsh-client-*` peer 与 `dsh.plugin.json` 六处统一为精确枚举 `0.2.0-rc.1 || 0.2.0-rc.2 || 0.2.1-rc.1`（清除区间/`-0` 哨兵）；双清单同号 0.6.5（修正 manifest 滞留 0.6.2 的漂移）；devDep `dsh-client-ui-slots` 换代 `0.2.1-rc.1`。

## 0.6.2 —— 侧栏 footer 收紧行距并强制居中（含第三方入口矫正）

- **容器行**：`sidebar.footer.action` 槽位公约升级——`justify-content:center` 统一居中行内所有入口（含第三方），`row-gap` 2px → 0。
- **本插件入口**：按钮高 42px → 32px（上下裕度 10px → 5px），左右 padding 对称化 `0 10px`（消除整行居中时的 1px 视觉偏心）。两行 footer 总高 86px → 64px；收起轨道形态不变。
- **第三方矫正**：dsh-context「上下文洞察」（`.lc-ov-entry`，按独占整行设计、内容靠左）以 `!important` 强制对齐公约：独占一行、行内居中、32px 高；`:not(.lc-ov-entry-rail)` 排除收起轨道的 36px 圆钮。类名为 dsh-context 源码硬编码、跨版本稳定（实测 0.56.1 / 0.60.0）。

## 0.6.1 —— 修复「内容跳转」在 0.1.7/0.2.0 宿主上静默失效

- **现象**：点标题/内容搜索结果，面板关闭但目标会话不打开，console 无任何报错——0.1.7 与 0.2.0 宿主上必现。
- **根因**：跳转一直调 `sessions.open(id)`，而宿主在 **0.1.5 → 0.1.7 之间**就把会话导航从 `sessions`
  契约移除（契约注释明言 "navigation belongs to view owners"），改由 `uiWorkspace.openSession(target)`
  承担。原调用点的 `typeof sessions.open === 'function'` 守卫把缺失方法变成静默 no-op——这正是它
  不留痕迹的原因。**破坏不是 0.2.0 才发生，0.1.7 上就已失效**；0.6.0「代码零修改」的判断只核对了
  slots/settings 消费面，漏了 sessions 消费面（与 dsh-arrowkey-nav 同款根因、同一修复方向）。
- **修复**：会话打开收敛为单点派发 `openSessionThrough`（`src/client/host-api.ts`）：
  `uiWorkspace.openSession` 优先（0.1.7+），pre-0.1.7 宿主回落 `sessions.open`，两者皆缺维持静默
  （不炸面板）。新增 `tests/client-open-session.test.mjs` 钉住派发优先级与静默降级。
- 服务名仍在点击时惰性解析：本插件加载序早于宿主会话/工作区客户端模块，eager 捕获 `undefined`
  是 0.1.x 时代就踩过的坑（原注释在案），修复沿用点击时解析。

## 0.6.0 —— 适配 DSH 0.2.0-rc.1（代码零修改的元数据换代）

- **peer/engines 换代**：4 项 dsh-* peer（`dsh-client-locale` / `dsh-client-ui-settings` / `dsh-client-ui-settings-general` / `dsh-client-ui-slots`）与 `package.json`、`dsh.plugin.json` 两处 `engines.dsh` 一并替换为 `>=0.2.0-rc.1 <0.2.1-0`（rc 窗口锁线，0.2.1 起重新评估）。
- **代码零修改**：本插件对宿主的消费面为纯 caller（`ctx.get('slots'/'locale'/'configForms')` 软读 + 本地结构接口），0.2.0 相对 0.1.7 未动 slots/settings 契约与席位账本。
- **devDependencies 换代**：`dsh-client-ui-slots` devDep `^0.1.0-rc.6` → `0.2.0-rc.1`（与新 optional peer 对齐，避免安装树错配）；`@deepseek-ai/cordis` devDep `^4.0.1` → `^4.0.4`（0.2.0-rc.1 系包要求 `~4.0.4`）。
- **依赖管理**：本仓权威 PM 为 pnpm（`pnpm-workspace.yaml` + pnpm-lock v9）；重生 `pnpm-lock.yaml`，删除陈旧的 `package-lock.json`（停留在 0.5.0 时代）。
- **文档**：README（中/英）兼容矩阵与主线句更新至 0.2.0；DSH 0.1.7 线由 0.5.7（dist-tag `dsh-0.1.7`，`compat/0.1.7` 分支）继续服务。

> 注：0.2.0-beta.5 至 0.5.7 之间的版本由 DSH 0.1.x 线承担，见 `compat/0.1.7` 分支与 npm dist-tag `dsh-0.1.7`。

## 0.2.0-beta.5 —— 窄栏下让「键帽」让位，两个入口的名字都读得全

### 修复（beta.4 实测暴露）
- **现象**：beta.4 让本入口不再独占整行后，`sidebar.footer.action` 这一行要同时装下
  「🔍 搜索 Ctrl K」与「🧭 会话管家」。实测两串内容的自然宽度合计 **240px**，
  而窄栏（约 215–225px）装不下：本插件是 `flex:1`，管家的 wrapper 是 `flex:none`（从不让位），
  于**全部缺口都压在搜索胶囊上**，而标签是胶囊里唯一可收缩项——它被挤成了一个「搜」。