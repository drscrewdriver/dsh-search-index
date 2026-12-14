# @bdd-source: src/client/query-history.ts
# @bdd-anchor: QUERY_HISTORY_KEY
# @bdd-anchor: QUERY_HISTORY_TTL_MS
# @bdd-anchor: QUERY_HISTORY_VERSION
# @bdd-anchor: QuerySnapshotMode
# @bdd-anchor: QuerySnapshot
# @bdd-anchor: QueryStorage
# @bdd-ladder: 0.8.23
# @bdd-hash: 7725e7c2fa9f

Feature: client/query-history
  作为本仓维护者
  我需要 src/client/query-history.ts 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】client/query-history 的导出面与锚点一致
    Given 源码文件 "src/client/query-history.ts" 存在于当前工作树
    And 其导出面包含 `QUERY_HISTORY_KEY`、`QUERY_HISTORY_TTL_MS`、`QUERY_HISTORY_VERSION`、`QuerySnapshotMode`、`QuerySnapshot`、`QueryStorage`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/client/query-history.feature 的锚点与源码导出一一对应

  Scenario: 【现状】client/query-history 的镜像随版本切片发布
    Given 版本阶梯把该文件安排在 0.8.23（rc 首版 0.8.23-rc.1）
    When 该版本发布
    Then 镜像与本切片同 commit 进入发布物
