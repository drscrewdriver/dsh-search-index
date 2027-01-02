# @bdd-source: src/client/session-identity.ts
# @bdd-anchor: sessionUuid
# @bdd-anchor: currentSessionTitle
# @bdd-ladder: 0.8.46
# @bdd-hash: 6559857c1533

Feature: client/session-identity
  作为本仓维护者
  我需要 src/client/session-identity.ts 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】client/session-identity 的导出面与锚点一致
    Given 源码文件 "src/client/session-identity.ts" 存在于当前工作树
    And 其导出面包含 `sessionUuid`、`currentSessionTitle`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/client/session-identity.feature 的锚点与源码导出一一对应

  Scenario: 【现状】client/session-identity 的镜像随版本切片发布
    Given 版本阶梯把该文件安排在 0.8.46（rc 首版 0.8.46-rc.1）
    When 该版本发布
    Then 镜像与本切片同 commit 进入发布物
