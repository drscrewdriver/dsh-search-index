# Changelog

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
- **谁该让位**：键帽是**提示**（入口 tooltip 与面板底部条都重复写着同一个和弦），
  标签才是入口的**身份**。因此改为让键帽让位：`.dsws_root` 声明 `container-type:inline-size`，
  自身窄于 132px 时用 `@container` 收起 `.dsws_kbd`（省 43px）。
- **实测（Chrome，探针复刻两个入口的真实 CSS 与 DOM）**：栏宽 180–230px 时标签 28/28 完整、键帽自动隐藏、
  两个入口零溢出；≥240px 时键帽恢复显示。改前基线在 220px 处标签只剩 12/28。
- **轨道形态必须豁免**：`container-type` 同时带来 inline-size 尺寸包含，会让 `flex:none` 的轨道根盒
  **塌成 0 宽**（实测 root=0 而按钮仍 36px，溢出到盒外）。故 `.dsws_rootRail` 显式回落 `container-type:normal`。
- **轨道尺寸回到 28×28**：轨道内容盒只有 36px（56px 轨道 − 2×10px 内边距），官方规格的 36×36 控制盒
  是**单控件每行**的假设；两个入口同处一行时 36+28=64px 溢出 14px。取 28+28=56px，
  比改动前的 32+28=60px 还窄一点。
- 键帽内边距 `0 5px` → `0 4px`（自持的 2px）。

## 0.2.0-beta.4 —— 侧边栏入口与「会话管家」同行自适应

### 变更
- **让位，而不是独占**：`.dsws_root` 原本是 `flex:none;width:100%`，在 `sidebar.footer.action` 这个 flex 行里独占整行，
  把相邻的会话管家入口挤到行尾，且 42px 胶囊与对方的图标钮高低不一。改为 `flex:1 1 auto;min-width:0`，按钮 `flex:1;min-width:0`——
  与官方同一座位的控件（`ui-settings-general` 的 `.trigger{flex:1;min-width:0;height:42px;border-radius:12px;padding:0 10px 0 8px}`）同构。
  空间不足时先省略标签（`.dsws_buttonLabel` 本就有 ellipsis），不再挤压邻居。
- **收起轨道对齐官方 36×36**：`wide=false` 时按钮改用 `.dsws_buttonRail`（`36×36`、`border-radius:50%`），
  根元素加 `.dsws_rootRail` 保持 `flex:none`；对齐 Figma 轨道规范（56px 轨道 / 10px 内边距 / 36×36 控制盒）。
- **内容左对齐**：去掉 `justify-content:center`，与正下方官方「设置」行的图标同列。

### 未改动
- 交互、面板、索引、路由、设置命名空间 `switch-search` 一律未动；`enabled` 关掉时整条入口（含 `⌘K` / `Ctrl K`）照旧一起消失。
- 协同只发生在两插件各自的 CSS 上：本插件不引用会话管家的任何值，也不假设它是否安装。
- 新增选择器均被代码引用，`tests/client-styles.test.mjs` 的「零孤儿类」继续成立。

## 0.2.0-beta.1 —— 改名 dsh-search-index，会话历史迁出给会话管家

### 破坏性变更

- **包改名**：`dsh-session-search-toggle` → **`dsh-search-index`**（客户端注册 id、cordis patch id、仓库地址同步改名）。设置命名空间**保持 `switch-search` 不变**：它是存储键，改了会丢用户配置，因此刻意不让它跟着产品名走。旧名经 GitHub 重命名跳转仍可解析，但请把 profile 依赖换成新名，避免两名并存。
- **迁出会话历史域**（归档浏览 + 归档清理，含原侧边栏"归档会话"入口与设置卡里的"查看归档"）→ 新包 **`dsh-session-steward`（会话管家）** 的「病案室」页签。
- **本包不再写归档集合**：`pruneArchiveFile` 与 `list-archived` / `archive-prune` 两个方法一并移出。本包仍**读**官方归档集合（`readArchiveSet`）把已归档会话排除出索引——归档集合只有一个写方：会话管家。文件格式契约见 `dsh-归档文件格式契约-20260914.md`。
- **旧方法名保留显式墓碑**：`list-archived` / `archive-prune` 现在返回 **HTTP 410** 与指向 `/session-steward/api/session-history-list|prune` 的明确错误。浏览器刷新不会重载宿主半身，旧的客户端 bundle 必须**大声失败并被告知去哪**，而不是收到静默 404 被读成"归档坏了"。

### 移除

- `src/client/archive-panel.tsx`（迁至会话管家）、`src/host/archive-source.ts` 的写入函数 `pruneArchiveFile`、设置卡里的归档入口与 `IndexBlock` 的 `openSession` 注入面、相关文案键。
- 随实现一起迁走的还有那条 prune 用例：覆盖跟着**实现**走，已在会话管家侧以 `tests/history.spec.ts`（8 项）重建，避免出现"两个包都没测"的空档。

### 保留

- 独立索引全部能力：增量同步、非破坏性整理（shadow + 原子切换 + 有限归档 `archiveKeep`）、快照导出/导入、索引恢复巡检、状态读取失败的显性化。`archiveKeep` 指的是**索引文件**保留份数，与会话归档无关，因此留在本包。

## 0.2.0-beta.3 —— 归档计数会指路了、启用开关真的管用、13 个孤儿选择器清掉

### 修复：`归档会话` 是个没人管的数字 —— 现在它指路

- **现象**：设置卡里一个胶囊报「归档会话 72」，而这个插件**管不了**它们（归档浏览与清理已迁给会话管家）。用户看到数字、点不到任何东西，读起来像功能坏了。
- **改法**：胶囊文案由 `归档会话 {n}` 改为 **`已排除 {n} 个已归档会话`**（说明它是**索引的排除量**，不是待办），并在下方补一句所有权说明——归谁管、本插件负责什么。
- **只指对的路**：宿主新增 `src/host/peers.ts`，从**本插件自己的模块图**（即 profile 的 `node_modules`）解析 `dsh-session-steward`。三态 `installed` / `missing` / `unknown`：**只有确定解析不到**才显示「当前未安装」——叫用户去装一个他早就装了的插件，比不说话更糟；解析器抛出的其他错误（如清单损坏）一律归 `unknown`，走中性文案。
- `probePeer(name, base?)` 的解析基准可注入，因此「存在但读不了」这条分支在测试里可复现（用一份损坏的 `package.json` fixture，靠注入基准指过去）。

### 修复：`启用会话搜索` 是个死开关 —— 现在真的管用

- **现象**：`enabled` 有类型、有默认值、有开关、有文案（「在侧边栏底部显示"搜索"入口」），但**全仓没有第二个消费者**：入口无条件注册，开关什么也没控制。
- **改法**：设置命名空间的绑定**只解一次**（`entryScope`），入口与设置卡**共用同一个**绑定；入口用 `useSyncExternalStore` 订阅并读 `enabled`，关掉即整条入口（含 `⌘K` / `Ctrl K` 唤起键）一起消失——「这个插件开没开」始终只有一个答案。
- 读不到设置时（无 `settingsScope`、状态不可读）**保持入口可见**：读不到用户的选择，不等于用户要求关闭；何况隐藏入口会连「回到面板的唯一路径」一起藏掉。

### 清理：13 个孤儿选择器（其中 10 个来自已迁出的归档面板）

- 归档面板搬到会话管家时，选择器留在原地继续打包：`dsws_archRow` / `dsws_archCheck` / `dsws_uuid` / `dsws_dialogHead` / `dsws_dialogTitle` / `dsws_dangerBtn` / `dsws_editActive` / `dsws_linkBtn` / `dsws_indexLine` / `dsws_setRoot`。一份满是「已不存在面板」样式的表，读起来像「这个插件还管着那块」——正是拆分要终结的那种误解。
- 另清 3 个死类：`dsws_switch` / `dsws_switchTrack` / `dsws_switchThumb`——`Toggle` 早已改为纯内联样式，这套类选择器从未被引用。
- 样式表从 53 个类降到 50 个，**孤儿 0 个**。
- tests：新增 `tests/client-styles.test.mjs`——样式表只能有一个所有者；**每个**类都必须在代码里被引用，否则失败（这条正是那 13 个类能潜伏至今的原因）。同时钉住「设置绑定只有一个所有者」（`bind()` 恰好一次 + 至少两处消费），这是死开关的结构性防线。
- tests：新增 `tests/host-peers.test.mjs`（`node --import tsx`）覆盖三态分类。
- **已反证**：塞回一个孤儿类 → `client-styles` 立即 `exit 1`；把 `probePeer` 的兜底改成恒返回 `missing` → `host-peers` 立即 `exit 1`；均还原后全绿。

## 0.2.0-beta.2 —— 唤出键与平台化按键提示，结果排序 / 实时标题 / 检索链路一批修复

### 新增：唤出键 + 平台化按键提示（弹出框风格借鉴 `@hyzyn/dsh-search`）

- **一个和弦唤出面板**：侧边栏任意位置按 **`⌘K`（macOS）/ `Ctrl K`（Windows/Linux）** 即打开搜索面板，与点击入口等价。绑定挂在入口组件上而非插件级——入口被关掉时和弦也一并消失，"插件开没开"只有一个答案。
- **按键提示平台化**：侧边栏入口右侧与面板新增的底部按键条都渲染唤出键胶囊，关闭键同为 `esc`（macOS）/ `Esc`（其他）。此前本插件**零快捷键提示**，用户只能靠鼠标发现入口。
- **平台识别三级降级**：`UA-CH（navigator.userAgentData.platform）→ navigator.platform → UA 串`。原先若照搬参考插件的单条 `navigator.platform` 判定，该 API 在部分隐私配置下返回空串，会把 Mac 用户静默降级成 Windows 词汇；现在空串会继续往下问，全问不到时**降级为 `Ctrl`/`Esc`**——`Ctrl` 人人看得懂，`⌘` 不是。
- **提示与绑定同源**：胶囊上的和弦与 `keydown` 实际匹配的和弦由同一处（`src/client/platform.ts` 的 `isInvokeChord`）产出，并互相要求"另一个修饰键必须缺席"以区分两平台。因此不会出现"底部写着 `⌘K`、处理器只认 `Ctrl+K`"这类按了没反应的假提示。
- **键帽自适应**：`.dsws_kbd` 以 `min-width:18px; width:auto` 渲染，`Ctrl K`、`⌘K`、`Esc` 都完整显示不挤压；侧边栏入口的文字标签改为可收缩省略，避免键帽把标签挤出按钮外。
- tests：新增 `tests/client-platform.test.mjs`（`node --import tsx` 直测 `src/client/platform.ts` 的纯函数：三级降级含隐私模式空串、四套词表、和弦真值表、以及"每个平台公布的键必须被处理器接受"的跨半一致性；另对**产物**做结构性钉死——UA-CH 档只有一个所有者、`isInvokeChord` 至少两处引用（定义 + 监听器）、三枚键帽、两平台和弦面同源）。**已反证**：把监听器里的 `isInvokeChord(...)` 换成字面量判定后，产物断言立即失败。

### 优化：浮层阴影改走官方令牌

- 面板阴影原为硬编码 `0 8px 28px rgba(0,0,0,.16)`，现改为 `var(--dsw-shadow-lv3, 0 8px 28px rgba(0,0,0,.16))`——与官方 `Menu` / `Modal` / `Toast` / `HoverCard` 同一档浮层阴影，随主题变化；旧值留作 `var()` 回退，老宿主不退化。圆角 12px 与官方下拉卡片（`Menu` 的 `r12`）本就一致；遮罩沿用 `--dsw-alias-bg-mask-1` + `--dsw-mask-blur`，与官方 `Modal` 同源。

### 修复：内容搜索永久空白 —— 请求键有两个所有者

- **症状**：内容搜索能拿到正确结果，界面却永远停在加载态、什么都不显示。宿主侧经实测完全正常——`content-search` 对中文（`插件`、`适配`）与 ASCII（`dsh`）都返回命中，索引与分词无障碍。
- **根因**：请求键被**手写了两份**。发起请求的 effect 拼三段键 `query\0type\0sortBy`，渲染侧判定"这条结果属不属于当前输入"时又拼了两段键 `query\0type`。加排序那一版只改了写入方，两键从此永不相等，`activeContent` 每一轮都掉进空的 `loading` 分支：结果送达、解析成功、然后被丢掉。
- **修法**：键收敛为**单一所有者**——一个 `contentRequestKey(normalized, contentType, sortBy)` 供两侧共用。没有选择"把漏掉的那段补到第二份上"：补完仍是两个所有者，下次加输入维度照旧漂移。
- **防回归**：新增 `tests/client-panel-key.test.mjs`。React 渲染路径不在本套覆盖内（`client-store.test.mjs` 开头已声明不覆盖 GUI），因此改为钉住结构不变量——产物中含 NUL 分隔符的模板字面量必须**恰好一个**，且共享助手至少被引用 3 次（定义 + 两个调用点）。该断言已用"把第二份键写回产物"实测会失败，再还原。

### 新增：结果排序（相关度 / 时间）+ 标题变更实时落库

- **排序切换**：内容搜索结果上方新增「相关度 / 时间」切换，与类型筛选同一行、靠右。默认「相关度」保持既有行为；切到「时间」按**会话最后活动时间**倒序，同一时间再按匹配强度。
- **两个时间字段各司其职**：命中同时下发 `time`（最佳匹配**文档**的时间戳）与 `updatedAt`（**会话**级时钟）。排序用后者——命中文档的时间说明不了这个会话最近动没动。两个字段都给，前端可据此自行二次排序。
- **排序在截断之前**：宿主先排序再按 `limit` 截断。若先截断再排，"时间"模式只会把已经按相关度截出的前 N 条重排一遍，等于没排。
- **选择持久化**：排序偏好存 `localStorage`（键 `dsh-search-index.sortBy`），跨刷新保留；隐私模式下读写失败静默降级为相关度。
- **老宿主半身兼容**：宿主不认识 `sortBy` 时降级为相关度而非报错；客户端只在每条命中都带数值 `updatedAt` 时才本地重排，避免对旧数据算出 NaN。
- **内容行补上时间**：内容结果的标题行此前只显示类型标签，时间只在标题搜索结果里显示。按「时间」排序却看不到任何时间，等于无法验证排序生效。现在类型标签右侧并列显示**会话最后活动时间**（`updatedAt`）——与排序所用字段一致，也与标题行看到的那个时间一致。
- **标题实时**：改名会追加一条 log-only 的 `session/title` 事件（不动模型面）。此前它要等下一轮水位同步（默认 30s）才反映到索引；现在宿主订阅 `session/event`，命中即按 id 定向折叠标题（`SwitchWatermarkSync.refreshTitles`），不等整轮扫描。事件按 250ms 合并突发；`autoSync: false` 时不介入；**水位不动**——标题刷新永远不会让索引声称读过它没读的内容，下一轮同步仍按 bump 过的 version 重新摄取该会话。
- tests：`sortBy=time` 排序刻意使用"旧但高相关 / 新但低相关"的反向样本（否则断言可能只是碰巧），并覆盖排序先于截断、未知排序降级；`refreshTitles` 覆盖即时折叠、不重读日志、不动水位、未知 id 幂等、下一轮同步收敛。全套 24/24。

### 修复：重建异常终止的半成品巡检与恢复

- 宿主激活时（引擎打开前）自动巡检索引目录：`index.building.sqlite` 半成品 —— active 存在则判定为"上次重建未完成"直接丢弃（含 -wal/-shm，active 从未处于风险中）；active 缺失则判定为"崩溃发生在换名窗口"，把**最新归档回滚为 active** 再丢弃半成品；无 active 无归档则全新开始。全程 `[switch-search] index recovery` 日志。
- 状态读取失败已显性化（错误药丸 + 重试按钮），不再无限"正在读取索引状态…"。
- tests：恢复路径（半成品丢弃 / 换名窗口回滚）2 项，全套 18/18。

### 交互：归档清理收敛到编辑模式

- 归档面板默认只读；头部新增「编辑」按钮进入编辑态——复选框、全选、红色「删除选中 (N)」仅在编辑态出现，「完成」退出并清空选择。
- 删除按钮仍走完整确认流程（JS confirm：id 摘要 + 备份/重启/不可撤销警示）→ `archive-prune` → 索引即时解除软删 → 刷新列表并停留在编辑态可继续清理。

### 新增：归档批量清理（管理面板）

- 归档面板新增批量管理模式：全选/勾选归档会话 → **JS confirm 确认**（列出将移除的 id 摘要）→ `archive-prune` API 从规范存储 `~/.dsh/storages/workspace.json` 的 `global.archivedSessionIds` 数组中批量移除。
- 写入遵循官方 storage-json 协议：**先备份（workspace.json.bak-<ts>）再原子替换**（同目录临时文件 + rename），序列化格式与官方一致（2 空格 + 尾换行）；单次上限 5000 个 id。
- 移除后插件索引**立即解除软删标记**（version=-1，下一轮水位同步重灌仍存在的会话）；运行中的 DSH 内存态在**重启后**才加载新数组——面板与日志均明确提示。
- tests：prune 备份/原子写/无残留/未知 id 幂等，全套 17/17。

### 优化：重建可观测性 + 批事务加速 + 可选 better-sqlite3 驱动

- **进度把控修复**：整理进度原先只在完成后上报（面板一直 "0/?"），改为状态 Sink——index-status 即时反映 done/total/阶段。
- **开发日志**（`[switch-search]` 前缀，走 cordis logger）：驱动标识、重建每 50 会话速率行（sess/s / eta / chunk 耗时）、阶段转换、同步轮次汇总（scanned/updated/skipped-archived/failures/duration）——为前后速度对比提供数据。
- **批事务 checkpoint**：重建按 50 会话一个事务提交（fsync 摊销），chunk 失败逐个重放隔离；PRAGMA 调优（synchronous=NORMAL / temp_store=MEMORY / cache_size=64MB）。
- **双驱动**：`better-sqlite3` 以 optionalDependencies 引入（原生编译失败不阻断安装），运行时动态加载、缺失回退 node:sqlite；引擎与 index-status 均标注当前驱动（`driver` 字段），装与不装只影响速度不影响功能。
- **搜索入口文案**：底部按钮"标题"→"会话搜索"。
- tests：新增批事务嵌套安全 + 驱动标识测试，全套 16/16。

### 新增：归档软删除同步 + 归档查看面板 + DSH 风格对齐

- **归档软删除（schema v4）**：每轮水位同步读取官方 `workspaceRegistry.archivedSessionIds`（惰性解析，服务缺失自动降级），归档会话在索引中打 `archived` 标记——从搜索和会话列表排除、文档内容移除但 header（标题缓存）保留；**恢复归档自动重灌全文**（version=-1 触发下轮重读）。
- **整理不再复制归档内容**：重建/快照导出导入遇到归档会话只写 header 行，docs/fts 零复制。
- **归档查看面板**：只读居中浮窗列出官方归档集（标题/时间/cwd），点击打开会话；入口两处——搜索面板底部"归档会话"与设置卡片"查看归档"（新增 `list-archived` API，沿用 fence）。官方无 unarchive 端点，面板不提供恢复操作。
- **DSH 风格对齐**（对齐官方 `SettingsRoot` / `ConnectionIndicator` 源码度量与 token）：footer 按钮改官方 trigger 规格（42px/12px radius/hover token）；索引状态改官方药丸语言（`--dsw-alias-state-warn/success/error-*` 语义色、同步中点点动画 + `prefers-reduced-motion` 关停）；浮窗遮罩换 Modal mask token（`--dsw-alias-bg-mask-1` + blur）。
- tests：新增 `tests/index-archive.test.mjs`（5 项：软删/恢复重灌/header 行/重建跳过/快照规则），全套 15/15。

### 优化：检索管线重构（分词 / 存储 / 查询路径）

- **Intl.Segmenter 词级分词替代 trigram**：抽取文本按 ICU 词边界空格分隔后进 FTS5 unicode61，查询侧走同一分词。索引体积从 trigram 的全 3 字符窗口降到词级 token（预计 1/4 量级）；2 字短查询从"LIKE 全表扫"恢复为正常索引查询；部分输入用尾词 `*` 前缀命中（"正在搜"→ 正在搜索）；跨词碎片不再误中（精度提升）。
- **FTS5 external content**：FTS 虚表改为 `content='docs'` 外部内容模式（`index_text` 分词列 + 原文 `text` 列），倒排不再复制全文，存储再省约一半；增删通过 `docs_fts 'delete'` 命令维护一致性。
- **查询路径去重载**：MATCH 限 rank 的子查询 rowid 直接对齐 `docs.doc_id`，单条语句完成检索 + 类型/表面过滤，去掉每次按键 5000 参数的 `IN (...)` 二次查询。
- 索引 schema v3：旧索引打开时自动重置，水位同步会在下次轮询自动重灌，无需手动整理。
- tests：新增分词语义回归（短查询/前缀/精度），7/7。

### 重构：独立设置卡片（thinking-levels 模式）

- **`settings.plugin.item` 独立卡片**：新增插件自己的设置卡片（双 `id`+`key` 注册，兼容 CLI dsh 的 keyed 槽位与 DSH Desktop 的 list 槽位），替代原 `settings.general.item` 通用行及其本地 store 座位。卡片绑定 `switch-search` 设置命名空间，`useSyncExternalStore` 订阅、`scope.set` 即时提交（无暂存表单）。
- **统一子设置面板**：启用开关、默认搜索模式、自动同步开关、同步间隔、归档保留份数，以及内容搜索索引管理区（状态、整理索引按钮、快照导出/导入）全部收敛到同一张卡片。
- **locale 字典**：新增 `switch-search` zh/en 字典（`src/client/locales.ts`）；locale 服务在旧版 DSH 缺失时回退内置 zh 文案，settingsScope 缺失时卡片降级为只读 DEFAULT_CONFIG，不崩溃。
- **客户端拆分**：面板/卡片共用的宿主调用与类型收敛到 `src/client/host-api.ts`；`package.json` 的 `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-locale` 与 `@deepseek-ai/dsh-client-ui-settings`。
- **测试**：`tests/client-store.test.mjs` 重写为证明新卡片座位（namespace 绑定、无 store 座位、无 settingsScope 时的降级），3/3。

### 新增：独立全文索引引擎（不再依赖 DSH 官方 FTS5 索引）

- **自有索引文件**：内容搜索改走插件自建索引（node:sqlite FTS5 + trigram 分词，独立 application id `0x53574954`），存放于 `~/.dsh-switch-search/`（可用配置 `indexDir` 或环境变量 `DSH_SWITCH_SEARCH_DIR` 覆盖）。官方 `session-query-sqlite` 默认 `openAt: never` 时内容搜索照常可用；官方索引文件永不打开、互不干扰。
- **水位增量同步**：后台按 `syncIntervalMs`（默认 30s）对比会话 `version` 水位，仅对新增/变更会话调用 `readSession` 增量入库；文本抽取语义与官方 `extractSessionEventText` 对齐（user/reply/tool/todo/turn-end），并复刻 surface 折叠（编辑替换后的旧消息标记 shadowed，不参与搜索）。
- **非破坏性整理（重建）**：面板/设置可触发"整理索引"——shadow 文件全量构建，期间旧索引持续可搜索；完成后三步原子换名切换，旧索引归档为 `index.archive-<ts>.sqlite`（保留 `archiveKeep` 份，默认 2）。
- **JSON 快照迁移接口**：`index-export` 导出 JSON Lines 快照（每会话一行，含抽取后的文档），`index-import` 导入快照并走同一整理路径原子换入——快照同步后即可作为索引使用，实现跨机器搬家/冷备。
- **HTTP API**：`/switch-search/api` 新增 `index-status` / `index-rebuild` / `index-export` / `index-import`；`list-sessions` 在 sessionQuery 不可用时回退读索引；全部沿用原 fence。
- **客户端**：内容面板在索引缺失时提供"建立索引"入口并在整理期间显示进度；设置行新增"内容搜索索引"管理区（状态徽标、整理按钮、快照导出/导入）。
- **配置**：`autoSync` / `syncIntervalMs` / `archiveKeep` / `indexDir` 全部可选带默认值，向后兼容。

### 验证

- `node tests/index-engine.test.mjs`：6/6（摄取与分组检索、类型过滤、FTS 语法净化、整理期间旧索引可查、损坏会话隔离、快照导出→导入 roundtrip、坏行跳过）。
- `npm test`（`tests/client-store.test.mjs`）：9/9。

### 新增：DSH 双版本兼容（0.1.1-rc.2 / 0.1.2-rc.1）

- **单一产物，运行时自适应**：同一份 `lib/client.js` 在两个版本都能加载，无版本号字符串分支。客户端 bundle 只 `require` `react` / `react-dom`，两者都在两版共享模块表内。
- **移除唯一的版本专属值导入**：设置行原先通过 `@deepseek-ai/dsh-client-runtime/client` 的 `defineStore` 建 store；该引擎包在 0.1.2 改名为 `@deepseek-ai/dsh-client-store`，任一值导入都会锁死单版本（0.1.2 下物化即抛 `require(...) missed the module table`，整个客户端半不加载）。
- **store 座位改为本地实现**：座位契约（`StoreHandle` / `StoreInstance`）由 `@deepseek-ai/dsh-client-ui-slots` 拥有、两版一致，渲染层只消费 `getSnapshot` / `subscribe` / `actions`。本地实现约 30 行，覆盖 `create()` → `{ actions, getSnapshot, subscribe, clearPersisted }`，并保留 revision 围栏与订阅通知语义；行为由 `tests/client-store.test.mjs` 覆盖（9 项）。
- **快照类型本地镜像**：`SettingsScopeSnapshot<T>` 两版字段相同（status / value / base / user / revision / writable / mode），改为本地结构镜像，避免类型导入指向单一版本。
- **元数据**：`engines.dsh` 收窄为 `>=0.1.0-rc.7 <0.2.0-0`；`peerDependencies` / `devDependencies` 移除 `@deepseek-ai/dsh-client-runtime`；`dsh.client.inject` 改为实际填充的槽位所属包（`@deepseek-ai/dsh-client-ui-settings-general`）；`tsdown` 的客户端 externals 同步去掉 runtime。

### 验证

- `npm test`（`tests/client-store.test.mjs`）：9/9。
- `_smoke/smoke-batch-c.mjs`：主机半路由 + 设置命名空间；客户端半在两张真实模块表（0.1.1-rc.2 预载 `dsh-client-runtime/client` / 0.1.2-rc.1 含 `dsh-client-store`）下各物化一次，`require` 越表即失败，两次注册账本一致。
