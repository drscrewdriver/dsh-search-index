# @bdd-source: src/client/locales.ts
# @bdd-anchor: NS
# @bdd-anchor: zh
# @bdd-anchor: LocaleKey
# @bdd-anchor: Dict
# @bdd-anchor: en
# @bdd-anchor: ja
# @bdd-ladder: 0.8.18
# @bdd-hash: 71d5b9985a1f

Feature: client/locales
  作为本仓维护者
  我需要 src/client/locales.ts 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】client/locales 的导出面与锚点一致
    Given 源码文件 "src/client/locales.ts" 存在于当前工作树
    And 其导出面包含 `NS`、`zh`、`LocaleKey`、`Dict`、`en`、`ja`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/client/locales.feature 的锚点与源码导出一一对应

  Scenario: 【现状】client/locales 的镜像随版本切片发布
    Given 版本阶梯把该文件安排在 0.8.18（rc 首版 0.8.18-rc.1）
    When 该版本发布
    Then 镜像与本切片同 commit 进入发布物
