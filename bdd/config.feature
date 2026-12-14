# @bdd-source: src/config.ts
# @bdd-anchor: SwitchSearchDefaultMode
# @bdd-anchor: SwitchSearchConfig
# @bdd-anchor: DEFAULT_CONFIG
# @bdd-anchor: SWITCH_SEARCH_SETTINGS_NAMESPACE
# @bdd-anchor: SWITCH_DEFAULT_CONFIG
# @bdd-ladder: 0.8.26
# @bdd-hash: 51b6b7c4cc55

Feature: config
  作为本仓维护者
  我需要 src/config.ts 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】config 的导出面与锚点一致
    Given 源码文件 "src/config.ts" 存在于当前工作树
    And 其导出面包含 `SwitchSearchDefaultMode`、`SwitchSearchConfig`、`DEFAULT_CONFIG`、`SWITCH_SEARCH_SETTINGS_NAMESPACE`、`SWITCH_DEFAULT_CONFIG`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/config.feature 的锚点与源码导出一一对应

  Scenario: 【现状】config 的镜像随版本切片发布
    Given 版本阶梯把该文件安排在 0.8.26（rc 首版 0.8.26-rc.1）
    When 该版本发布
    Then 镜像与本切片同 commit 进入发布物
