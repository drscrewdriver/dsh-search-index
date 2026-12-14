# @bdd-source: src/tui-command.ts
# @bdd-anchor: CommandKind
# @bdd-anchor: CommandResult
# @bdd-anchor: SessionHead
# @bdd-anchor: ContentHit
# @bdd-anchor: SfindCommandDeps
# @bdd-anchor: clip
# @bdd-ladder: 0.8.41
# @bdd-hash: d11d9603acd3

Feature: tui-command
  作为本仓维护者
  我需要 src/tui-command.ts 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】tui-command 的导出面与锚点一致
    Given 源码文件 "src/tui-command.ts" 存在于当前工作树
    And 其导出面包含 `CommandKind`、`CommandResult`、`SessionHead`、`ContentHit`、`SfindCommandDeps`、`clip`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/tui-command.feature 的锚点与源码导出一一对应

  Scenario: 【现状】tui-command 的镜像随版本切片发布
    Given 版本阶梯把该文件安排在 0.8.41（rc 首版 0.8.41-rc.1）
    When 该版本发布
    Then 镜像与本切片同 commit 进入发布物
