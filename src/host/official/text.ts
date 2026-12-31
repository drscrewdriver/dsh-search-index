/**
 * First-party semantic text extraction for official session surface events.
 *
 * Mirrors the official session-query extractSessionEventText semantics
 * structurally: structural boundaries, embedded raw streams, request
 * envelopes, and unknown declaration-merged events contribute no text.
 */
import type { OfficialSurfaceEvent } from './types.ts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function joinText(parts: readonly (string | undefined)[]): string {
  return parts.map(part => (typeof part === 'string' ? part.trim() : '')).filter(Boolean).join('\n')
}

function blockText(block: unknown): string[] {
  if (!isRecord(block)) return []
  switch (block['type']) {
    case 'text':
      return typeof block['text'] === 'string' ? [block['text']] : []
    case 'reasoning':
      return []
    case 'tool-call':
      return [block['name'], block['arguments']].filter((v): v is string => typeof v === 'string')
    case 'tool-result': {
      const content = block['content']
      return Array.isArray(content) ? content.flatMap(blockText) : []
    }
    default:
      return []
  }
}

function contentText(content: unknown): string {
  if (typeof content === 'string') return content.trim()
  if (!Array.isArray(content)) return ''
  return joinText(content.flatMap(blockText))
}

function turnEndText(data: Record<string, unknown>): string {
  const reason = data['reason']
  if (!isRecord(reason)) return ''
  switch (reason['kind']) {
    case 'error': {
      const error = reason['error']
      const message = isRecord(error) && typeof error['message'] === 'string' ? error['message'] : ''
      return joinText(['error', message])
    }
    case 'aborted':
      return 'aborted'
    case 'max-tokens':
    case 'interrupted':
      return String(reason['kind'])
    case 'completed':
      return ''
    default:
      return ''
  }
}

/** Extract user-visible/searchable semantic text from one surface event. */
export function extractEventText(event: OfficialSurfaceEvent): string {
  const data = isRecord(event.data) ? event.data : {}
  switch (event.type) {
    case 'user/message':
      return contentText(data['content'])
    case 'assistant/message': {
      const message = isRecord(data['message']) ? data['message'] : {}
      return contentText(message['content'])
    }
    case 'tool/call':
      return joinText([data['name'], data['arguments']].filter((v): v is string => typeof v === 'string'))
    case 'tool/result': {
      const message = isRecord(data['message']) ? data['message'] : {}
      const error = isRecord(data['error']) ? data['error'] : {}
      return joinText([
        contentText(message['content']),
        typeof error['name'] === 'string' ? error['name'] : '',
        typeof error['code'] === 'string' ? error['code'] : '',
      ])
    }
    case 'todo/write': {
      const todos = Array.isArray(data['todos']) ? data['todos'] : []
      return joinText(todos.flatMap((todo) => {
        if (!isRecord(todo)) return []
        return [todo['status'], todo['content']].filter((v): v is string => typeof v === 'string')
      }))
    }
    case 'turn/end':
      return turnEndText(data)
    default:
      return ''
  }
}
