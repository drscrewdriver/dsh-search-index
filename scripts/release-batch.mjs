#!/usr/bin/env node
/**
 * release-batch.mjs —— 批量跑切片（每批 = 连续 N 个切片 = 2N 次发布）。
 *
 * 只做编排，不做发布：逐个把 `release-slice.mjs --next` 跑一遍，任何一片失败立即
 * 停止（不跳片、不重试、不带病前进），最后打印本批结果表。中断可续：manifest 里
 * 未发布的第一个切片就是下一次的起点。
 *
 *   node scripts/release-batch.mjs --count 10              真发 10 个切片（20 个版本）
 *   node scripts/release-batch.mjs --count 10 --dry-run    本地空跑，不动 registry
 *   node scripts/release-batch.mjs --count 10 --skip-gate  跳门禁（仅限演练）
 */

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const value = (f) => {
  const i = args.indexOf(f);
  return i >= 0 ? args[i + 1] : undefined;
};
const count = Number(value('--count') ?? '10');
if (!Number.isInteger(count) || count < 1) {
  console.error('release-batch: --count must be a positive integer');
  process.exit(2);
}
const passthrough = ['--dry-run', '--skip-gate'].filter((f) => args.includes(f));

const manifestPath = join(ROOT, 'scripts', 'bdd-ladder.json');

const results = [];
let failed = false;
for (let i = 0; i < count; i += 1) {
  const before = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const slice = before.slices.find((s) => !s.published?.release);
  if (!slice) {
    console.log('\n[release-batch] 阶梯已全部发完，提前收工');
    break;
  }
  console.log(`\n########## batch ${i + 1}/${count}: ${before.repo} slice ${slice.index} (${slice.version}) ##########`);
  const res = spawnSync(
    process.execPath,
    ['scripts/release-slice.mjs', '--index', String(slice.index), ...passthrough],
    { cwd: ROOT, stdio: 'inherit' },
  );
  if (res.status !== 0) {
    results.push({ index: slice.index, version: slice.version, ok: false });
    failed = true;
    console.error(`\n[release-batch] slice ${slice.index} (${slice.version}) FAILED — 批次停止，manifest 未回写`);
    break;
  }
  results.push({ index: slice.index, version: slice.version, ok: true });
}

const after = JSON.parse(readFileSync(manifestPath, 'utf8'));
const released = after.slices.filter((s) => s.published?.release).length;
console.log('\n================ batch summary ================');
for (const r of results) console.log(`${r.ok ? 'OK  ' : 'FAIL'} slice ${r.index} -> ${r.version}`);
console.log(`released ${released}/${after.totalSlices} slices in ${after.repo}`);
if (failed) process.exit(1);
