/**
 * Search panel (0.4 line): title rows and content hits both come from the
 * host route, which in turn reads official sessionQuery / sessionSearch.
 */
import { createElement, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactElement, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { SwitchSearchConfig } from '../config.ts'
import { locateSearchHit, classifyHit, probeHitInDom, replacementJumpTarget, RAIL_INDEX_TURNS, DEEP_MAX_PAGES } from './locate.ts'
import { showLocateHud, updateLocateHud, hideLocateHud, type HudButton } from './locate-hud.ts'
import { callHost, fetchHitOriginal, fetchLocateRows, prewarmHits, type HostContentHit, type HostSessionItem, type SwitchSessionsService, type SwitchUiWorkspaceService } from './host-api.ts'
import { splitHighlights } from './highlight.ts'
import { clampScroll, clearSnapshot, readSnapshot, writeSnapshot, type QuerySnapshot } from './query-history.ts'
import { translate, type LocaleKey } from './locales.ts'
import { filterTitleRows, type TitleArchivedDomain } from './title-filter.ts'
import { currentSessionTitle, sessionUuid } from './session-identity.ts'
import { LABELS, isInvokeChord } from './platform.ts'

/** Structural settings scope (configForms bound namespace). */
export interface SwitchScopeLike<T> {
  getSnapshot(): { status?: 'loading' | 'ready' | 'unavailable'; value: T | undefined; revision?: number; writable?: boolean }
  subscribe(listener: () => void): () => void
  set?(field: string, value: unknown): Promise<void>
}

/** The locale dictionary face the renderer may hand the panel as t. */
type CardLocale = (key: LocaleKey, params?: Record<string, unknown>) => string

/** Coarse content-type filter carried to the host content-search. */
type ContentType = 'all' | 'user' | 'reply' | 'tool'

/** Retrieval domain chip (all / active / archived). */
type ArchivedDomain = TitleArchivedDomain

/** Panel mode: title / content. */
type PanelMode = 'title' | 'content'

/** Inline original-text view state for a frozen (compacted/rewritten) hit. */
interface FrozenViewState {
  key: string
  hit: HostContentHit
  loading: boolean
  text?: string
  replacedBy?: number
  error?: string
}

const CONTENT_TYPE_CHIPS: readonly { id: ContentType; labelKey: LocaleKey }[] = [
  { id: 'all', labelKey: 'filter.all' },
  { id: 'user', labelKey: 'filter.user' },
  { id: 'reply', labelKey: 'filter.reply' },
  { id: 'tool', labelKey: 'filter.tool' },
]

const ARCHIVED_CHIPS: readonly { id: ArchivedDomain; labelKey: LocaleKey }[] = [
  { id: 'all', labelKey: 'domain.all' },
  { id: 'active', labelKey: 'domain.active' },
  { id: 'archived', labelKey: 'domain.archived' },
]

/** Field label keys for official match fields (and legacy event type names). */
const FIELD_LABEL_KEYS: Record<string, LocaleKey> = {
  prompt: 'type.user/message',
  'user/message': 'type.user/message',
  response: 'type.assistant/message',
  'assistant/message': 'type.assistant/message',
  'tool-call': 'type.tool/call',
  'tool/call': 'type.tool/call',
  'tool-result': 'type.tool/result',
  'tool/result': 'type.tool/result',
}

const KEY_SEP = String.fromCharCode(0)

/** Identity of one content-search request from every input that changes results. */
function contentRequestKey(normalized: string, contentType: ContentType, archivedFilter: ArchivedDomain, dateRange: { from: string; to: string }): string {
  return normalized + KEY_SEP + contentType + KEY_SEP + archivedFilter + KEY_SEP + dateRange.from + KEY_SEP + dateRange.to
}

/** The footer-action owner share (structural subset). */
interface SwitchFooterProps {
  wide: boolean
}

/** Last panel mode used this web session (mode memory, not persisted). */
let lastPanelMode: PanelMode = 'title'

declare module 'cordis' {
  interface Context {
    sessions?: SwitchSessionsService
    uiWorkspace?: SwitchUiWorkspaceService
  }
}

/** ------------------------------------------------------------------ styles */

const CSS = `
/* 侧栏 footer 槽位公约（2026-09-26；2026-10-01 收紧行距并强制居中）：一行多
   入口（第三方 dsh-context 等）会互相挤占 —— 宿主 .footerActions 是 nowrap
   flex 行。这里允许容器换行，并把本插件入口钉成独占一整行（flex-basis:100%）；
   其余入口（含第三方）自然落到后续行。justify-content:center 让行内所有入口
   （含不占满行的）统一居中；row-gap:0 配合入口自身 32px 高度压缩纵向占位。
   类名用 [class*=] 中段匹配：宿主是 CSS Module 哈希类名（实测形如
   hHd-Xa_footerActions —— <hash>_<name>，哈希在前），中段跨版本稳定。 */
[class*="footerActions"]{flex-wrap:wrap;justify-content:center;row-gap:0;height:auto;min-height:0}
/* —— 第三方矫正：dsh-context「上下文洞察」入口（2026-10-01）——
   .lc-ov-entry 按"独占整行"设计（width:calc(100% + 4px)、无 justify-content、
   42px 高、不对称 padding），与本槽位公约（每个入口独占一行、行内居中、32px）
   冲突，表现为文字靠左、纵向松散。这里按公约强制矫正；:not() 排除收起轨道的
   36px 圆钮形态。lc-ov-* 是 dsh-context 源码硬编码类名（非构建哈希），跨版本
   稳定（实测 0.56.1 / 0.60.0 规则一致）。 */
.lc-ov-entry:not(.lc-ov-entry-rail){width:auto!important;flex:0 0 100%!important;min-width:0!important;justify-content:center!important;height:32px!important;margin:0!important;padding:0 10px!important}
.lc-ov-entry-label{flex:0 1 auto!important}
.dsws_root{box-sizing:border-box;position:relative;display:flex;align-items:center;justify-content:center;flex:0 0 100%;width:100%;min-width:0;container-type:inline-size}
/* 收起轨道：回落自然宽度（根类的 100% 基准只属于宽栏形态），放弃收缩。 */
.dsws_rootRail{flex:none;width:auto;container-type:normal}
/* 高度 32px（内容 22px 行高 + 上下各 5px）：宿主默认 42px 的上下裕度在
   多行堆叠后过于松散；左右内边距对称（10px/10px），否则整行居中时按钮内容
   会因不对称 padding 向左偏 1px。 */
.dsws_button{box-sizing:border-box;display:inline-flex;align-items:center;flex:0 0 auto;min-width:0;gap:8px;height:32px;border:none;border-radius:12px;background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer;padding:0 10px;font-family:inherit;font-size:14px;line-height:22px;white-space:nowrap;overflow:hidden;transition:background-color 160ms ease-out,color 160ms ease-out}
.dsws_buttonRail{flex:none;width:28px;height:28px;padding:0;gap:0;justify-content:center;border-radius:50%}
.dsws_button:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dsws_button svg{flex:none}
.dsws_trigger.dsws_triggerPage{position:relative;left:auto;top:auto;transform:none;z-index:auto;width:auto;max-width:none;height:100%;max-height:none;border:none;border-radius:0;box-shadow:none;background:transparent}
.dsws_trigger{position:fixed;z-index:2147483000;left:50%;top:50%;transform:translate(-50%,-50%);width:860px;max-width:calc(100vw - 32px);max-height:min(84vh,880px);box-sizing:border-box;background:var(--dsw-specific-tip);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;box-shadow:var(--dsw-shadow-lv3,0 8px 28px rgba(0,0,0,.16));overflow:hidden;display:flex;flex-direction:column;font-family:Inter,var(--dsw-font-family)}
.dsws_toolrow{display:flex;align-items:center;gap:8px;padding:10px 10px 0}
.dsws_mode{display:inline-flex;align-items:center;gap:2px;flex:none;background:var(--dsw-alias-interactive-bg-hover);border-radius:8px;padding:2px}
.dsws_modeBtn{height:24px;border:none;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;border-radius:6px;padding:0 8px;font-size:12px;font-weight:500;line-height:20px}
.dsws_modeBtn:hover{color:var(--dsw-alias-label-primary)}
.dsws_modeBtnActive{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px rgba(0,0,0,.08)}
.dsws_search{flex:auto;min-width:0;height:30px;box-sizing:border-box;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2);border-radius:8px;outline:none;padding:0 10px;font:inherit;font-size:13px;line-height:20px}
.dsws_search:focus{border-color:var(--dsw-alias-state-business-primary)}
.dsws_search::placeholder{color:var(--dsw-alias-label-caption)}
.dsws_chips{display:flex;align-items:center;gap:6px;padding:8px 10px 0;flex:none}
.dsws_chip{height:24px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;border-radius:999px;padding:0 10px;font-size:12px;font-weight:500;line-height:22px;white-space:nowrap}
.dsws_chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dsws_chipActive{background:var(--dsw-alias-state-business-primary);border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary)}
.dsws_list{flex:1 1 auto;min-height:0;overflow-y:auto;margin:8px 0 0;padding:0 6px 8px;list-style:none}
.dsws_row{box-sizing:border-box;border-radius:8px;width:100%;padding:7px 8px;cursor:pointer;text-align:left;border:none;background:transparent;color:var(--dsw-alias-label-primary);display:flex;flex-direction:column;gap:2px;min-width:0}
.dsws_row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsws_rowLine{display:flex;align-items:stretch;gap:4px}
.dsws_rowLine>.dsws_row{flex:1 1 auto;width:auto;min-width:0}
.dsws_rowTitle{display:flex;align-items:center;gap:8px;min-width:0}
.dsws_titleText{flex:auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:500;line-height:18px}
.dsws_tag{flex:none;color:var(--dsw-alias-label-caption);font-size:11px;line-height:16px;white-space:nowrap;font-variant-numeric:tabular-nums}
.dsws_snippet{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:17px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.dsws_meta{color:var(--dsw-alias-label-caption);font-size:11px;line-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsws_rowMeta{display:flex;align-items:center;gap:6px;min-width:0}
.dsws_uuid{flex:none;max-width:100%;color:var(--dsw-alias-label-caption);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;line-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsws_status{color:var(--dsw-alias-label-tertiary);padding:10px 8px 8px;font-size:12px;line-height:18px}
.dsws_error{color:var(--dsw-alias-state-error-primary);padding:8px;font-size:12px;line-height:18px}
.dsws_empty{color:var(--dsw-alias-label-tertiary);padding:10px 8px 8px;font-size:12px;line-height:18px}
.dsws_backdrop{position:fixed;inset:0;z-index:2147482999;background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.24));backdrop-filter:blur(var(--dsw-mask-blur,4px))}
.dsws_actBtn{height:26px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer;border-radius:8px;padding:0 10px;font-size:12px;line-height:24px;white-space:nowrap}
.dsws_actBtn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsws_actBtn:disabled{cursor:not-allowed;opacity:.5}
.dsws_panelFoot{flex:none;display:flex;align-items:center;gap:14px;padding:8px 14px;border-top:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px}
.dsws_footItem{display:inline-flex;align-items:center}
.dsws_footItem>.dsws_kbd{margin-right:5px}
.dsws_footGap{flex:1;min-width:0}
.dsws_buttonLabel{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsws_kbd{flex:none;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:18px;width:auto;height:18px;padding:0 4px;border:1px solid var(--dsw-alias-border-l2);border-radius:5px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:10px;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums}
/*
 * The row shares its width with the session-steward entry (order 12), so at
 * narrow sidebar widths the shortcut chip, not the label, is what yields: the
 * chip is a hint repeated by the entry tooltip and the panel footer, while the
 * label is the entry's identity. Measured in Chrome: the pair needs 230px for
 * both labels plus the chip; below that the chip's 43px is what makes the
 * difference. The query is scoped to the wide form: container-type also
 * applies inline-size containment, which zeroes a flex:none rail root.
 */
@container (max-width: 132px){.dsws_kbd{display:none}}
@keyframes dsws-reveal-dot{0%,32%{opacity:0}33%,100%{opacity:1}}
.dsws_hl{background:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-inverse,#fff);border-radius:2px;padding:0 1px}
`

/** Inject the plugin stylesheet once per activation (removed on disposal). */
export function injectStyles(): () => void {
  if (typeof document === 'undefined') return () => {}
  if (document.querySelector('style[data-plugin-css="dsw-session-search-toggle/styles"]') !== null) return () => {}
  const tag = document.createElement('style')
  tag.dataset.plugin = 'dsh-search-index'
  tag.dataset.pluginCss = 'dsw-session-search-toggle/styles'
  tag.textContent = CSS
  document.head.appendChild(tag)
  return () => {
    if (tag.parentNode !== null) tag.parentNode.removeChild(tag)
  }
}

/** ------------------------------------------------------------------ view */

/** The floating search panel. */
export function SwitchPanel({
  t,
  onClose,
  open,
  variant = 'dialog',
  scope,
}: {
  t?: CardLocale
  onClose: () => void
  open: (sessionId: string) => void
  /** dialog = floating overlay (pre-0.1.7); page = fills the main column. */
  variant?: 'dialog' | 'page'
  scope?: SwitchScopeLike<SwitchSearchConfig>
}): ReactElement {
  const remember = useRememberQuery(scope)

  const bootedRef = useRef(false)
  const bootRef = useRef<QuerySnapshot | null>(null)
  if (!bootedRef.current) {
    bootedRef.current = true
    bootRef.current = remember ? readSnapshot() : null
    if (!remember) clearSnapshot()
  }
  const boot = bootRef.current

  const [mode, setModeState] = useState<PanelMode>(boot?.mode ?? lastPanelMode)
  const setMode = (next: PanelMode): void => {
    lastPanelMode = next
    setModeState(next)
  }
  const [query, setQuery] = useState(boot?.query ?? '')
  const [contentType, setContentType] = useState<ContentType>((boot?.contentType as ContentType) ?? 'all')
  const [archivedFilter, setArchivedFilter] = useState<ArchivedDomain>((boot?.archivedFilter as ArchivedDomain) ?? 'all')
  const [dateFrom, setDateFrom] = useState(boot?.dateFrom ?? '')
  const [dateTo, setDateTo] = useState(boot?.dateTo ?? '')
  const [locateStatus, setLocateStatus] = useState<Record<string, 'pending' | 'ok' | 'fail'>>({})
  const [pendingCold, setPendingCold] = useState<{ hit: HostContentHit; gap: number } | null>(null)
  const [deepProgress, setDeepProgress] = useState<{ key: string; pulled: number; budget: number } | null>(null)
  const cancelRef = useRef<{ cancelled: boolean }>({ cancelled: false })
  const [coldNote, setColdNote] = useState<string | null>(null)
  const [frozenView, setFrozenView] = useState<FrozenViewState | null>(null)
  const [sessions, setSessions] = useState<HostSessionItem[] | null>(null)
  const [sessionsError, setSessionsError] = useState<string | null>(null)
  const [content, setContent] = useState<{
    query: string
    status: 'idle' | 'loading' | 'ready' | 'error'
    items: HostContentHit[]
    error?: string
    code?: string
    detail?: string
    complete?: boolean
  }>({ query: '', status: 'idle', items: [] })
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)

  const scrollRef = useRef<number>(boot?.scrollTop ?? 0)
  const restoreRef = useRef<number | null>(boot !== null && boot.scrollTop > 0 ? boot.scrollTop : null)
  const latestRef = useRef({ mode, query, contentType, archivedFilter, dateFrom, dateTo })
  latestRef.current = { mode, query, contentType, archivedFilter, dateFrom, dateTo }

  useEffect(() => {
    if (!remember) return undefined
    const timer = window.setTimeout(() => {
      const cur = latestRef.current
      writeSnapshot({
        mode: cur.mode,
        query: cur.query,
        contentType: cur.contentType,
        archivedFilter: cur.archivedFilter,
        dateFrom: cur.dateFrom,
        dateTo: cur.dateTo,
        scrollTop: scrollRef.current,
      })
    }, 300)
    return () => { window.clearTimeout(timer) }
  }, [remember, mode, query, contentType, archivedFilter, dateFrom, dateTo])

  useEffect(() => {
    if (!remember) return undefined
    return () => {
      const cur = latestRef.current
      writeSnapshot({
        mode: cur.mode,
        query: cur.query,
        contentType: cur.contentType,
        archivedFilter: cur.archivedFilter,
        dateFrom: cur.dateFrom,
        dateTo: cur.dateTo,
        scrollTop: scrollRef.current,
      })
    }
  }, [remember])

  const normalized = query.trim().toLowerCase()

  useEffect(() => {
    if (sessions !== null) return
    let cancelled = false
    callHost<HostSessionItem>('list-sessions', {}).then((res) => {
      if (cancelled) return
      if (res.ok) { setSessions(res.items); setSessionsError(null) }
      else setSessionsError(res.error ?? translate(t, 'panel.sessionsError.bare'))
    })
    return () => { cancelled = true }
  }, [sessions])

  useEffect(() => {
    if (mode !== 'content' || normalized === '') {
      if (mode !== 'content') setContent({ query: normalized, status: 'idle', items: [] })
      return
    }
    let cancelled = false
    const requestType: ContentType = contentType
    const requestKey = contentRequestKey(normalized, requestType, archivedFilter, { from: dateFrom, to: dateTo })
    setContent(prev => ({ query: requestKey, status: 'loading', items: prev.query === requestKey ? prev.items : [] }))
    const timer = window.setTimeout(() => {
      callHost<HostContentHit>('content-search', {
        query: normalized,
        limit: 50,
        types: requestType === 'all' ? undefined : [requestType],
        archived: archivedFilter,
        from: dateFrom === '' ? undefined : dateFrom,
        to: dateTo === '' ? undefined : dateTo,
      }).then((res) => {
        if (cancelled) return
        setContent({
          query: requestKey,
          status: res.ok ? 'ready' : 'error',
          items: res.ok ? res.items : [],
          error: res.ok ? undefined : (res.error ?? translate(t, 'panel.searchFailed')),
          code: res.ok ? res.code : res.code,
          detail: res.ok ? undefined : res.detail,
          complete: res.ok ? res.complete : undefined,
        })
      })
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [mode, normalized, contentType, archivedFilter, dateFrom, dateTo])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey) }
  }, [onClose])

  const dateRangeMs = useMemo<{ from?: number; to?: number }>(() => {
    const parse = (value: string, nextDay: boolean): number | undefined => {
      if (value === '') return undefined
      const [year, month, day] = value.split('-').map(Number)
      if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return undefined
      const date = new Date(year, month - 1, day)
      if (nextDay) date.setDate(date.getDate() + 1)
      return date.getTime()
    }
    const from = parse(dateFrom, false)
    const to = parse(dateTo, true)
    return { ...(from === undefined ? {} : { from }), ...(to === undefined ? {} : { to }) }
  }, [dateFrom, dateTo])

  const titleRows = useMemo<HostSessionItem[]>(
    () => (sessions === null ? [] : filterTitleRows(sessions, { normalized, archivedFilter, dateRange: dateRangeMs })),
    [sessions, normalized, archivedFilter, dateRangeMs],
  )

  /** list-sessions 的当前标题（权威）；内容命中自带的 title 只作兜底。 */
  const titleById = useMemo<Map<string, string>>(
    () => new Map((sessions ?? []).map(s => [s.sessionId, s.title])),
    [sessions],
  )

  const runPlainLocate = (hit: HostContentHit, hitKey: string): void => {
    setLocateStatus(s => ({ ...s, [hitKey]: 'pending' }))
    void locateSearchHit(hit).then(ok => {
      setLocateStatus(s => ({ ...s, [hitKey]: ok ? 'ok' : 'fail' }))
    })
  }
  const runDeepLocate = (hit: HostContentHit, hitKey: string): void => {
    cancelRef.current = { cancelled: false }
    setDeepProgress({ key: hitKey, pulled: 0, budget: 1 })
    setLocateStatus(s => ({ ...s, [hitKey]: 'pending' }))
    const hudText = (pulled: number, budget: number): string => translate(t, 'hud.progress', { pulled, budget })
    const cancelBtn = (): HudButton => ({
      label: translate(t, 'cold.confirm.cancel'),
      onClick: () => {
        cancelRef.current.cancelled = true
        hideLocateHud()
        setDeepProgress(null)
        setLocateStatus(s => ({ ...s, [hitKey]: 'fail' }))
      },
    })
    let initialBudget = DEEP_MAX_PAGES
    let lastBudget = DEEP_MAX_PAGES
    let budgetSeen = false
    const MAX_RETRY = 2
    const enterBacktrack = (pageBudget?: number, attempt = 0): void => {
      showLocateHud(hudText(0, pageBudget ?? initialBudget), [cancelBtn()])
      void locateSearchHit(hit, {
        deep: true,
        pageBudget,
        onProgress: (pulled, budget) => {
          if (!budgetSeen) { budgetSeen = true; initialBudget = budget }
          lastBudget = Math.max(lastBudget, budget)
          setDeepProgress({ key: hitKey, pulled, budget })
          updateLocateHud(hudText(pulled, budget))
        },
        cancel: cancelRef.current,
      }).then(ok => {
        setLocateStatus(s => ({ ...s, [hitKey]: ok ? 'ok' : 'fail' }))
        setDeepProgress(null)
        if (ok) {
          showLocateHud(translate(t, 'hud.done'), [
            {
              label: translate(t, 'hud.jump'),
              primary: true,
              onClick: () => {
                hideLocateHud()
                void locateSearchHit(hit, { forceLand: true })
              },
            },
            cancelBtn(),
          ])
          return
        }
        const buttons: HudButton[] = []
        if (attempt < MAX_RETRY) {
          buttons.push({
            label: translate(t, 'hud.retry'),
            primary: true,
            onClick: () => { enterBacktrack(Math.min(DEEP_MAX_PAGES, lastBudget + initialBudget), attempt + 1) },
          })
        }
        buttons.push({
          label: translate(t, 'hud.close'),
          onClick: () => { hideLocateHud() },
        })
        showLocateHud(translate(t, 'hud.fail'), buttons)
      })
    }
    enterBacktrack()
  }
  const applyWarm = (hit: HostContentHit, info: { onSurface?: boolean; turn?: number; turnGap?: number }): HostContentHit => ({
    ...hit,
    ...(info.onSurface === undefined ? {} : { onSurface: info.onSurface }),
    ...(info.turn === undefined ? {} : { turn: info.turn }),
    ...(info.turnGap === undefined ? {} : { turnGap: info.turnGap }),
  })
  const handleHitClick = (hit: HostContentHit): void => {
    const hitKey = hit.sessionId + ':' + hit.seq
    setColdNote(null)
    setFrozenView(null)
    const proceed = (target: HostContentHit): void => {
      const cls = classifyHit(target)
      if (cls === 'frozen') {
        setFrozenView({ key: hitKey, hit: target, loading: true })
        void fetchHitOriginal(target.sessionId, target.seq).then((res) => {
          setFrozenView(prev => {
            if (prev === null || prev.key !== hitKey) return prev
            if (!res.ok || res.item === undefined) return { ...prev, loading: false, error: res.error ?? '' }
            return {
              ...prev,
              loading: false,
              text: res.item.text,
              ...(res.item.replacedBy === undefined ? {} : { replacedBy: res.item.replacedBy }),
            }
          })
        })
        return
      }
      if (cls === 'cold') {
        void (async () => {
          if (await probeHitInDom(target)) { open(target.sessionId); runPlainLocate(target, hitKey); return }
          setPendingCold({ hit: target, gap: typeof target.turnGap === 'number' ? target.turnGap : 0 })
        })()
        return
      }
      if (cls === 'too-cold') { setColdNote(translate(t, 'toocold.hint')); return }
      open(target.sessionId)
      runPlainLocate(target, hitKey)
    }
    if (hit.turnGap === undefined && hit.onSurface === undefined) {
      // Prewarm may still be in flight (or this click beat it): resolve the
      // hit's turn distance first so cold/frozen classification stays honest.
      void prewarmHits([{ sessionId: hit.sessionId, seq: hit.seq }]).then((warm) => {
        const info = warm.get(hitKey)
        if (info === undefined) { proceed(hit); return }
        const merged = applyWarm(hit, info)
        setContent(prev => prev.items.some(item => item.sessionId === hit.sessionId && item.seq === hit.seq)
          ? { ...prev, items: prev.items.map(item => item.sessionId === hit.sessionId && item.seq === hit.seq ? applyWarm(item, info) : item) }
          : prev)
        proceed(merged)
      })
      return
    }
    proceed(hit)
  }
  const jumpToReplacement = (view: FrozenViewState): void => {
    const replacedBy = view.replacedBy
    if (replacedBy === undefined) return
    void fetchLocateRows(view.hit.sessionId).then((rows) => {
      const target = replacementJumpTarget(view.hit, replacedBy, rows)
      if (target === undefined) { setColdNote(translate(t, 'frozen.original.noRow')); return }
      setFrozenView(null)
      const cls = classifyHit(target)
      if (cls === 'cold') {
        void (async () => {
          if (await probeHitInDom(target)) { open(target.sessionId); runPlainLocate(target, view.key); return }
          setPendingCold({ hit: target, gap: typeof target.turnGap === 'number' ? target.turnGap : 0 })
        })()
        return
      }
      if (cls === 'too-cold') { setColdNote(translate(t, 'toocold.hint')); return }
      open(target.sessionId)
      runPlainLocate(target, view.key)
    })
  }

  const children: ReactElement[] = []
  if (coldNote !== null) {
    children.push(createElement('div', { key: 'coldnote', className: 'dsws_status' }, coldNote))
  }
  if (frozenView !== null) {
    const view = frozenView
    children.push(createElement('div', {
      key: 'frozenview', className: 'dsws_status',
      style: { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '8px', padding: '8px', border: '1px solid var(--dsw-alias-border-default, #444)', borderRadius: '6px' },
    }, [
      createElement('span', { key: 'hint' }, translate(t, 'frozen.original.hint')),
      ...(view.loading
        ? [createElement('span', { key: 'loading' }, translate(t, 'frozen.original.loading'))]
        : view.text !== undefined
          ? [createElement('pre', { key: 'text', style: { whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: '0', maxHeight: '240px', overflow: 'auto' } }, view.text)]
          : [createElement('span', { key: 'err' }, translate(t, 'frozen.original.error', { error: view.error ?? '' }))]),
      ...(view.replacedBy === undefined || view.loading ? [] : [createElement('button', {
        key: 'jump', type: 'button', className: 'dsws_actBtn',
        onClick: () => { jumpToReplacement(view) },
      }, translate(t, 'frozen.original.jump'))]),
    ]))
  }
  if (pendingCold !== null) {
    const pk = pendingCold.hit.sessionId + ':' + pendingCold.hit.seq
    const pages = Math.max(1, Math.ceil(pendingCold.gap / RAIL_INDEX_TURNS))
    children.push(createElement('div', {
      key: 'coldconfirm', className: 'dsws_status',
      style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', padding: '8px', border: '1px solid var(--dsw-alias-border-default, #444)', borderRadius: '6px' },
    }, [
      createElement('span', { key: 'msg' }, translate(t, 'cold.confirm.body', { gap: pendingCold.gap, pages })),
      createElement('button', {
        key: 'ok', type: 'button', className: 'dsws_actBtn',
        onClick: () => { const hit = pendingCold.hit; setPendingCold(null); open(hit.sessionId); runDeepLocate(hit, pk) },
      }, translate(t, 'cold.confirm.ok')),
      createElement('button', {
        key: 'cancel', type: 'button', className: 'dsws_actBtn',
        onClick: () => { setPendingCold(null) },
      }, translate(t, 'cold.confirm.cancel')),
    ]))
  }
  if (sessionsError !== null) {
    children.push(createElement('div', { key: 'err', className: 'dsws_error' }, translate(t, 'panel.sessionsError', { error: sessionsError })))
  }
  const activeRequestKey = contentRequestKey(normalized, contentType, archivedFilter, { from: dateFrom, to: dateTo })
  const activeContent = content.query === activeRequestKey ? content : { query: activeRequestKey, status: 'loading' as const, items: [] }

  // Prewarm: after hits render, ask the host for turn indexes in the background
  // (bounded to the first 100 hits). Search itself never waits on surface reads.
  const warmItems = activeContent.status === 'ready' ? activeContent.items.slice(0, 100) : []
  const warmKey = warmItems.length === 0
    ? ''
    : activeContent.query + '\u0000' + warmItems.map(item => item.sessionId + ':' + item.seq).join(',')
  const warmSigRef = useRef('')
  useEffect(() => {
    if (warmKey === '' || warmSigRef.current === warmKey) return
    warmSigRef.current = warmKey
    const queryKey = content.query
    const refs = warmItems.map(item => ({ sessionId: item.sessionId, seq: item.seq }))
    let cancelled = false
    void prewarmHits(refs).then((warm) => {
      if (cancelled || warm.size === 0) return
      setContent(prev => {
        if (prev.query !== queryKey) return prev
        let changed = false
        const items = prev.items.map(item => {
          const info = warm.get(item.sessionId + ':' + item.seq)
          if (info === undefined) return item
          const next = applyWarm(item, info)
          if (next.onSurface === item.onSurface && next.turn === item.turn && next.turnGap === item.turnGap) return item
          changed = true
          return next
        })
        return changed ? { ...prev, items } : prev
      })
    })
    return () => { cancelled = true }
  }, [warmKey])
  const listReady = mode === 'title' ? sessions !== null && titleRows.length > 0 : activeContent.status === 'ready' && activeContent.items.length > 0
  useEffect(() => {
    const target = restoreRef.current
    if (target === null || target <= 0) return
    if (!listReady) return
    const list = listRef.current
    if (list === null) return
    list.scrollTop = clampScroll(target, list.scrollHeight, list.clientHeight)
    restoreRef.current = null
  }, [listReady, mode])

  const hasRestorable = query !== ''
    || contentType !== 'all'
    || archivedFilter !== 'all'
    || dateFrom !== ''
    || dateTo !== ''
    || restoreRef.current !== null

  const clearHistory = (): void => {
    setQuery('')
    setContentType('all')
    setArchivedFilter('all')
    setDateFrom('')
    setDateTo('')
    scrollRef.current = 0
    restoreRef.current = null
    clearSnapshot()
    if (listRef.current !== null) listRef.current.scrollTop = 0
  }

  if (mode === 'title') {
    if (sessions === null) {
      children.push(createElement('div', { key: 'loading', className: 'dsws_status' }, translate(t, 'panel.loadingSessions')))
    } else if (titleRows.length === 0) {
      children.push(createElement('div', { key: 'empty', className: 'dsws_empty' }, normalized === '' ? translate(t, 'panel.noSessions') : translate(t, 'panel.noMatch')))
    } else {
      children.push(createElement('ul', {
        key: 'list',
        ref: listRef,
        className: 'dsws_list',
        role: 'listbox',
        'aria-label': translate(t, 'panel.titleSearch'),
        onScroll: (e: { currentTarget: { scrollTop: number } }) => { scrollRef.current = e.currentTarget.scrollTop },
      }, titleRows.slice(0, 200).map(item => createElement('li', { key: item.sessionId, role: 'option' }, createElement('div', { className: 'dsws_rowLine' }, [
        createElement('button', {
          key: 'row',
          type: 'button',
          className: 'dsws_row',
          onClick: () => { open(item.sessionId) },
        }, [
          createElement('span', { key: 't', className: 'dsws_rowTitle' }, [
            createElement('span', { key: 'x', className: 'dsws_titleText' }, currentSessionTitle(item.sessionId, item.title, titleById, translate(t, 'panel.untitled'))),
            item.archived === true && createElement('span', { key: 'arch', className: 'dsws_tagArch' }, translate(t, 'tag.archived')),
            createElement('span', { key: 'tag', className: 'dsws_tag' }, fmtTime(item.updatedAt)),
          ]),
          createElement('span', { key: 'meta', className: 'dsws_rowMeta' }, [
            createElement('span', { key: 'uuid', className: 'dsws_uuid', title: item.sessionId }, sessionUuid(item.sessionId)),
            item.cwd !== '' && createElement('span', { key: 'c', className: 'dsws_meta' }, item.cwd),
          ]),
        ]),
      ])))))
    }
  } else {
    if (activeContent.status === 'loading') {
      children.push(createElement('div', { key: 'loading', className: 'dsws_status' }, translate(t, 'panel.loadingContent')))
    } else if (activeContent.status === 'error') {
      const text = activeContent.code === 'archive-unavailable'
        ? translate(t, 'panel.contentErr.archive-unavailable', { error: activeContent.detail ?? activeContent.error ?? '' })
        : activeContent.code === 'search-unavailable'
          ? translate(t, 'panel.contentErr.search-unavailable', { error: activeContent.detail ?? activeContent.error ?? '' })
          : translate(t, 'panel.contentError', { error: activeContent.error ?? translate(t, 'panel.unknownError') })
      children.push(createElement('div', { key: 'error', className: 'dsws_error' }, text))
    } else if (activeContent.items.length === 0) {
      children.push(createElement('div', { key: 'empty', className: 'dsws_empty' }, normalized === '' ? translate(t, 'panel.contentHint') : translate(t, 'panel.noContent')))
    } else {
      children.push(createElement('ul', {
        key: 'list',
        ref: listRef,
        className: 'dsws_list',
        role: 'listbox',
        'aria-label': translate(t, 'panel.contentSearch'),
        onScroll: (e: { currentTarget: { scrollTop: number } }) => { scrollRef.current = e.currentTarget.scrollTop },
      }, activeContent.items.slice(0, 200).map(item => createElement('li', { key: item.sessionId + ':' + item.seq + ':' + item.type, role: 'option' }, createElement('div', { className: 'dsws_rowLine' }, [
        createElement('button', {
          key: 'row',
          type: 'button',
          className: 'dsws_row',
          onClick: () => handleHitClick(item),
        }, [
          createElement('span', { key: 't', className: 'dsws_rowTitle' }, [
            createElement('span', { key: 'x', className: 'dsws_titleText' }, [
              currentSessionTitle(item.sessionId, item.title, titleById, translate(t, 'panel.untitled')),
              ...(classifyHit(item) === 'cold'
                ? [createElement('span', { key: 'cold', title: translate(t, 'cold.badge.hint') }, ' 🧊')]
                : classifyHit(item) === 'too-cold'
                  ? [createElement('span', { key: 'cold', title: translate(t, 'toocold.badge.hint') }, ' ❄️')]
                  : classifyHit(item) === 'frozen'
                    ? [createElement('span', { key: 'frozen', title: translate(t, 'frozen.badge.hint') }, ' ⛔')]
                    : []),
            ]),
            createElement('span', { key: 'tag', className: 'dsws_tag' }, typeLabel(t, item.type)),
            createElement('span', { key: 'time', className: 'dsws_tag' }, fmtTime(item.updatedAt)),
            ...(locateStatus[item.sessionId + ':' + item.seq] === undefined ? [] : [createElement('span', {
              key: 'loc', className: 'dsws_tag',
              title: locateStatus[item.sessionId + ':' + item.seq] === 'pending' ? translate(t, 'panel.locate.pending')
                : locateStatus[item.sessionId + ':' + item.seq] === 'ok' ? translate(t, 'panel.locate.ok')
                  : translate(t, 'panel.locate.miss'),
            }, locateStatus[item.sessionId + ':' + item.seq] === 'pending'
              ? (deepProgress?.key === item.sessionId + ':' + item.seq ? '⏳ ' + String(deepProgress.pulled) + '/' + String(deepProgress.budget) : '⏳')
              : locateStatus[item.sessionId + ':' + item.seq] === 'ok' ? '✓' : '✗')]),
          ]),
          createElement('span', { key: 'meta', className: 'dsws_rowMeta' }, [
            createElement('span', { key: 'uuid', className: 'dsws_uuid', title: item.sessionId }, sessionUuid(item.sessionId)),
          ]),
          createElement('span', { key: 's', className: 'dsws_snippet' }, snippetChildren(t, item)),
        ]),
      ])))))
    }
    if (activeContent.complete === false) {
      children.push(createElement('div', { key: 'incomplete', className: 'dsws_status' }, translate(t, 'panel.incomplete')))
    }
  }

  const panelEl = createElement('div', {
    key: 'panel',
    className: variant === 'page' ? 'dsws_trigger dsws_triggerPage' : 'dsws_trigger',
    role: variant === 'page' ? 'region' : 'dialog',
    'aria-label': translate(t, 'card.title'),
  }, [
      createElement('div', { key: 'tools', className: 'dsws_toolrow' }, [
        createElement('div', { key: 'mode', className: 'dsws_mode', role: 'group', 'aria-label': translate(t, 'card.defaultMode') }, [
          createElement('button', {
            key: 'title',
            type: 'button',
            className: 'dsws_modeBtn' + (mode === 'title' ? ' dsws_modeBtnActive' : ''),
            onClick: () => { setMode('title') },
          }, translate(t, 'panel.titleSearch')),
          createElement('button', {
            key: 'content',
            type: 'button',
            className: 'dsws_modeBtn' + (mode === 'content' ? ' dsws_modeBtnActive' : ''),
            onClick: () => { setMode('content') },
          }, translate(t, 'panel.contentSearch')),
        ]),
        createElement('input', {
          key: 'search',
          ref: inputRef,
          className: 'dsws_search',
          type: 'text',
          placeholder: mode === 'title' ? translate(t, 'panel.searchTitle') : translate(t, 'panel.searchContent'),
          value: query,
          onChange: (e: { target: { value: string } }) => setQuery(e.target.value),
        }),
      ]),
      createElement('div', { key: 'chips', className: 'dsws_chips', role: 'group', 'aria-label': translate(t, 'domain.all') }, [
        ...ARCHIVED_CHIPS.map(chip => createElement('button', {
          key: chip.id,
          type: 'button',
          className: 'dsws_chip' + (archivedFilter === chip.id ? ' dsws_chipActive' : ''),
          'aria-pressed': archivedFilter === chip.id,
          onClick: () => { setArchivedFilter(chip.id) },
        }, translate(t, chip.labelKey))),
        createElement('input', {
          key: 'from', type: 'date', className: 'dsws_search', style: { flex: 'none', width: '128px', height: '24px', padding: '0 6px', fontSize: '12px' },
          value: dateFrom, title: translate(t, 'date.from'),
          onChange: (e: { target: { value: string } }) => { setDateFrom(e.target.value) },
        }),
        createElement('input', {
          key: 'to', type: 'date', className: 'dsws_search', style: { flex: 'none', width: '128px', height: '24px', padding: '0 6px', fontSize: '12px' },
          value: dateTo, title: translate(t, 'date.to'),
          onChange: (e: { target: { value: string } }) => { setDateTo(e.target.value) },
        }),
        ...(mode === 'content' ? CONTENT_TYPE_CHIPS.map(chip => createElement('button', {
          key: chip.id,
          type: 'button',
          className: 'dsws_chip' + (contentType === chip.id ? ' dsws_chipActive' : ''),
          'aria-pressed': contentType === chip.id,
          onClick: () => { setContentType(chip.id) },
        }, translate(t, chip.labelKey))) : []),
        remember && hasRestorable ? createElement('button', {
          key: 'clearHistory',
          type: 'button',
          className: 'dsws_chip',
          title: translate(t, 'panel.history.clear.hint'),
          onClick: clearHistory,
        }, translate(t, 'panel.history.clear')) : null,
      ]),
      children,
      createElement('div', { key: 'foot', className: 'dsws_panelFoot' }, [
        createElement('span', { key: 'invoke', className: 'dsws_footItem' }, [
          createElement('kbd', { key: 'k', className: 'dsws_kbd' }, LABELS.invokeLabel),
          translate(t, 'panel.footer.invoke'),
        ]),
        createElement('span', { key: 'gap', className: 'dsws_footGap' }),
        createElement('span', { key: 'close', className: 'dsws_footItem' }, [
          createElement('kbd', { key: 'k', className: 'dsws_kbd' }, LABELS.escLabel),
          translate(t, 'panel.footer.close'),
        ]),
      ]),
    ])

  if (variant === 'page') return panelEl
  return createPortal(createElement('div', { key: 'switch-root' }, [
    createElement('div', { key: 'backdrop', className: 'dsws_backdrop', onClick: onClose }),
    panelEl,
  ]), document.body)
}

function snippetChildren(t: CardLocale | undefined, item: HostContentHit): ReactNode {
  const pieces = splitHighlights(item.snippet, item.highlights)
  if (pieces.length === 0) return translate(t, 'panel.noText')
  return pieces.map((piece, index) => piece.mark
    ? createElement('mark', { key: 'h' + index, className: 'dsws_hl' }, piece.text)
    : piece.text)
}

function useEntryEnabled(scope: SwitchScopeLike<SwitchSearchConfig> | undefined): boolean {
  const snapshot = useSyncExternalStore(
    (listener) => scope?.subscribe(listener) ?? (() => {}),
    () => scope?.getSnapshot(),
  )
  return snapshot?.value?.enabled !== false
}

function useRememberQuery(scope: SwitchScopeLike<SwitchSearchConfig> | undefined): boolean {
  const snapshot = useSyncExternalStore(
    (listener) => scope?.subscribe(listener) ?? (() => {}),
    () => scope?.getSnapshot(),
  )
  return snapshot?.value?.rememberQuery === true
}

/** The footer entry: one icon button that opens the search panel. */
export function SwitchFooter({
  t,
  wide,
  open,
  scope,
}: SwitchFooterProps & { t?: CardLocale; open: (sessionId: string) => void; scope?: SwitchScopeLike<SwitchSearchConfig> }): ReactElement | null {
  const [openPanel, setOpenPanel] = useState(false)
  const enabled = useEntryEnabled(scope)

  useEffect(() => {
    if (!enabled) return undefined
    const onKey = (event: KeyboardEvent): void => {
      if (!isInvokeChord(event, LABELS.isMac)) return
      event.preventDefault()
      setOpenPanel(true)
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey) }
  }, [enabled])

  if (!enabled) return null

  return createElement('div', { className: wide ? 'dsws_root' : 'dsws_root dsws_rootRail' }, [
    createElement('button', {
      key: 'btn',
      type: 'button',
      className: wide ? 'dsws_button' : 'dsws_button dsws_buttonRail',
      title: translate(t, 'panel.entry') + '（' + LABELS.invokeLabel + '）',
      'aria-label': translate(t, 'panel.entry') + '（' + translate(t, 'panel.titleSearch') + ' / ' + translate(t, 'panel.contentSearch') + '，' + LABELS.invokeLabel + '）',
      'aria-expanded': openPanel,
      onClick: () => { setOpenPanel(true) },
    }, [
      searchIcon(),
      wide && createElement('span', { key: 'label', className: 'dsws_buttonLabel' }, translate(t, 'panel.entry')),
      wide && createElement('kbd', { key: 'key', className: 'dsws_kbd' }, LABELS.invokeLabel),
    ]),
    openPanel && createElement(SwitchPanel, {
      key: 'panel',
      t,
      scope,
      onClose: () => { setOpenPanel(false) },
      open: (sessionId: string) => {
        setOpenPanel(false)
        open(sessionId)
      },
    }),
  ])
}

/** ------------------------------------------------------------------ helpers */

function fmtTime(ms: number): string {
  if (!ms || typeof ms !== 'number') return ''
  try {
    const d = new Date(ms)
    const now = new Date()
    const pad = (n: number): string => String(n).padStart(2, '0')
    const sameDay = d.getFullYear() === now.getFullYear()
      && d.getMonth() === now.getMonth()
      && d.getDate() === now.getDate()
    const time = pad(d.getHours()) + ':' + pad(d.getMinutes())
    if (sameDay) return time
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + time
  } catch {
    return ''
  }
}

function typeLabel(t: CardLocale | undefined, type: string): string {
  const key = FIELD_LABEL_KEYS[type]
  return key === undefined ? type : translate(t, key)
}

function searchIcon(): ReactElement {
  return createElement('svg', {
    width: 14,
    height: 14,
    viewBox: '0 0 16 16',
    fill: 'none',
    'aria-hidden': true,
  }, createElement('circle', {
    cx: 7,
    cy: 7,
    r: 4.5,
    stroke: 'currentColor',
    strokeWidth: 1.75,
    fill: 'none',
  }), createElement('path', {
    d: 'M10.5 10.5 L14 14',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round',
  }))
}
