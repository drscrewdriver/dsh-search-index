#!/usr/bin/env node
/**
 * release-slice.mjs —— 单个切片的「rc → 正式」双发循环体（自包含，零依赖）。
 *
 * 一个切片 = 一个 src 文件 = 一个 bdd 镜像 = 两个 npm 版本（<ver>-rc.1 与 <ver>）。
 * 映射真源是 scripts/bdd-ladder.json；本脚本只执行 spec §技术方案-2 的 13 步循环体：
 *
 *   1. 生成/校验本切片镜像（gen-bdd-index --index N）
 *   2. rc 手：bump <ver>-rc.1 → CHANGELOG rc 行 → 门禁 → chore(release) commit → tag
 *            → npm view 复核未占用 → npm publish --tag rc
 *   3. 正式手：bump <ver> → CHANGELOG 正式行 → 门禁 → chore(release) commit → tag
 *            → npm view 复核 → npm publish --tag latest
 *   4. manifest 回写 rc/正式双标记并提交
 *
 *   node scripts/release-slice.mjs --next            下一个未发布切片（默认）
 *   node scripts/release-slice.mjs --index 3         指定切片
 *   node scripts/release-slice.mjs --next --dry-run  本地全跑，但绝不 publish 真 registry
 *   node scripts/release-slice.mjs --next --skip-gate  跳门禁（只在 dry-run 演练里用）
 *
 * 发布目标固定为公共 registry：运行前须 `export npm_config_registry=https://registry.npmjs.org`
 * （镜像站是只读代理，preflight 会先拦下）。
 *
 * 任意一步失败立即中止且不做「半个版本」：rc 手失败则不进入正式手；正式手失败则
 * 保留 rc 已发布事实并在末尾打印人工处置指引（rc 号不复用，修正进下一切片）。
 */

import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = join(ROOT, 'scripts', 'bdd-ladder.json');
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const value = (f) => {
  const i = args.indexOf(f);
  return i >= 0 ? args[i + 1] : undefined;
};

const DRY = has('--dry-run');
const SKIP_GATE = has('--skip-gate');
// LADDER_FAST=1: skip waiting for staged promotion and skip the redundant second
// gate. The release hand ships the same tree as the rc hand (zero content commits
// in between by construction), so one gate covers both; promotion is verified
// later by reconcile.mjs instead of blocking every slice for minutes.
const FAST = process.env.LADDER_FAST === '1';
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const pkgPath = join(ROOT, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const PKG_NAME = pkg.name;
const REGISTRY = pkg.publishConfig?.registry ?? 'https://registry.npmjs.org';

function die(message) {
  console.error(`\n[release-slice] ABORT: ${message}`);
  process.exit(1);
}

function step(label) {
  console.log(`\n=== ${label}`);
}

/** Quote one argv token for shell:true (npm/git are shims on Windows). */
const q = (a) => (/[\s()&|<>^"%]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a);

function run(cmd, argv, opts = {}) {
  const line = [cmd, ...argv].map(q).join(' ');
  console.log(`$ ${line}`);
  const res = spawnSync(cmd, argv, { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
  if (res.status !== 0) {
    if (opts.allowFailure) return res.status;
    die(`command failed (${res.status}): ${line}`);
  }
  return res.status;
}

function capture(cmd, argv) {
  const res = spawnSync(cmd, argv, { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32' });
  return { status: res.status, out: `${res.stdout ?? ''}${res.stderr ?? ''}`.trim() };
}

/**
 * Commit via -F so the message never goes through shell quoting: cmd.exe
 * cannot carry nested quotes, and `chore(release): x` breaks unquoted.
 */
function commit(message) {
  const file = join(ROOT, '.git', 'LADDER_COMMIT_MSG');
  writeFileSync(file, `${message}\n`, 'utf8');
  try {
    // A resumed slice may find its write-back already committed: an empty commit
    // is not a failure, it means the fact is already recorded.
    const res = spawnSync('git', ['commit', '-F', file], {
      cwd: ROOT,
      encoding: 'utf8',
      shell: process.platform === 'win32',
    });
    const out = `${res.stdout ?? ''}${res.stderr ?? ''}`;
    process.stdout.write(out);
    if (res.status !== 0 && !/nothing to commit|no changes added to commit/i.test(out)) {
      die(`git commit failed (${res.status})`);
    }
  } finally {
    rmSync(file, { force: true });
  }
}

// ---------------------------------------------------------------- selection

const wantIndex = value('--index');
let slice;
if (wantIndex !== undefined) {
  slice = manifest.slices.find((s) => s.index === Number(wantIndex));
  if (!slice) die(`no slice with index ${wantIndex}`);
} else {
  slice = manifest.slices.find((s) => !s.published?.release);
  if (!slice) die('every slice is already released');
}
if (slice.published?.release) die(`slice ${slice.index} (${slice.version}) is already released`);

const version = slice.version;
const rcVersion = slice.rcVersion;
const today = new Date().toISOString().slice(0, 10);

console.log(`repo=${manifest.repo} pkg=${PKG_NAME} slice=${slice.index}/${manifest.totalSlices}`);
console.log(`src=${slice.src}  mirror=${slice.mirror}  type=${slice.type}`);
console.log(`rc=${rcVersion}  release=${version}  dryRun=${DRY}  skipGate=${SKIP_GATE}`);

// ---------------------------------------------------------------- preflight

step('preflight');
// The ladder publishes to the public registry; a mirror (e.g. npmmirror) is a
// read-only proxy and would fail *inside* a version bump. Fail before any write.
const REQUIRED_REGISTRY = 'https://registry.npmjs.org';
const effectiveRegistry = capture('npm', ['config', 'get', 'registry']).out.trim().replace(/\/+$/, '');
if (effectiveRegistry !== REQUIRED_REGISTRY) {
  die(
    `npm registry is ${effectiveRegistry || '(empty)'}, the ladder publishes to ${REQUIRED_REGISTRY}; ` +
      `export npm_config_registry=${REQUIRED_REGISTRY}`,
  );
}
if (DRY) {
  const base = capture('git', ['rev-parse', '--short', 'HEAD']);
  console.log(`dry-run base commit: ${base.out}`);
  console.log('dry-run never publishes; undo with: git reset --hard ' + base.out + ' && git tag -d v' + rcVersion + ' v' + version);
} else {
  const who = capture('npm', ['whoami', '--registry', REGISTRY]);
  if (who.status !== 0) die(`npm whoami failed (not logged in?): ${who.out}`);
  console.log(`npm user: ${who.out}`);
}
const dirty = capture('git', ['status', '--porcelain']);
if (dirty.out !== '') die(`working tree is not clean:\n${dirty.out}`);
const branch = capture('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
if (branch.out !== 'main') die(`expected branch main, got ${branch.out}`);

// A slice is a multi-minute transaction (two gates, two publishes, two commits).
// Two overlapping runs would interleave version bumps and corrupt the ladder, so
// hold an exclusive lock for the whole slice and refuse to start if one is live.
const LOCK = join(ROOT, '.git', 'ladder.lock');
(function acquireLock() {
  if (existsSync(LOCK)) {
    const raw = readFileSync(LOCK, 'utf8').trim();
    const [pid, stamp] = raw.split(' ');
    const age = Date.now() - Number(stamp);
    if (Number.isFinite(age) && age < 3 * 3600_000) {
      die(
        `another release-slice is already running (pid ${pid}, lock age ${Math.round(age / 60_000)}m). ` +
          `If that process is dead, delete ${LOCK} and retry.`,
      );
    }
    console.log(`[lock] stale lock taken over (${raw})`);
  }
  writeFileSync(LOCK, `${process.pid} ${Date.now()}`, 'utf8');
  const release = () => {
    try {
      if (existsSync(LOCK)) rmSync(LOCK, { force: true });
    } catch {
      /* best effort */
    }
  };
  process.on('exit', release);
  process.on('SIGINT', () => {
    release();
    process.exit(130);
  });
  process.on('SIGTERM', () => {
    release();
    process.exit(143);
  });
})();

// ---------------------------------------------------------------- helpers

function setVersion(next) {
  for (const rel of manifest.versionFiles) {
    const file = join(ROOT, rel);
    if (!existsSync(file)) die(`version file missing: ${rel}`);
    const text = readFileSync(file, 'utf8');
    if (rel.endsWith('CHANGELOG.md')) continue;
    const re = /("version"\s*:\s*")([^"]*)(")/;
    if (!re.test(text)) die(`no version field in ${rel}`);
    const out = text.replace(re, (_m, a, _old, c) => `${a}${next}${c}`);
    if (out !== text) writeFileSync(file, out, 'utf8');
  }
  const p = JSON.parse(readFileSync(pkgPath, 'utf8'));
  if (p.version !== next) die(`package.json version did not take the bump: ${p.version}`);
  console.log(`version -> ${next} in ${manifest.versionFiles.filter((f) => !f.endsWith('CHANGELOG.md')).join(', ')}`);
}

function changelogLine(next, kind) {
  const file = join(ROOT, 'CHANGELOG.md');
  const text = readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  const marker = `## ${next} (${today})`;
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exactHeader = new RegExp(`^## ${escapeRe(next)}(?:\\s|$)`);
  if (lines.some((l) => exactHeader.test(l))) {
    // Resume path: the section is already there from the interrupted run.
    console.log(`CHANGELOG already carries ${next}, keeping it`);
    return;
  }
  const bullet =
    kind === 'rc'
      ? `- 预发布：BDD 镜像 \`${slice.mirror}\` 与本切片同 commit；正式版为同构建双发。`
      : `- ${slice.type} 切片：BDD 镜像 \`${slice.mirror}\` 对应 \`${slice.src}\`；本版无额外内容提交。`;
  const block = [marker, '', bullet, ''];
  const idx = lines.findIndex((l) => /^## /.test(l));
  const at = idx < 0 ? lines.length : idx;
  lines.splice(at, 0, ...block);
  writeFileSync(file, lines.join('\n'), 'utf8');
  console.log(`CHANGELOG <- ${marker}`);
}

function gate(label) {
  if (FAST && label === 'release') {
    console.log('[fast] release-hand gate skipped: the rc hand already gated this tree');
    return;
  }
  if (SKIP_GATE) {
    console.log(`[skip-gate] ${label}`);
    return;
  }
  for (const cmd of manifest.gate) {
    const [bin, ...rest] = cmd.split(' ');
    run(bin, rest);
  }
}

function ensureNotPublished(v) {
  const res = capture('npm', ['view', `${PKG_NAME}@${v}`, 'version', '--registry', REGISTRY]);
  if (res.status === 0 && res.out.includes(v)) die(`version already on the registry: ${v}`);
  console.log(`npm view ${PKG_NAME}@${v} -> unoccupied (${res.out.split('\n')[0] || '404'})`);
}

function publish(tag, { wait = true } = {}) {
  if (DRY) {
    console.log(`[dry-run] would run: npm publish --tag ${tag}  (${PKG_NAME}@${currentVersion()})`);
    return;
  }
  console.log(`$ npm publish --tag ${tag} --registry ${REGISTRY}`);
  const res = spawnSync('npm', ['publish', '--tag', tag, '--registry', REGISTRY], {
    cwd: ROOT,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  const out = `${res.stdout ?? ''}${res.stderr ?? ''}`;
  process.stdout.write(out);
  if (res.status !== 0 && !/previously (staged|published)|Cannot publish over/i.test(out)) {
    die(`npm publish failed (${res.status})`);
  }
  // A publish under the legacy 2FA-bypass token lands in the staging area first
  // and is promoted a few minutes later: right after the command the version is
  // still 404 and a second publish answers E409. Poll instead of believing
  // either of those two signals.
  if (wait) waitForVersion(currentVersion());
  else console.log('publish accepted; promotion is polled separately');
}

const sleepSync = (ms) => {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
};

/** Poll the registry until `v` is served, or give up (never re-publish). */
function waitForVersion(v, { attempts = 50, everyMs = 30_000 } = {}) {
  for (let i = 1; i <= attempts; i += 1) {
    const res = capture('npm', ['view', `${PKG_NAME}@${v}`, 'version', '--registry', REGISTRY]);
    if (res.status === 0 && res.out.includes(v)) {
      console.log(`registry now serves ${PKG_NAME}@${v} (poll ${i}/${attempts})`);
      return;
    }
    console.log(`staged, waiting for ${v} to be promoted (poll ${i}/${attempts}, ${everyMs / 1000}s)`);
    if (i < attempts) sleepSync(everyMs);
  }
  die(
    `${v} never appeared on ${REGISTRY} within ${(attempts * everyMs) / 60_000} min. ` +
      'It may still be in the staging area: do NOT re-run the slice — check npmjs.com, then resume from the manifest.',
  );
}

function currentVersion() {
  return JSON.parse(readFileSync(pkgPath, 'utf8')).version;
}

function commitAndTag(next) {
  run('git', ['add', '-A']);
  commit(`chore(release): ${next}`);
  run('git', ['tag', `v${next}`]);
  const head = capture('git', ['rev-parse', '--short', 'HEAD']);
  console.log(`committed + tagged v${next} @ ${head.out}`);
}

// ---------------------------------------------------------------- rc hand

// Resume: the rc was already published and committed, only the release hand is
// left (a gate failure between the two hands used to strand the slice). An rc
// number is never reused, so this is the only safe way forward.
const RESUME = !DRY && slice.published?.rc === true && slice.published?.release !== true;

if (RESUME) {
  step(`resume: ${rcVersion} is already live, release hand only`);
  run('node', ['scripts/gen-bdd-index.mjs', '--check']);
} else {
  step(`rc hand: ${rcVersion}`);
  run('node', ['scripts/gen-bdd-index.mjs', '--index', String(slice.index)]);
  run('node', ['scripts/gen-bdd-index.mjs', '--check']);
  setVersion(rcVersion);
  changelogLine(rcVersion, 'rc');
  gate('rc');
  ensureNotPublished(rcVersion);
  commitAndTag(rcVersion);
  publish('rc', { wait: false });

  // Record the rc hand immediately, before waiting for promotion: staging can
  // lag past any poll budget, and the manifest must never lose the fact that
  // this rc number is spent. The next run then resumes at the release hand.
  step('record rc');
  const afterRc = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  afterRc.slices.find((s) => s.index === slice.index).published = { rc: true, release: false };
  writeFileSync(MANIFEST, JSON.stringify(afterRc, null, 2) + '\n', 'utf8');
  run('git', ['add', '-A']);
  commit(`chore(ladder): ${rcVersion} is live on the rc tag`);

  if (!DRY && !FAST) {
    waitForVersion(rcVersion);
    const tags = capture('npm', ['dist-tag', 'ls', PKG_NAME, '--registry', REGISTRY]);
    console.log(tags.out);
  }
}

// ---------------------------------------------------------------- release hand

step(`release hand: ${version}`);
setVersion(version);
changelogLine(version, 'release');
gate('release');
ensureNotPublished(version);
commitAndTag(version);
publish('latest', { wait: !FAST });

// ---------------------------------------------------------------- manifest write-back

step('manifest write-back');
slice.published = { rc: true, release: true };
const stored = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const target = stored.slices.find((s) => s.index === slice.index);
target.published = { rc: true, release: true };
writeFileSync(MANIFEST, JSON.stringify(stored, null, 2) + '\n', 'utf8');
run('git', ['add', '-A']);
commit(`chore(ladder): mark ${version} published`);

if (FAST && !DRY) console.log('[fast] promotion of both hands is verified by reconcile.mjs, not here');
console.log(`\n[release-slice] slice ${slice.index} done: ${rcVersion} + ${version}${DRY ? ' (dry-run: registry untouched)' : ''}`);
