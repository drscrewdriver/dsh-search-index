# @bdd-source: src/host/index/schema.ts
# @bdd-anchor: SWITCH_SEARCH_SCHEMA_VERSION
# @bdd-anchor: SWITCH_SEARCH_APPLICATION_ID
# @bdd-anchor: OFFICIAL_SESSION_QUERY_APPLICATION_ID
# @bdd-anchor: SwitchSqliteDriver
# @bdd-anchor: openIndexDatabase
# @bdd-ladder: 0.8.36
# @bdd-hash: 61663d351b83

Feature: host/index/schema
  作为本仓维护者
  我需要 src/host/index/schema.ts 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】host/index/schema 的导出面与锚点一致
    Given 源码文件 "src/host/index/schema.ts" 存在于当前工作树
    And 其导出面包含 `SWITCH_SEARCH_SCHEMA_VERSION`、`SWITCH_SEARCH_APPLICATION_ID`、`OFFICIAL_SESSION_QUERY_APPLICATION_ID`、`SwitchSqliteDriver`、`openIndexDatabase`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/host/index/schema.feature 的锚点与源码导出一一对应

  Scenario: 【现状】host/index/schema 的镜像随版本切片发布
    Given 版本阶梯把该文件安排在 0.8.36（rc 首版 0.8.36-rc.1）
    When 该版本发布
    Then 镜像与本切片同 commit 进入发布物
