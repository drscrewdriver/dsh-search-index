#!/usr/bin/env node
/**
 * 会话身份纯函数全分支（0.10.1）。
 *
 * 为什么要有这个测试
 * ------------------
 * 检索结果行要显示「会话 UUID + 当前标题」，但标题有两个来源：list-sessions
 * 的当前标题快照（权威）与命中自带的 title（索引文档，可能滞后）。优先级与
 * 兜底顺序一旦写反，用户就会看到旧标题；渲染路径本套件跑不到，所以规则抽成
 * src/client/session-identity.ts 的纯函数，这里逐分支钉死。
 *
 * Usage: node tests/session-identity.test.mjs
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { currentSessionTitle, sessionUuid } from '../src/client/session-identity.ts'

test('sessionUuid 剥掉 session- / session_ 前缀', () => {
  assert.equal(sessionUuid('session-0f3a9c'), '0f3a9c')
  assert.equal(sessionUuid('session_0f3a9c'), '0f3a9c')
})

test('sessionUuid 无前缀、带空白、空串', () => {
  assert.equal(sessionUuid('0f3a9c'), '0f3a9c')
  assert.equal(sessionUuid('  session-0f3a9c  '), '0f3a9c')
  assert.equal(sessionUuid(''), '')
  assert.equal(sessionUuid('   '), '')
})

test('sessionUuid 只剥一次前缀', () => {
  assert.equal(sessionUuid('session-session-x'), 'session-x')
})

test('currentSessionTitle 列表标题优先于命中标题', () => {
  const titles = new Map([['session-a', '新标题']])
  assert.equal(currentSessionTitle('session-a', '旧标题', titles, '未命名'), '新标题')
})

test('currentSessionTitle 列表未到达时回退命中标题', () => {
  assert.equal(currentSessionTitle('session-a', '命中标题', undefined, '未命名'), '命中标题')
  assert.equal(currentSessionTitle('session-a', '命中标题', new Map(), '未命名'), '命中标题')
})

test('currentSessionTitle 列表里没有该会话时回退命中标题', () => {
  const titles = new Map([['session-b', '别的会话']])
  assert.equal(currentSessionTitle('session-a', '命中标题', titles, '未命名'), '命中标题')
})

test('currentSessionTitle 列表标题为空串时仍回退命中标题', () => {
  const titles = new Map([['session-a', '   ']])
  assert.equal(currentSessionTitle('session-a', '命中标题', titles, '未命名'), '命中标题')
})

test('currentSessionTitle 两侧都空则用未命名文案', () => {
  assert.equal(currentSessionTitle('session-a', '', new Map([['session-a', '']]), '未命名'), '未命名')
  assert.equal(currentSessionTitle('session-a', undefined, undefined, '未命名'), '未命名')
})

test('currentSessionTitle 去掉标题首尾空白', () => {
  const titles = new Map([['session-a', '  标题  ']])
  assert.equal(currentSessionTitle('session-a', '', titles, '未命名'), '标题')
  assert.equal(currentSessionTitle('session-a', '  命中  ', undefined, '未命名'), '命中')
})
