#!/usr/bin/env node
/**
 * 面板结构断言（0.8.45）：标题模式与内容模式两处行渲染都必须带会话 UUID，
 * 且标题走 currentSessionTitle（列表标题优先）。
 *
 * 为什么要有这个测试
 * ------------------
 * 渲染路径本套件跑不到（无 DOM/React 测试依赖），但「两处都显示 UUID」是
 * 用户可见的验收点，漏掉一处就会让内容模式缺身份。这里直接读 panel.tsx
 * 的源码文本，按出现次数钉死：dsws_uuid / currentSessionTitle 各两处，
 * 且两个新 class 都在样式表里定义。
 *
 * Usage: node tests/client-session-identity.test.mjs
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(join(HERE, '..', 'src', 'client', 'panel.tsx'), 'utf8')

/** 字面量计数（不走正则，避免把源码里的括号当分组）。 */
const count = (needle) => source.split(needle).length - 1

test('panel 引入 session-identity 两函数', () => {
  assert.ok(source.includes("from './session-identity.ts'"), 'panel.tsx must import the session-identity module')
  assert.ok(source.includes('sessionUuid'), 'panel.tsx must use sessionUuid')
  assert.ok(source.includes('currentSessionTitle'), 'panel.tsx must use currentSessionTitle')
})

test('标题模式与内容模式各渲染一处 dsws_uuid', () => {
  const jsx = count("className: 'dsws_uuid'")
  assert.equal(jsx, 2, 'both title and content rows must render a dsws_uuid span; found ' + jsx)
})

test('标题模式与内容模式各走一次 currentSessionTitle', () => {
  const calls = count('currentSessionTitle(item.sessionId')
  assert.equal(calls, 2, 'both modes must resolve the current title; found ' + calls)
})

test('titleById 以 list-sessions 为权威标题源', () => {
  assert.ok(source.includes('const titleById = useMemo<Map<string, string>>'), 'titleById memo must exist')
  assert.ok(source.includes('.map(s => [s.sessionId, s.title])'), 'titleById must map sessionId -> current title')
  assert.ok(source.includes('[sessions],'), 'titleById must depend on the sessions list')
})

test('两个新 class 都在样式表中定义', () => {
  assert.ok(source.includes('.dsws_rowMeta{'), 'CSS must define .dsws_rowMeta')
  assert.ok(source.includes('.dsws_uuid{'), 'CSS must define .dsws_uuid')
})
