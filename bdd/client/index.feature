# @bdd-source: src/client/index.ts
# @bdd-anchor: SWITCH_SEARCH_LOCALE_NAMESPACE
# @bdd-anchor: translate
# @bdd-anchor: inject
# @bdd-anchor: SwitchFooterProps
# @bdd-anchor: apply
# @bdd-ladder: 0.8.17
# @bdd-hash: 84fe4d665fdb

Feature: client/index
  作为本仓维护者
  我需要 src/client/index.ts 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】client/index 的导出面与锚点一致
    Given 源码文件 "src/client/index.ts" 存在于当前工作树
    And 其导出面包含 `SWITCH_SEARCH_LOCALE_NAMESPACE`、`translate`、`inject`、`SwitchFooterProps`、`apply`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/client/index.feature 的锚点与源码导出一一对应

  Scenario: 【现状】client/index 的镜像随版本切片发布
    Given 版本阶梯把该文件安排在 0.8.17（rc 首版 0.8.17-rc.1）
    When 该版本发布
    Then 镜像与本切片同 commit 进入发布物
