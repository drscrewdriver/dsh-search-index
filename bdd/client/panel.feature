# @bdd-source: src/client/panel.tsx
# @bdd-anchor: injectStyles
# @bdd-anchor: SwitchPanel
# @bdd-anchor: SwitchFooter
# @bdd-ladder: 0.8.21
# @bdd-hash: e55b63aa4327

Feature: client/panel
  作为本仓维护者
  我需要 src/client/panel.tsx 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】client/panel 的导出面与锚点一致
    Given 源码文件 "src/client/panel.tsx" 存在于当前工作树
    And 其导出面包含 `injectStyles`、`SwitchPanel`、`SwitchFooter`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/client/panel.feature 的锚点与源码导出一一对应

  Scenario: 【现状】client/panel 的镜像随版本切片发布
    Given 版本阶梯把该文件安排在 0.8.21（rc 首版 0.8.21-rc.1）
    When 该版本发布
    Then 镜像与本切片同 commit 进入发布物
