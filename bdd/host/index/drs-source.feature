# @bdd-source: src/host/index/drs-source.ts
# @bdd-anchor: DRS_API_PATH
# @bdd-anchor: DRS_CORPUS_PAGE
# @bdd-anchor: DrsCorpusHead
# @bdd-anchor: DrsCorpusDoc
# @bdd-anchor: DrsCorpusSession
# @bdd-anchor: DrsCorpusSourceOptions
# @bdd-ladder: 0.8.31
# @bdd-hash: 8350eb1dad34

Feature: host/index/drs-source
  作为本仓维护者
  我需要 src/host/index/drs-source.ts 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】host/index/drs-source 的导出面与锚点一致
    Given 源码文件 "src/host/index/drs-source.ts" 存在于当前工作树
    And 其导出面包含 `DRS_API_PATH`、`DRS_CORPUS_PAGE`、`DrsCorpusHead`、`DrsCorpusDoc`、`DrsCorpusSession`、`DrsCorpusSourceOptions`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/host/index/drs-source.feature 的锚点与源码导出一一对应

  Scenario: 【现状】host/index/drs-source 的镜像随版本切片发布
    Given 版本阶梯把该文件安排在 0.8.31（rc 首版 0.8.31-rc.1）
    When 该版本发布
    Then 镜像与本切片同 commit 进入发布物
