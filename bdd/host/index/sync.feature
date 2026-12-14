# @bdd-source: src/host/index/sync.ts
# @bdd-anchor: SwitchSyncSessionQuery
# @bdd-anchor: SwitchSyncState
# @bdd-anchor: SwitchSyncTuning
# @bdd-anchor: DEFAULT_SYNC_TUNING
# @bdd-anchor: shouldSyncNow
# @bdd-anchor: SwitchArchiveSource
# @bdd-ladder: 0.8.38
# @bdd-hash: ef2198da7933

Feature: host/index/sync
  作为本仓维护者
  我需要 src/host/index/sync.ts 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】host/index/sync 的导出面与锚点一致
    Given 源码文件 "src/host/index/sync.ts" 存在于当前工作树
    And 其导出面包含 `SwitchSyncSessionQuery`、`SwitchSyncState`、`SwitchSyncTuning`、`DEFAULT_SYNC_TUNING`、`shouldSyncNow`、`SwitchArchiveSource`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/host/index/sync.feature 的锚点与源码导出一一对应

  Scenario: 【现状】host/index/sync 的镜像随版本切片发布
    Given 版本阶梯把该文件安排在 0.8.38（rc 首版 0.8.38-rc.1）
    When 该版本发布
    Then 镜像与本切片同 commit 进入发布物
