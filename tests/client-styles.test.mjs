#!/usr/bin/env node
/**
 * The stylesheet has no orphan selectors, and the client reads its config
 * scope from a single place (configForms bound scope; defaults when absent).
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const CLIENT_DIR = join(HERE, '..', 'src', 'client')
const files = readdirSync(CLIENT_DIR).filter(f => f.endsWith('.ts') || f.endsWith('.tsx'))
const sources = new Map(files.map(f => [f, readFileSync(join(CLIENT_DIR, f), 'utf8')]))

const CSS_DECL = 'const CSS = `'
const owners = [...sources.entries()].filter(([, src]) => src.includes(CSS_DECL))
assert.equal(owners.length, 1, 'the stylesheet must have exactly one owner; found ' + owners.length)
const [cssFile, cssSource] = owners[0]
const cssStart = cssSource.indexOf(CSS_DECL)
const cssEnd = cssSource.indexOf('`', cssStart + CSS_DECL.length)
const css = cssSource.slice(cssStart, cssEnd)
console.log('  stylesheet owner: ' + cssFile)

const classes = new Set()
for (const m of css.matchAll(/\.(dsws_[A-Za-z0-9_]+)/g)) classes.add(m[1])
assert.ok(classes.size > 20, 'the stylesheet should still define the panel classes; found ' + classes.size)

const code = [...sources.values()].join('\n').replace(css, '')
const orphans = []
for (const name of [...classes].sort()) {
  const hits = (code.match(new RegExp(name + '(?![A-Za-z0-9_])', 'g')) ?? []).length
  if (hits === 0) orphans.push(name)
}
assert.deepEqual(orphans, [], 'every stylesheet class must be referenced from code; orphaned: ' + orphans.join(', '))
assert.ok(code.includes('dsws_hl'), 'highlight mark class must be referenced from code')

const entrySource = sources.get('index.ts')
assert.ok(entrySource !== undefined, 'src/client/index.ts must exist')
assert.equal((entrySource.match(/configForms/g) ?? []).length >= 1, true, 'config scope must come from configForms')
assert.ok(entrySource.includes('FALLBACK_SCOPE'), 'a defaults scope must exist when configForms is absent')
assert.ok(/enabled !== false/.test(code), 'the entry must consult enabled from the shared scope')
assert.ok(/complete === false/.test(code), 'the panel must surface the incomplete-index hint (complete === false)')

console.log('client-styles: ok (' + classes.size + ' classes, 0 orphans, 1 configForms chain)')
