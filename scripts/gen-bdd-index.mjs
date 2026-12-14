#!/usr/bin/env node
/**
 * gen-bdd-index.mjs —— BDD 镜像骨架生成器（自包含，零依赖）。
 *
 * 唯一映射真源是 scripts/bdd-ladder.json：1 个 src 文件 = 1 个版本 = 1 个 bdd 镜像。
 * 本脚本只负责「按 manifest 把某个切片的镜像写到 bdd/<与 src 同路径>.feature」，
 * 内容全部由源码派生，因此是幂等的：同样的源码 + 同样的 manifest → 同样的字节。
 *
 *   node scripts/gen-bdd-index.mjs                 生成下一个未发布切片的镜像
 *   node scripts/gen-bdd-index.mjs --index 3       生成第 3 个切片
 *   node scripts/gen-bdd-index.mjs --src src/a.ts  按源码路径生成
 *   node scripts/gen-bdd-index.mjs --all           生成全部切片（终态铺底/审计用）
 *   node scripts/gen-bdd-index.mjs --check         只比对，不写；有漂移退码 1
 *
 * 镜像格式（Gherkin，锚点用 `#` 注释，供 bdd-anchors 核对测试正则解析）：
 *   # @bdd-source: src/a.ts      —— 必须是存在的 src 文件
 *   # @bdd-anchor: <symbol>      —— ≥1 个，取自源码的实际导出面
 *   # @bdd-ladder: <version>     —— 该镜像随哪个版本发布
 *   # @bdd-hash: <sha256/12>     —— 源码内容指纹，源码改动即触发镜像更新
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = join(ROOT, 'scripts', 'bdd-ladder.json');

const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const ALL = args.includes('--all');
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const slices = manifest.slices ?? [];
if (slices.length === 0) {
  console.error('gen-bdd-index: manifest has no slices');
  process.exit(2);
}

const wantIndex = flag('--index');
const wantSrc = flag('--src');

function selectTargets() {
  if (wantIndex !== undefined) {
    const n = Number(wantIndex);
    const slice = slices.find((s) => s.index === n);
    if (!slice) throw new Error(`no slice with index ${n}`);
    return [slice];
  }
  if (wantSrc !== undefined) {
    const norm = wantSrc.replace(/\\/g, '/');
    const slice = slices.find((s) => s.src === norm);
    if (!slice) throw new Error(`no slice for src ${norm}`);
    return [slice];
  }
  if (ALL) return slices;
  const next = slices.find((s) => !s.published?.release);
  if (!next) return [];
  return [next];
}

const ANCHOR_PATTERNS = [
  /^\s*export\s+(?:declare\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/,
  /^\s*export\s+(?:declare\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)/,
  /^\s*export\s+(?:declare\s+)?(?:interface|type|enum)\s+([A-Za-z_$][\w$]*)/,
  /^\s*export\s+(?:const|let|var)\s+([A-Za-z_$][\w$]*)/,
  /^\s*export\s+default\s+(?:async\s+)?(?:function|class)\s+([A-Za-z_$][\w$]*)/,
];

function extractAnchors(text) {
  const found = [];
  const seen = new Set();
  const push = (name) => {
    if (name && !seen.has(name)) {
      seen.add(name);
      found.push(name);
    }
  };
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('//') || line.startsWith('*') || line.startsWith('/*')) continue;
    const reexport = line.match(/^\s*export\s*\{([^}]*)\}/);
    if (reexport) {
      for (const part of reexport[1].split(',')) {
        const name = part.trim().split(/\s+as\s+/).pop();
        if (/^[A-Za-z_$][\w$]*$/.test(name ?? '')) push(name);
      }
      continue;
    }
    for (const re of ANCHOR_PATTERNS) {
      const m = line.match(re);
      if (m) {
        push(m[1]);
        break;
      }
    }
  }
  if (found.length === 0) found.push('module');
  return found.slice(0, 6);
}

function featureName(src) {
  return src.replace(/^src\//, '').replace(/\.tsx?$/, '');
}

function render(slice) {
  const srcPath = join(ROOT, slice.src);
  if (!existsSync(srcPath)) throw new Error(`missing source for slice ${slice.index}: ${slice.src}`);
  const text = readFileSync(srcPath, 'utf8');
  const anchors = extractAnchors(text);
  const hash = createHash('sha256').update(text).digest('hex').slice(0, 12);
  const name = featureName(slice.src);
  const anchorList = anchors.map((a) => `\`${a}\``).join('、');
  const lines = [
    `# @bdd-source: ${slice.src}`,
    ...anchors.map((a) => `# @bdd-anchor: ${a}`),
    `# @bdd-ladder: ${slice.version}`,
    `# @bdd-hash: ${hash}`,
    '',
    `Feature: ${name}`,
    `  作为本仓维护者`,
    `  我需要 ${slice.src} 的对外行为被规格化描述`,
    `  以便版本切片发布时复核该文件的外部契约是否被无意破坏`,
    '',
    `  Scenario: 【现状】${name} 的导出面与锚点一致`,
    `    Given 源码文件 "${slice.src}" 存在于当前工作树`,
    `    And 其导出面包含 ${anchorList}`,
    `    When 运行本仓门禁测试（含 bdd-anchors 核对）`,
    `    Then 镜像 ${slice.mirror} 的锚点与源码导出一一对应`,
    '',
    `  Scenario: 【现状】${name} 的镜像随版本切片发布`,
    `    Given 版本阶梯把该文件安排在 ${slice.version}（rc 首版 ${slice.rcVersion}）`,
    `    When 该版本发布`,
    `    Then 镜像与本切片同 commit 进入发布物`,
    '',
  ];
  return { content: lines.join('\n'), hash };
}

let changed = 0;
let unchanged = 0;
for (const slice of selectTargets()) {
  const target = join(ROOT, slice.mirror);
  const { content } = render(slice);
  const existing = existsSync(target) ? readFileSync(target, 'utf8') : null;
  if (existing === content) {
    unchanged += 1;
    if (!CHECK) console.log(`unchanged ${slice.mirror}`);
    continue;
  }
  if (CHECK) {
    changed += 1;
    console.log(`${existing === null ? 'missing' : 'drift'} ${slice.mirror}`);
    continue;
  }
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content, 'utf8');
  changed += 1;
  console.log(`${existing === null ? 'created' : 'updated'} ${slice.mirror}`);
}

if (CHECK && changed > 0) {
  console.error(`gen-bdd-index --check: ${changed} mirror(s) out of date, ${unchanged} up to date`);
  process.exit(1);
}
if (!CHECK) console.log(`gen-bdd-index: ${changed} written, ${unchanged} unchanged (${manifest.repo})`);
