#!/usr/bin/env node
/**
 * bdd-anchors —— BDD 镜像与版本阶梯的核对测试（node:test，零依赖）。
 *
 * 断言目标是 scripts/bdd-ladder.json（唯一真源）与 bdd/ 镜像树、src/ 源码树三者一致：
 *   1. manifest 的切片数 = src/ 下的源文件数，路径一一对应（1 文件 = 1 版本 = 1 镜像）；
 *   2. 版本号严格递增且不重复，rc 号与正式号一一配对；
 *   3. 已标记发布的切片必须有镜像；镜像路径必须由 src 路径派生（不许手写错位）；
 *   4. 每个镜像都必须有 `# @bdd-source`（指向存在的 src）、≥1 `# @bdd-anchor`、≥1 `Scenario:`；
 *   5. bdd/ 下不许有 manifest 之外的孤儿镜像。
 *
 * 复原演示（先红）：把某个切片的 published.release 改成 true 而其镜像不存在 → 本测试变红。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(ROOT, 'scripts', 'bdd-ladder.json'), 'utf8'));
const slices = manifest.slices ?? [];

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) out.push(p);
  }
  return out;
}

const rel = (p) => p.slice(ROOT.length + 1).split('\\').join('/');
const mirrorFor = (src) => `bdd/${src.replace(/^src\//, '').replace(/\.tsx?$/, '')}.feature`;

const srcFiles = walk(join(ROOT, 'src')).map(rel).sort();
const manifestSrcs = slices.map((s) => s.src);

function mirrorFiles(dir = join(ROOT, 'bdd'), out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) mirrorFiles(p, out);
    else if (entry.name.endsWith('.feature')) out.push(rel(p));
  }
  return out;
}

test('manifest 覆盖 src/ 全部源文件，1 文件 = 1 版本 = 1 镜像', () => {
  assert.equal(slices.length, manifest.totalSlices, 'totalSlices 与 slices 长度必须一致');
  assert.deepEqual([...manifestSrcs].sort(), srcFiles, 'manifest 的 src 清单必须与 src/ 目录逐一对应');
  for (const slice of slices) {
    assert.equal(slice.mirror, mirrorFor(slice.src), `切片 ${slice.index} 的镜像路径必须由 src 派生`);
  }
});

test('版本号严格递增、唯一，rc 号与正式号一一配对', () => {
  const seen = new Set();
  const parse = (v) => v.match(/^(\d+)\.(\d+)\.(\d+)$/);
  let previous = null;
  for (const slice of slices) {
    const m = parse(slice.version);
    assert.ok(m, `切片 ${slice.index} 的版本号必须是 x.y.z：${slice.version}`);
    assert.ok(!seen.has(slice.version), `版本号重复：${slice.version}`);
    seen.add(slice.version);
    const tuple = [+m[1], +m[2], +m[3]];
    if (previous) {
      const cmp = tuple[0] - previous[0] || tuple[1] - previous[1] || tuple[2] - previous[2];
      assert.ok(cmp > 0, `版本号必须严格递增：${slice.version} 跟在 ${previous.join('.')} 之后`);
    }
    previous = tuple;
    assert.equal(slice.rcVersion, `${slice.version}${manifest.rcSuffix}`, `切片 ${slice.index} 的 rc 号必须成对`);
  }
});

test('已发布切片必须有镜像，镜像路径必须落盘', () => {
  const published = slices.filter((s) => s.published?.release === true);
  for (const slice of published) {
    assert.ok(existsSync(join(ROOT, slice.mirror)), `切片 ${slice.index}（${slice.version}）已发布但镜像缺失：${slice.mirror}`);
    assert.ok(slice.published.rc === true, `切片 ${slice.index} 正式已发但 rc 标记未回写`);
  }
});

test('每个镜像都有 @bdd-source（指向存在的 src）、≥1 个 @bdd-anchor 和 ≥1 个 Scenario', () => {
  for (const file of mirrorFiles()) {
    const text = readFileSync(join(ROOT, file), 'utf8');
    const lines = text.split(/\r?\n/);
    const source = lines.find((l) => l.startsWith('# @bdd-source: '));
    assert.ok(source, `${file} 缺少 # @bdd-source`);
    const src = source.slice('# @bdd-source: '.length).trim();
    assert.ok(existsSync(join(ROOT, src)), `${file} 的 @bdd-source 指向不存在的文件：${src}`);
    assert.ok(
      lines.some((l) => l.startsWith('# @bdd-anchor: ') && l.length > '# @bdd-anchor: '.length),
      `${file} 至少需要一个非空 @bdd-anchor`,
    );
    assert.ok(lines.some((l) => /^\s*Scenario:/.test(l)), `${file} 至少需要一个 Gherkin Scenario`);
    assert.ok(posix.basename(file).length > 0, 'sanity');
  }
});

test('bdd/ 下不存在 manifest 之外的孤儿镜像', () => {
  const expected = new Set(slices.map((s) => s.mirror));
  for (const file of mirrorFiles()) {
    assert.ok(expected.has(file), `孤儿镜像（manifest 里没有对应切片）：${file}`);
  }
});
