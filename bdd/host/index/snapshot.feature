# @bdd-source: src/host/index/snapshot.ts
# @bdd-anchor: SwitchSnapshotHeader
# @bdd-anchor: SwitchSnapshotRecord
# @bdd-anchor: snapshotHeader
# @bdd-anchor: exportSnapshot
# @bdd-anchor: SwitchParsedSnapshot
# @bdd-anchor: parseSnapshot
# @bdd-ladder: 0.8.37
# @bdd-hash: b12de5c64742

Feature: host/index/snapshot
  作为本仓维护者
  我需要 src/host/index/snapshot.ts 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】host/index/snapshot 的导出面与锚点一致
    Given 源码文件 "src/host/index/snapshot.ts" 存在于当前工作树
    And 其导出面包含 `SwitchSnapshotHeader`、`SwitchSnapshotRecord`、`snapshotHeader`、`exportSnapshot`、`SwitchParsedSnapshot`、`parseSnapshot`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/host/index/snapshot.feature 的锚点与源码导出一一对应

  Scenario: 【现状】host/index/snapshot 的镜像随版本切片发布
    Given 版本阶梯把该文件安排在 0.8.37（rc 首版 0.8.37-rc.1）
    When 该版本发布
    Then 镜像与本切片同 commit 进入发布物
