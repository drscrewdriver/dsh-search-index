#!/usr/bin/env node
import assert from 'node:assert/strict'
import test from 'node:test'
import { splitHighlights } from '../src/client/highlight.ts'

test('no spans returns the whole snippet unmarked', () => {
  assert.deepEqual(splitHighlights('hello world', []), [{ text: 'hello world', mark: false }])
  assert.deepEqual(splitHighlights('hello world', undefined), [{ text: 'hello world', mark: false }])
  assert.deepEqual(splitHighlights('', [{ start: 0, end: 3 }]), [])
})

test('UTF-16 spans mark the exact slice', () => {
  const pieces = splitHighlights('say hello now', [{ start: 4, end: 9 }])
  assert.deepEqual(pieces, [
    { text: 'say ', mark: false },
    { text: 'hello', mark: true },
    { text: ' now', mark: false },
  ])
})

test('overlapping and out-of-range spans are merged and clamped', () => {
  const pieces = splitHighlights('abcdef', [{ start: 3, end: 5 }, { start: 1, end: 3 }, { start: 2, end: 4 }, { start: 10, end: 20 }, { start: -5, end: 1 }])
  assert.deepEqual(pieces, [
    { text: 'abcde', mark: true },
    { text: 'f', mark: false },
  ])
})

test('invalid spans are ignored', () => {
  const pieces = splitHighlights('abc', [{ start: 3, end: 2 }, { start: Number.NaN, end: 1 }])
  assert.deepEqual(pieces, [{ text: 'abc', mark: false }])
})
