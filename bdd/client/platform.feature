# @bdd-source: src/client/platform.ts
# @bdd-anchor: NavigatorLike
# @bdd-anchor: detectPlatform
# @bdd-anchor: PlatformLabels
# @bdd-anchor: platformLabels
# @bdd-anchor: LABELS
# @bdd-anchor: KeyChordEvent
# @bdd-ladder: 0.8.22
# @bdd-hash: 7f56089b1fe9

Feature: client/platform
  作为本仓维护者
  我需要 src/client/platform.ts 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】client/platform 的导出面与锚点一致
    Given 源码文件 "src/client/platform.ts" 存在于当前工作树
    And 其导出面包含 `NavigatorLike`、`detectPlatform`、`PlatformLabels`、`platformLabels`、`LABELS`、`KeyChordEvent`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/client/platform.feature 的锚点与源码导出一一对应

  Scenario: 【现状】client/platform 的镜像随版本切片发布
    Given 版本阶梯把该文件安排在 0.8.22（rc 首版 0.8.22-rc.1）
    When 该版本发布
    Then 镜像与本切片同 commit 进入发布物
