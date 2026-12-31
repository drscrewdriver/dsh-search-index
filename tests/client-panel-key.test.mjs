#!/usr/bin/env node
/**
 * The content-search request key has exactly one owner.
 * Both the effect issuing the request and the render path comparing it must
 * consume the shared contentRequestKey helper; the separator is produced by
 * String.fromCharCode(0) (KEY_SEP) so one owner stays visible in the bundle.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const BUNDLE = join(HERE, '..', 'lib', 'client.js')
const source = readFileSync(BUNDLE, 'utf8')

const fnMatches = source.match(/function contentRequestKey\(/g) ?? []
assert.equal(fnMatches.length, 1, 'contentRequestKey must be defined exactly once; found ' + fnMatches.length)
const references = source.match(/contentRequestKey/g) ?? []
assert.ok(references.length >= 3, 'the shared key helper must be defined and consumed by both sides; found ' + references.length + ' references')
const sepUses = source.match(/KEY_SEP/g) ?? []
assert.ok(sepUses.length >= 1, 'the NUL separator helper KEY_SEP is missing from the bundle')

console.log('client-panel-key: ok (1 owner, ' + references.length + ' references)')
