/**
 * dsh-search-index client half (0.4 line): entry points + dictionaries/styles.
 *
 * Two mutually exclusive entry shapes are probed through slots.inject:
 * - host declares sidebar.workspaces.session.menu.item + main seat -> page
 *   form (sidebar.panellist row + main page, Ctrl/Cmd+K selects the page);
 * - otherwise -> legacy sidebar.footer.action dialog.
 */
import type { Context } from 'cordis'
import { createElement, type ReactElement } from 'react'
import type { SwitchSearchConfig } from '../config.ts'
import { bindDefaultSeat, dictionaries, NS, translate, type LocaleKey } from './locales.ts'
import { injectStyles, SwitchFooter, SwitchPanel, type SwitchScopeLike } from './panel.tsx'
import { openSessionThrough } from './host-api.ts'
import { configureLocator } from './locate.ts'
import { isInvokeChord, LABELS } from './platform.ts'

export { NS as SWITCH_SEARCH_LOCALE_NAMESPACE, translate }
export type { LocaleKey }

/** Slot service face (structural mirror). */
interface SwitchSlotsService {
  inject(name: string, callback: () => unknown, label?: string): () => void
  register(config: Record<string, unknown>, component: unknown): unknown
}

/** Locale service face. */
interface SwitchLocaleService {
  register(ns: string, dicts: Record<string, Record<string, string>>): () => void
  bind?(ns: string): (key: LocaleKey, params?: Record<string, unknown>) => string
}

/** configForms service face (read-only scopes for host Config fields). */
interface SwitchConfigForms {
  get?<U>(entryId: string): SwitchScopeLike<U> | undefined
}

/** Services declared to the client plugin loader. */
export const inject = ['slots', 'locale']

/** Footer entry props (structural subset handed by the host). */
export interface SwitchFooterProps {
  wide?: boolean
}

const PANEL_ID = 'dsh-search-index'
const ENTRY_ORDER = 5
const PANEL_SEAT = 'sidebar.panellist'
const MAIN_SEAT = 'main'
const GEN_017_SEAT = 'sidebar.workspaces.session.menu.item'

function FooterEntry(props: SwitchFooterProps & {
  scope?: SwitchScopeLike<SwitchSearchConfig>
  open: (sessionId: string) => void
}): ReactElement {
  return createElement(SwitchFooter, {
    wide: props.wide === true,
    open: props.open,
    scope: props.scope,
  })
}

function SearchPage(props: {
  onClose: () => void
  openSession: (sessionId: string) => void
  scope?: SwitchScopeLike<SwitchSearchConfig>
}): ReactElement {
  return createElement(SwitchPanel, {
    variant: 'page',
    onClose: props.onClose,
    scope: props.scope,
    open: (sessionId: string) => {
      props.onClose()
      props.openSession(sessionId)
    },
  })
}

function PageHost(props: {
  onClose: () => void
  openSession: (sessionId: string) => void
  scope?: SwitchScopeLike<SwitchSearchConfig>
}): ReactElement {
  return SearchPage({ onClose: props.onClose, openSession: props.openSession, scope: props.scope })
}

const FALLBACK_SCOPE: SwitchScopeLike<SwitchSearchConfig> = {
  getSnapshot: () => ({ value: undefined }),
  subscribe: () => () => {},
}

/** Client plugin body. */
export function apply(ctx: Context): void {
  ctx.effect(() => injectStyles(), 'dsh-search-index: stylesheet')

  const locale = ctx.get('locale') as SwitchLocaleService | undefined
  if (locale !== undefined && typeof locale.register === 'function') {
    ctx.effect(() => locale.register(NS, dictionaries), 'dsh-search-index: dictionaries')
    if (typeof locale.bind === 'function') bindDefaultSeat(locale.bind(NS))
  }

  const configForms = ctx.get('configForms') as SwitchConfigForms | undefined
  let bound: SwitchScopeLike<SwitchSearchConfig> = FALLBACK_SCOPE
  try {
    const scope = typeof configForms?.get === 'function' ? configForms.get<SwitchSearchConfig>(PANEL_ID) : undefined
    if (scope !== undefined && typeof scope.getSnapshot === 'function' && typeof scope.subscribe === 'function') bound = scope
  } catch { /* configForms not mounted: defaults (enabled, no query memory) */ }

  const slots = ctx.get('slots') as SwitchSlotsService | undefined
  if (slots === undefined) return

  const openHit = (sessionId: string): void => {
    openSessionThrough((name) => ctx.get(name), sessionId)
  }

  configureLocator({
    loadOlder: async (): Promise<boolean> => {
      const earlier = /^(加载更早|正在加载更早|载入更早|加载历史|Load earlier|Load older|Loading earlier|Loading older)/i
      const btn = Array.from(document.querySelectorAll('button'))
        .find((b) => earlier.test((b.textContent || '').trim()))
      if (btn !== undefined) {
        if (!btn.disabled) btn.click()
        return true
      }
      try {
        const conv = ctx.get('conversation') as { loadOlder?: () => Promise<void> } | undefined
        if (conv !== undefined && typeof conv.loadOlder === 'function') {
          await conv.loadOlder()
          return true
        }
      } catch {
        return false
      }
      return false
    },
  })

  const closePage = (): void => {
    try {
      const layout = ctx.get('layout') as { selectPanel?: (id: string | null) => void } | undefined
      layout?.selectPanel?.(null)
    } catch { /* no layout service: stay on page */ }
  }

  const openPage = (): void => {
    try {
      const layout = ctx.get('layout') as { selectPanel?: (id: string | null) => void } | undefined
      layout?.selectPanel?.(PANEL_ID)
    } catch { /* no layout service */ }
  }

  ctx.effect(() => {
    let gen017 = false
    let mainSeat = false
    let wired = false
    let footerOff: (() => void) | undefined
    let pageOff: (() => void) | undefined
    let chordOff: (() => void) | undefined

    const mountPage = (): (() => void) => {
      const row = slots.inject(PANEL_SEAT, () => slots.register({
        name: PANEL_SEAT,
        id: PANEL_ID,
        order: ENTRY_ORDER,
        label: () => translate(locale?.bind?.(NS), 'card.title'),
        locale: NS,
      }, () => createElement(SearchIcon, {})), 'dsh-search-index: sidebar tool row')
      const page = slots.inject(MAIN_SEAT, () => slots.register({
        name: MAIN_SEAT,
        key: PANEL_ID,
        locale: NS,
      }, () => createElement(PageHost, { onClose: closePage, openSession: openHit, scope: bound })), 'dsh-search-index: main page')
      return () => { page(); row() }
    }

    const mountFooter = (): (() => void) => slots.inject('sidebar.footer.action', () => slots.register(
      { name: 'sidebar.footer.action', id: PANEL_ID, order: ENTRY_ORDER, locale: NS },
      (props: SwitchFooterProps) => createElement(FooterEntry, {
        ...props,
        scope: bound,
        open: openHit,
      }),
    ), 'dsh-search-index: sidebar footer entry')

    const sync = (): void => {
      const pageReady = gen017 && mainSeat
      if (pageReady && pageOff === undefined) {
        if (footerOff !== undefined) { const off = footerOff; footerOff = undefined; off() }
        pageOff = mountPage()
        chordOff = bindInvokeChord(() => { openPage() })
        return
      }
      if (!pageReady && footerOff === undefined && pageOff === undefined) {
        footerOff = mountFooter()
      }
    }

    const onSeat = (): void => { if (wired) sync() }

    const offGen = slots.inject(GEN_017_SEAT, () => {
      gen017 = true
      onSeat()
      return () => { gen017 = false }
    }, 'dsh-search-index: probe 017 seat')

    const offMain = slots.inject(MAIN_SEAT, () => {
      mainSeat = true
      onSeat()
      return () => { mainSeat = false }
    }, 'dsh-search-index: probe main seat')

    wired = true
    sync()

    return () => {
      offGen()
      offMain()
      if (chordOff !== undefined) { const off = chordOff; chordOff = undefined; off() }
      if (footerOff !== undefined) { const off = footerOff; footerOff = undefined; off() }
      if (pageOff !== undefined) { const off = pageOff; pageOff = undefined; off() }
    }
  }, 'dsh-search-index: sidebar entry')
}

function SearchIcon({ size }: { size?: number }): ReactElement {
  const edge = size ?? 16
  return createElement('svg', {
    width: edge, height: edge, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true,
  },
  createElement('circle', { cx: 7, cy: 7, r: 4.5, stroke: 'currentColor', strokeWidth: 1.75, fill: 'none' }),
  createElement('path', { d: 'M10.5 10.5 L14 14', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' }))
}

function bindInvokeChord(open: () => void): () => void {
  if (typeof document === 'undefined') return () => {}
  const onKey = (event: KeyboardEvent): void => {
    if (!isInvokeChord(event, LABELS.isMac)) return
    event.preventDefault()
    open()
  }
  document.addEventListener('keydown', onKey)
  return () => { document.removeEventListener('keydown', onKey) }
}
