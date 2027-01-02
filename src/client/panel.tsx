/**
 * 搜索子域 client 组件（原 dsh-search-index client 半身的面板部分）。
 *
 * 注册职责（侧栏入口 / 家族 tab / 插件页配置卡）在合并包的 client/index.ts；
 * 本文件只持有：样式表、悬浮搜索面板（标题/内容双模式）、侧栏 footer 按钮、
 * 唤出和弦绑定。
 *
 * The `locale` and config services are consumed structurally: when
 * the host release lacks them the footer falls back to the bundled zh
 * dictionary and the host-composition config layer.
 */
import { createElement, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactElement } from 'react'
import { createPortal } from 'react-dom'
import type { SwitchSearchConfig } from '../config.ts'
// 0.1.7：插件族共用设置节（dsh-thinking-levels 持有并声明 `dsh-family.tab`
// 子席位；本仓不依赖 ui-slots 类型包，席位键以运行时 children 表为准）。
import { locateSearchHit, classifyHit, probeHitInDom, fetchSessionRows, originalRowText, resolveReplacementSeq, replacementJumpTarget, RAIL_INDEX_TURNS, DEEP_MAX_PAGES } from './locate.ts'
import { showLocateHud, updateLocateHud, hideLocateHud, type HudButton } from './locate-hud.ts'
import { callHost, callHostAny, callSteward, clearDoctorLedger, deepSyncIndex, fetchDoctorReport, type HostContentHit, type HostIndexStatus, type HostSessionItem, type HostSortMode, type SwitchSessionsService, type SwitchUiWorkspaceService } from './host-api.ts'
import type { SwitchCardScope } from './card.tsx'
import {
  clampScroll,
  clearSnapshot,
  readSnapshot,
  writeSnapshot,
  type QuerySnapshot,
} from './query-history.ts'
import { translate, type LocaleKey } from './locales.ts'
import { filterTitleRows, type TitleArchivedDomain } from './title-filter.ts'
import { currentSessionTitle, sessionUuid } from './session-identity.ts'
import { LABELS, isInvokeChord } from './platform.ts'

/** ------------------------------------------------------------------ types */

/** The client slots service face (structural subset used here). */
interface SwitchSlotsService {
  inject(key: string, callback: () => () => void, label?: string): () => void
  register(options: {
    name: string
    id?: string
    key?: string
    order?: number
    store?: unknown
    locale?: string
    label?: string | (() => string)
    inject?: (actions: unknown) => unknown
  }, component: unknown): () => void
}

/**
 * The client sessions service face: open a session from a search result.
 * Defined in `host-api.ts` (shared with `openSessionThrough`); re-imported as
 * a type here for the cordis Context augmentation below.
 */

/** The client settings-scope service face (structural subset). */
interface SwitchSettingsScope<C> {
  bind(spec: { namespace: string }): SwitchScopeLike<C>
}
interface SwitchScopeLike<T> {
  getSnapshot(): {
    status: 'loading' | 'ready' | 'unavailable'
    value: T | undefined
    revision: number | undefined
    writable: boolean
  }
  subscribe(listener: () => void): () => void
  set(field: string, value: unknown): Promise<void>
}

/**
 * The client locale service face (structural mirror; the plugin must not
 * value- or type-import a single release of the official locale package).
 */
interface SwitchLocaleService {
  register(ns: string, dicts: Record<string, Record<string, string>>): () => void
  register(ns: string, localeId: string, dicts: Record<string, string>): () => void
  /**
   * Read-time translator bound to a namespace (host `dsh-client-locale`).
   * Needed for slot `label` thunks, which the owner re-reads per render so the
   * tab text follows locale switches without re-registration. Optional: older
   * hosts may expose `register` only, hence the guarded call site.
   */
  bind?(ns: string): (key: string, params?: Record<string, unknown>) => string
}

/** The locale dictionary face the renderer may hand the card as `t`. */
type CardLocale = (key: LocaleKey, params?: Record<string, unknown>) => string

/** Coarse content-type filter carried to the host content-search. */
type ContentType = 'all' | 'user' | 'reply' | 'tool'

/** 检索域（R1：归档正文入索引后的 chip 维度）。 */
type ArchivedDomain = TitleArchivedDomain

/** 面板模式：标题 / 内容（管理台归管家面板,见 search/manage.tsx）。 */
type PanelMode = 'title' | 'content'

/** 冻结命中（压缩/改写后不在表面）的原文视图状态。 */
interface FrozenViewState {
  key: string
  hit: HostContentHit
  loading: boolean
  text?: string
  replacedBy?: number
  error?: string
}

/** The coarse filter chips rendered above content results. */
const CONTENT_TYPE_CHIPS: readonly { id: ContentType; labelKey: LocaleKey }[] = [
  { id: 'all', labelKey: 'filter.all' },
  { id: 'user', labelKey: 'filter.user' },
  { id: 'reply', labelKey: 'filter.reply' },
  { id: 'tool', labelKey: 'filter.tool' },
]

/** 检索域 chips（标题/内容两模式共用）。 */
const ARCHIVED_CHIPS: readonly { id: ArchivedDomain; labelKey: LocaleKey }[] = [
  { id: 'all', labelKey: 'domain.all' },
  { id: 'active', labelKey: 'domain.active' },
  { id: 'archived', labelKey: 'domain.archived' },
]

/** Result-ordering chips rendered at the right of the same filter row. */
const SORT_CHIPS: readonly { id: HostSortMode; labelKey: LocaleKey }[] = [
  { id: 'relevance', labelKey: 'sort.relevance' },
  { id: 'time', labelKey: 'sort.time' },
]

/** 命中粒度：merge=会话分组取最强（既有行为），expand=同会话多命中分行显示。 */
type GroupMode = 'merge' | 'expand'

/** 命中粒度 chips（仅内容模式）。 */
const GROUP_CHIPS: readonly { id: GroupMode; labelKey: LocaleKey }[] = [
  { id: 'merge', labelKey: 'group.merge' },
  { id: 'expand', labelKey: 'group.expand' },
]

/**
 * The identity of one content-search request, derived from every input that
 * changes the result set.
 *
 * This is the single owner of that identity. The effect that issues the
 * request and the render path that decides whether the stored result belongs
 * to the current inputs must both come through here: two hand-written copies
 * of the same template literal drift apart silently, and the render path then
 * falls through to its empty `loading` state for every query — results arrive,
 * parse, and are never shown.
 *
 * @param normalized - the trimmed query text.
 * @param contentType - the active content-type filter.
 * @param sortBy - the active result ordering.
 * @param archivedFilter - the retrieval-domain chip (all/active/archived).
 * @returns an opaque key, stable for equal inputs.
 */
function contentRequestKey(normalized: string, contentType: ContentType, sortBy: HostSortMode, archivedFilter: ArchivedDomain, dateRange: { from: string; to: string }, groupMode: GroupMode): string {
  return `${normalized}\u0000${contentType}\u0000${sortBy}\u0000${archivedFilter}\u0000${dateRange.from}\u0000${dateRange.to}\u0000${groupMode}`
}

/**
 * Persisted ordering preference. Unlike `lastPanelMode` this one survives a
 * page reload — an ordering is a durable preference, not a session mood.
 */
const SORT_STORE_KEY = 'dsh-search-index.sortBy'

/** Read the persisted ordering; private mode or a bad value degrades to relevance. */
function readStoredSort(): HostSortMode {
  try {
    return window.localStorage.getItem(SORT_STORE_KEY) === 'time' ? 'time' : 'relevance'
  } catch {
    return 'relevance'
  }
}

/** Persist the ordering; a storage failure still leaves this session working. */
function writeStoredSort(next: HostSortMode): void {
  try {
    window.localStorage.setItem(SORT_STORE_KEY, next)
  } catch {
    // ignore: the choice applies for the rest of this session regardless
  }
}

/** 命中粒度持久化（与排序同款：耐久偏好，不是会话情绪）。 */
const GROUP_STORE_KEY = 'dsh-search-index.groupMode'

function readStoredGroup(): GroupMode {
  try {
    return window.localStorage.getItem(GROUP_STORE_KEY) === 'expand' ? 'expand' : 'merge'
  } catch {
    return 'merge'
  }
}

function writeStoredGroup(next: GroupMode): void {
  try {
    window.localStorage.setItem(GROUP_STORE_KEY, next)
  } catch {
    // ignore: the choice applies for the rest of this session regardless
  }
}

/**
 * Local re-sort so the page honours the chosen ordering even against an older
 * host half that ignores `sortBy` and therefore omits `updatedAt` entirely —
 * in that case the host order is left untouched rather than scrambled to NaN.
 */
function sortHits(items: readonly HostContentHit[], sortBy: HostSortMode): HostContentHit[] {
  if (sortBy !== 'time') return [...items]
  if (!items.every(item => typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt))) return [...items]
  return [...items].sort((a, b) => b.updatedAt - a.updatedAt)
}

/** The footer-action owner share (structural subset). */
interface SwitchFooterProps {
  wide: boolean
}

/** Last panel mode used this web session (mode memory, not persisted). */
let lastPanelMode: PanelMode = 'title'

declare module 'cordis' {
  interface Context {
    slots: SwitchSlotsService
    sessions?: SwitchSessionsService
    uiWorkspace?: SwitchUiWorkspaceService
    settingsScope?: SwitchSettingsScope<SwitchSearchConfig>
    locale?: SwitchLocaleService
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
.dsws_chipGap{flex:1;min-width:0}
.dsws_sortGroup{display:flex;align-items:center;gap:6px;flex:none}
.dsws_chip{height:24px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;border-radius:999px;padding:0 10px;font-size:12px;font-weight:500;line-height:22px;white-space:nowrap}
.dsws_chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dsws_chipActive{background:var(--dsw-alias-state-business-primary);border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary)}
.dsws_list{flex:1 1 auto;min-height:0;overflow-y:auto;margin:8px 0 0;padding:0 6px 8px;list-style:none}
.dsws_row{box-sizing:border-box;border-radius:8px;width:100%;padding:7px 8px;cursor:pointer;text-align:left;border:none;background:transparent;color:var(--dsw-alias-label-primary);display:flex;flex-direction:column;gap:2px;min-width:0}
.dsws_row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsws_rowLine{display:flex;align-items:stretch;gap:4px}
.dsws_rowLine>.dsws_row{flex:1 1 auto;width:auto;min-width:0}
.dsws_delBtn{flex:none;align-self:center;height:24px;box-sizing:border-box;border:1px solid var(--dsw-alias-state-error-primary);background:transparent;color:var(--dsw-alias-state-error-primary);border-radius:999px;padding:0 10px;font-size:12px;line-height:22px;cursor:pointer;white-space:nowrap}
.dsws_delBtn:hover{background:var(--dsw-alias-state-error-primary);color:#fff}
.dsws_delBtnArm{background:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary);color:#fff;font-weight:600}
.dsws_delBtn:disabled{opacity:.5;cursor:default}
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
.dsws_setRow{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--dsw-alias-border-l2)}
.dsws_setRow:last-child{border-bottom:none}
.dsws_setText{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.dsws_setTitle{color:var(--dsw-alias-label-primary);font-size:14px;line-height:22px}
.dsws_setDesc{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dsws_seg{display:inline-flex;align-items:center;gap:2px;background:var(--dsw-alias-interactive-bg-hover);border-radius:8px;padding:2px;flex:none}
.dsws_segBtn{height:24px;border:none;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;border-radius:6px;padding:0 10px;font-size:12px;font-weight:500;line-height:20px}
.dsws_segBtn:hover{color:var(--dsw-alias-label-primary)}
.dsws_segBtn:disabled{cursor:not-allowed;opacity:.5}
.dsws_segBtnActive{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px rgba(0,0,0,.08)}
.dsws_actBtn{height:26px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer;border-radius:8px;padding:0 10px;font-size:12px;line-height:24px;white-space:nowrap}
.dsws_actBtn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsws_actBtn:disabled{cursor:not-allowed;opacity:.5}
.dsws_btnRow{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dsws_progressWrap{display:flex;flex-direction:column;gap:4px;padding:8px 10px 0}
.dsws_progress{height:6px;border-radius:3px;background:var(--dsw-alias-interactive-bg-hover);overflow:hidden}
.dsws_progressFill{height:100%;border-radius:3px;background:var(--dsw-alias-state-business-primary);transition:width .4s ease}
.dsws_progressLabel{color:var(--dsw-alias-state-business-primary);font-size:12px;line-height:18px;font-weight:600;font-variant-numeric:tabular-nums}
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
.dsws_pill{flex:none;display:inline-grid;grid-template-columns:14px max-content;align-items:center;column-gap:4px;height:26px;padding:0 10px;box-sizing:border-box;border:none;border-radius:8px;font-size:12px;font-weight:500;line-height:18px;white-space:nowrap;transition:background-color 160ms ease-out,color 160ms ease-out}
.dsws_pill .dsws_pillIcon{display:grid;place-items:center;width:14px;height:14px}
.dsws_pill .dsws_pillLabel{display:grid;text-align:left}
.dsws_pill .dsws_pillLabel>span{grid-area:1/1}
.dsws_pillReady{background:var(--dsw-alias-state-success-tertiary);color:var(--dsw-alias-state-success-primary)}
.dsws_pillWarn{background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label)}
.dsws_pillError{background:var(--dsw-alias-state-error-tertiary,var(--dsw-alias-state-warn-tertiary));color:var(--dsw-alias-state-error-primary,var(--dsw-alias-state-warn-label))}
.dsws_pillNeutral{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
.dsws_pillDots span{opacity:0;animation:dsws-reveal-dot 1.5s step-end infinite}
.dsws_pillDots span:nth-child(2){animation-delay:.5s}
.dsws_pillDots span:nth-child(3){animation-delay:1s}
@keyframes dsws-reveal-dot{0%,32%{opacity:0}33%,100%{opacity:1}}
@media (prefers-reduced-motion:reduce){.dsws_pillDots span{animation:none;opacity:1}}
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
  /** `dialog` = 遮罩上的浮动面板（017-）；`page` = 填满主栏的整页（017+）。 */
  variant?: 'dialog' | 'page'
  /** 设置 scope：读「保留搜索历史」开关。缺席按关处理。 */
  scope?: SwitchCardScope
}): ReactElement {
  const remember = useRememberQuery(scope)

  // 首帧取一次快照。用 ref 而不是 `useState(readSnapshot)`，因为后者会在每次
  // 渲染都求值一遍参数；用 ref + 一次性标记，保证整个面板生命周期只读一次
  // localStorage。
  const bootedRef = useRef(false)
  const bootRef = useRef<QuerySnapshot | null>(null)
  if (!bootedRef.current) {
    bootedRef.current = true
    bootRef.current = remember ? readSnapshot() : null
    // 开关关着却还留着旧快照 → 立刻清掉。否则用户「关→开」会恢复一个关之前
    // 的旧现场，语义错乱。
    if (!remember) clearSnapshot()
  }
  const boot = bootRef.current

  // Mode memory: the panel reopens in the mode last used in this web session
  // (first open falls back to 'title'). Session-scoped on purpose — no
  // persistence, the settings card's defaultMode stays the durable preference.
  // 「保留搜索历史」开着时，快照里的 mode 优先于模块级记忆。
  const [mode, setModeState] = useState<PanelMode>(boot?.mode ?? lastPanelMode)
  const setMode = (next: PanelMode): void => {
    lastPanelMode = next
    setModeState(next)
  }
  const [query, setQuery] = useState(boot?.query ?? '')
  const [contentType, setContentType] = useState<ContentType>((boot?.contentType as ContentType) ?? 'all')
  // 检索域 chip：标题/内容两模式共用（R1——归档正文已入索引）。
  const [archivedFilter, setArchivedFilter] = useState<ArchivedDomain>((boot?.archivedFilter as ArchivedDomain) ?? 'all')
  // 日期范围（R6）:YYYY-MM-DD,空串 = 不限;结束日含当天（宿主半排他上界 +1d）。
  const [dateFrom, setDateFrom] = useState(boot?.dateFrom ?? '')
  const [dateTo, setDateTo] = useState(boot?.dateTo ?? '')
  // 定位诊断徽标（T7.4 v3）：点过命中行的定位态 ⏳/✓/✗——「停在底部」不再靠猜。
  const [locateStatus, setLocateStatus] = useState<Record<string, 'pending' | 'ok' | 'fail'>>({})
  // 冷数据（turn_gap>40）交互：pendingCold=待确认的命中；deepProgress=回溯进度；
  // cancelRef=深加载取消令牌（巡逻循环每 tick 读它）。
  const [pendingCold, setPendingCold] = useState<{ hit: HostContentHit; gap: number } | null>(null)
  const [deepProgress, setDeepProgress] = useState<{ key: string; pulled: number; budget: number } | null>(null)
  const cancelRef = useRef<{ cancelled: boolean }>({ cancelled: false })
  // 过冷（>200）仅提示不自动回溯时的文案行。
  const [coldNote, setColdNote] = useState<string | null>(null)
  const [frozenView, setFrozenView] = useState<FrozenViewState | null>(null)
  // 直接删除入口（功能①）：开关由 index-status 探针下发（管家
  // session-steward.directDelete，缺省关）；armed=待二次确认的会话 id。
  const [directDelete, setDirectDelete] = useState(false)
  const [armedDelete, setArmedDelete] = useState<string | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteNote, setDeleteNote] = useState<{ text: string; failed: boolean } | null>(null)
  // 诊断报告（issue #4 后续）：拿到的是一整段 Markdown，直接进剪贴板。
  // 放在状态里是为了失败时能把原因显示出来（复制失败也常见：无剪贴板权限）。
  const [doctorNote, setDoctorNote] = useState<{ text: string; failed: boolean } | null>(null)
  const [sortBy, setSortByState] = useState<HostSortMode>(readStoredSort)
  const setSortBy = (next: HostSortMode): void => {
    writeStoredSort(next)
    setSortByState(next)
  }
  // 命中粒度（分开显示开关）：expand=同会话多命中各自成行（DRS expand=1 臂）。
  const [groupMode, setGroupModeState] = useState<GroupMode>(readStoredGroup)
  const setGroupMode = (next: GroupMode): void => {
    writeStoredGroup(next)
    setGroupModeState(next)
  }
  const [sessions, setSessions] = useState<HostSessionItem[] | null>(null)
  const [sessionsError, setSessionsError] = useState<string | null>(null)
  const [content, setContent] = useState<{ query: string; status: 'idle' | 'loading' | 'ready' | 'error'; items: HostContentHit[]; error?: string; code?: string; detail?: string }>({
    query: '',
    status: 'idle',
    items: [],
  })
  // Independent-index availability probe + rebuild progress.
  const [searchStatus, setSearchStatus] = useState<{
    available: boolean | null
    reason?: string
    rebuilding: boolean
    done: number
    total: number
    count: number
    deepSync?: 'idle' | 'drs-syncing' | 'rebuilding' | 'done' | 'failed'
    /**
     * 深度同步失败的具体原因（issue #4）。
     *
     * 宿主半边一直把它存在 `deepSync.error` 里，但面板此前只画「同步失败」四个字 ——
     * 用户看得见失败、看不见为什么，于是只能报「装了这个插件还是失败」。
     * 这行字是排查的唯一入口，必须显示。
     */
    deepSyncError?: string
  }>({ available: null, rebuilding: false, done: 0, total: 0, count: 0 })
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)

  // ── 搜索现场暂存（「保留搜索历史」开关）────────────────────────────────
  // 滚动位置单独用 ref 持有：它来自 onScroll（高频），进 state 会让每次滚动都
  // 重渲染整个列表。写快照时再取。
  const scrollRef = useRef<number>(boot?.scrollTop ?? 0)
  // 待恢复的滚动目标。null = 没有待办（避免每渲染都重复写 scrollTop）。
  const restoreRef = useRef<number | null>(boot !== null && boot.scrollTop > 0 ? boot.scrollTop : null)
  // 卸载 cleanup 读它而不是闭包里的 state：cleanup 捕获的是创建那次渲染的值，
  // 用户最后 300ms 内的修改会被丢掉。
  const latestRef = useRef({ mode, query, contentType, archivedFilter, dateFrom, dateTo })
  latestRef.current = { mode, query, contentType, archivedFilter, dateFrom, dateTo }

  // 写盘一路：筛选条件变更（防抖 300ms）——覆盖「改完就按 F5」。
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

  // 写盘二路：卸载前补一次。主路径是「点结果 → onClose() 卸载 → 开目标会话」，
  // 那条路上防抖往往还没落地。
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

  // Probe the independent index status on open, and keep polling while a
  // rebuild ("整理") is in flight so the panel flips to ready on completion.
  useEffect(() => {
    let cancelled = false
    let timer: number | undefined
    const probe = (): void => {
      callHostAny<HostIndexStatus>('index-status', {}).then((res) => {
        if (cancelled) return
        if (!res.ok) {
          // Old host half without this route (browser refresh keeps the old
          // process): show an actionable state instead of a blank panel.
          setSearchStatus({ available: false, reason: 'unreachable', rebuilding: false, done: 0, total: 0, count: 0 })
          return
        }
        const status = res as HostIndexStatus
        const rebuilding = status.rebuild?.state === 'building' || status.rebuild?.state === 'swapping'
        setDirectDelete(status.directDelete === true)
        const deepState = status.deepSync?.state
        setSearchStatus({
          available: status.available ?? false,
          reason: status.reason,
          rebuilding,
          done: status.rebuild?.done ?? 0,
          total: status.rebuild?.total ?? 0,
          count: status.sync?.indexed ?? 0,
          deepSync: deepState,
          // 只在 failed 时取；其余状态宿主不写 error，带过去会是上一轮的残值。
          deepSyncError: deepState === 'failed' ? status.deepSync?.error : undefined,
        })
        // 深度同步（DRS 慢扫 → 本地重建）也在跑：继续轮询到它落定。
        if (rebuilding || deepState === 'drs-syncing' || deepState === 'rebuilding') timer = window.setTimeout(probe, 1500)
      })
    }
    probe()
    return () => {
      cancelled = true
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [])

  const startIndexBuild = (): void => {
    setSearchStatus(prev => ({ ...prev, rebuilding: true }))
    void callHostAny<HostIndexStatus>('index-rebuild', {})
  }

/**
 * 深度同步：先让 DRS 慢速重扫修好自己的投影库，再把本地索引整理一遍。
 * 用于「有些命中定位不到 / 新会话迟迟搜不到」的自我修复。
 */
  const startDeepSync = (): void => {
    setSearchStatus(prev => ({ ...prev, deepSync: 'drs-syncing' }))
    void deepSyncIndex()
  }

  /**
   * 生成诊断报告并复制（issue #4 后续）。
   *
   * 编排在宿主侧做（`doctor` 路由）：报告要含环境、结论、每步观测值与可执行命令，
   * 这些只有宿主拿得到（探针、台账、库路径）。客户端只负责复制 —— 两边各拼一份
   * 迟早会分叉。
   *
   * 复制成功顺手清台账：用户已经把它贴进 issue 了，留着只会让下次报告带着
   * 上一轮的旧失败，反而干扰判断。
   */
  const copyDoctorReport = async (): Promise<void> => {
    const res = await fetchDoctorReport()
    if (!res.ok || typeof res.report !== 'string') {
      setDoctorNote({ text: translate(t, 'panel.doctor.failed', { error: res.error ?? '?' }), failed: true })
      return
    }
    try {
      await navigator.clipboard.writeText(res.report)
      setDoctorNote({ text: translate(t, 'panel.doctor.copied'), failed: false })
      void clearDoctorLedger()
    } catch (err) {
      // 剪贴板被拒（非安全上下文 / 无权限）时把报告留在控制台，至少能手动捞。
      setDoctorNote({
        text: translate(t, 'panel.doctor.copyFailed', { error: String(err instanceof Error ? err.message : err) }),
        failed: true,
      })
      console.info(res.report)
    }
  }

  /**
   * 真删一个会话（功能①）：走管理端同款 session-history-purge 链路（内存
   * 全痕删除优先，宿主成功后落墓碑台账）；成功只把该会话从两侧结果面
   * 摸掉——不刷语料、不关面板（失败要能原地重试）。
   */
  const purgeSession = (sessionId: string): void => {
    setArmedDelete(null)
    setDeleteBusy(true)
    setDeleteNote(null)
    void callSteward<{ purged?: number }>('session-history-purge', { sessionIds: [sessionId] })
      .then((res) => {
        if (res.ok) {
          setSessions(prev => (prev === null ? prev : prev.filter(it => it.sessionId !== sessionId)))
          setContent(prev => ({ ...prev, items: prev.items.filter(it => it.sessionId !== sessionId) }))
          setDeleteNote({ text: translate(t, 'panel.delete.done', { n: res.purged ?? 1 }), failed: false })
        } else {
          setDeleteNote({ text: translate(t, 'panel.delete.failed', { error: res.error ?? '?' }), failed: true })
        }
      })
      .finally(() => { setDeleteBusy(false) })
  }

  /** 行内删除按钮（仅 directDelete 开启时参与渲染）：两步确认，第一击上弦。 */
  const deleteBtn = (sessionId: string): ReactElement => createElement('button', {
    key: 'del',
    type: 'button',
    className: `dsws_delBtn${armedDelete === sessionId ? ' dsws_delBtnArm' : ''}`,
    title: translate(t, 'panel.delete.hint'),
    disabled: deleteBusy,
    onClick: () => {
      if (armedDelete === sessionId) purgeSession(sessionId)
      else setArmedDelete(sessionId)
    },
  }, armedDelete === sessionId ? translate(t, 'panel.delete.confirm') : translate(t, 'panel.delete'))

  // Load the title-search corpus once on open.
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

  // Content search debounces against the host route.
  useEffect(() => {
    if (mode !== 'content' || normalized === '') {
      if (mode !== 'content') setContent({ query: normalized, status: 'idle', items: [] })
      return
    }
    let cancelled = false
    const requestType: ContentType = contentType
    const requestKey = contentRequestKey(normalized, requestType, sortBy, archivedFilter, { from: dateFrom, to: dateTo }, groupMode)
    setContent(prev => ({ query: requestKey, status: 'loading', items: prev.query === requestKey ? prev.items : [] }))
    const timer = window.setTimeout(() => {
      callHost<HostContentHit>('content-search', {
        query: normalized,
        limit: 50,
        types: requestType === 'all' ? undefined : [requestType],
        sortBy,
        archived: archivedFilter,
        expand: groupMode === 'expand' || undefined,
        from: dateFrom === '' ? undefined : dateFrom,
        to: dateTo === '' ? undefined : dateTo,
      }).then((res) => {
        if (cancelled) return
        setContent({
          query: requestKey,
          status: res.ok ? 'ready' : 'error',
          items: res.ok ? sortHits(res.items, sortBy) : [],
          error: res.ok ? undefined : (res.error ?? translate(t, 'panel.searchFailed')),
          code: res.ok ? undefined : res.code,
          detail: res.ok ? undefined : res.detail,
        })
      })
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [mode, normalized, contentType, sortBy, archivedFilter, dateFrom, dateTo, groupMode])

  // Focus the input on open; reset mode on every open.
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Escape closes the panel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey) }
  }, [onClose])

  // Title-mode rows: local substring filter over the corpus + domain chip.
  // 标题模式的日期过滤走本地（语料行自带 updatedAt;结束日含当天）。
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

  // 三段串联（归档域 → 日期 → 关键词）由 `title-filter.ts` 单点持有：
  // 曾经的写法在关键词非空时从域名结果重新起算，日期区间被绕过（issue #6）。
  const titleRows = useMemo<HostSessionItem[]>(
    () => (sessions === null ? [] : filterTitleRows(sessions, { normalized, archivedFilter, dateRange: dateRangeMs })),
    [sessions, normalized, archivedFilter, dateRangeMs],
  )

  /** list-sessions 的当前标题（权威）；内容命中自带的 title 只作兜底。 */
  const titleById = useMemo<Map<string, string>>(
    () => new Map((sessions ?? []).map(s => [s.sessionId, s.title])),
    [sessions],
  )

  // 命中行点击路由：先探 DOM（已翻过页=激活，直接跳），否则按 turn_gap 分档。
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
    // HUD 命令式浮窗：open() 会关掉面板，面板内进度不可见，故进度交给独立于面板的 HUD。
    const hudText = (pulled: number, budget: number): string =>
      translate(t, 'hud.progress', { pulled, budget })
    const cancelBtn = (): HudButton => ({
      label: translate(t, 'cold.confirm.cancel'),
      onClick: () => {
        cancelRef.current.cancelled = true
        hideLocateHud()
        setDeepProgress(null)
        setLocateStatus(s => ({ ...s, [hitKey]: 'fail' }))
      },
    })
    // 预算追踪：首轮 onProgress 的 budget=收紧前上界（每轮重试追加量）；lastBudget=末次值。
    let initialBudget = DEEP_MAX_PAGES
    let lastBudget = DEEP_MAX_PAGES
    let budgetSeen = false
    // 重试硬规：失败未命中最多追加 2 轮预算（共 3 次尝试），每轮在末次预算上
    // 再加首轮量、硬顶 DEEP_MAX_PAGES；轮次用尽即终态只剩「关闭」。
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
        // 落定不自动消失（真机反馈）：成功后视图可能被后续渲染冲走，停驻给「跳转」
        // 按钮（forceLand 二次定位立即补滚+高亮）。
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
        // 失败未命中：可再追加一轮预算重试（已翻进 DOM 的历史不丢，重试从当前位置
        // 继续往深翻）；最多 MAX_RETRY 轮，再失败即终态。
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
  // open() 会先 setOpenPanel(false) 关掉搜索面板（见 SwitchFooter 的 open 包装），
  // 所以冷/过冷/冻结一律先出确认卡/提示/原文、暂不导航；确认后才 open + 定位。
  const navigateHit = (hit: HostContentHit, hitKey: string): void => {
    const cls = classifyHit(hit)
    if (cls === 'frozen') {
      setFrozenView({ key: hitKey, hit, loading: true })
      void fetchSessionRows(hit.sessionId).then((rows) => {
        const row = rows.find(r => Number(r.seq) === Number(hit.seq))
        const text = originalRowText(row)
        const replacedBy = resolveReplacementSeq(rows, hit.seq)
        setFrozenView(prev => {
          if (prev === null || prev.key !== hitKey) return prev
          if (text === null) return { ...prev, loading: false, error: '' }
          return { ...prev, loading: false, text, ...(replacedBy === undefined ? {} : { replacedBy }) }
        })
      })
      return
    }
    if (cls === 'cold') {
      // 已加载快路径：目标行已在当前 DOM（同会话已翻页到）→ 直接秒跳，不弹确认。
      // probeHitInDom 现基于官方锚点 [data-chat-anchor-key]，面板行无此属性→无假阳性。
      void (async () => {
        if (await probeHitInDom(hit)) { open(hit.sessionId); runPlainLocate(hit, hitKey); return }
        setPendingCold({ hit, gap: typeof hit.turnGap === 'number' ? hit.turnGap : 0 })
      })()
      return
    }
    if (cls === 'too-cold') { setColdNote(translate(t, 'toocold.hint')); return }
    open(hit.sessionId)
    runPlainLocate(hit, hitKey)
  }
  const jumpToReplacement = (view: FrozenViewState): void => {
    const replacedBy = view.replacedBy
    if (replacedBy === undefined) return
    void fetchSessionRows(view.hit.sessionId).then((rows) => {
      const target = replacementJumpTarget(view.hit, replacedBy, rows)
      if (target === undefined) { setColdNote(translate(t, 'frozen.original.noRow')); return }
      setFrozenView(null)
      navigateHit(target, view.key)
    })
  }
  const handleHitClick = (hit: HostContentHit): void => {
    const hitKey = `${hit.sessionId}:${hit.seq}`
    setArmedDelete(null)
    setColdNote(null)
    setFrozenView(null)
    navigateHit(hit, hitKey)
  }

  const children: ReactElement[] = []
  if (deleteNote !== null) {
    children.push(createElement('div', { key: 'delnote', className: deleteNote.failed ? 'dsws_error' : 'dsws_status' }, deleteNote.text))
  }
  if (doctorNote !== null) {
    children.push(createElement('div', { key: 'doctornote', className: doctorNote.failed ? 'dsws_error' : 'dsws_status' }, doctorNote.text))
  }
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
    const pk = `${pendingCold.hit.sessionId}:${pendingCold.hit.seq}`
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
  const activeRequestKey = contentRequestKey(normalized, contentType, sortBy, archivedFilter, { from: dateFrom, to: dateTo }, groupMode)
  const activeContent = content.query === activeRequestKey ? content : { query: activeRequestKey, status: 'loading' as const, items: [] }

  // 恢复滚动位置。必须等列表真的渲染出来：内容模式重开会重新发一次
  // `content-search`，`loading` 期间渲染的是状态行、`listRef.current === null`，
  // 此时写 scrollTop 会静默打在 null 上并把 restoreRef 白白消耗掉。
  // 依赖里带 `activeContent.status` 就是为了等这一跳。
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

  // 有没有「可以清掉的东西」：任一筛选偏离默认值，或仍有待恢复的滚动目标。
  // 用它决定「清除」按钮出不出现——空面板上摆一个「清除」是噪音。
  const hasRestorable = query !== ''
    || contentType !== 'all'
    || archivedFilter !== 'all'
    || dateFrom !== ''
    || dateTo !== ''
    || restoreRef.current !== null

  /** 一键回到空白检索：重置六项 + 清快照 + 丢掉待恢复的滚动目标。 */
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
          onClick: () => { setArmedDelete(null); open(item.sessionId) },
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
        directDelete && deleteBtn(item.sessionId),
      ])))))
    }
  } else {
    if (searchStatus.rebuilding) {
      const pct = searchStatus.total > 0
        ? Math.min(100, Math.round((searchStatus.done / searchStatus.total) * 100))
        : undefined
      children.push(createElement('div', { key: 'rebuilding', className: 'dsws_progressWrap' }, [
        createElement('div', { key: 'bar', className: 'dsws_progress' },
          createElement('div', {
            className: 'dsws_progressFill',
            style: pct === undefined ? { width: '30%', opacity: 0.6 } : { width: `${pct}%` },
          })),
        createElement('span', { key: 'label', className: 'dsws_progressLabel' },
          translate(t, 'panel.rebuilding', { done: searchStatus.done, total: searchStatus.total || '?' })),
      ]))
    } else if (searchStatus.available === false) {
      children.push(createElement('div', { key: 'unavailable', className: 'dsws_error' }, [
        createElement('div', { key: 'msg' },
          searchStatus.reason === 'unreachable'
            ? translate(t, 'panel.indexUnreachable')
            : searchStatus.reason === 'unavailable'
              ? translate(t, 'panel.unavailable')
              : translate(t, 'panel.notBuilt')),
        createElement('button', {
          key: 'build',
          type: 'button',
          className: 'dsws_actBtn',
          style: { marginTop: '6px' },
          onClick: startIndexBuild,
        }, translate(t, 'panel.buildIndex')),
      ]))
    } else if (searchStatus.deepSync === 'failed' && searchStatus.deepSyncError !== undefined) {
      /**
       * 深度同步失败的可见原因（issue #4）。
       *
       * 放在列表区而不是只挂在按钮 title 上：`title` 悬停才出现，而用户报 issue 时
       * 能贴出来的只有屏幕上看得见的字。宿主半边抓到的 `deepSync.error` 原样展示，
       * 因为它通常就是 `HTTP 404` / `fetch failed` 这类可直接对照原因的短语。
       */
      children.push(createElement('div', { key: 'deepsync-failed', className: 'dsws_error' }, [
        createElement('div', { key: 'msg' }, translate(t, 'panel.deepSync.failedReason', { error: searchStatus.deepSyncError })),
        createElement('button', {
          key: 'retry',
          type: 'button',
          className: 'dsws_actBtn',
          style: { marginTop: '6px' },
          onClick: startDeepSync,
        }, translate(t, 'panel.deepSync.retry')),
      ]))
    } else if (activeContent.status === 'loading') {
      children.push(createElement('div', { key: 'loading', className: 'dsws_status' }, translate(t, 'panel.loadingContent')))
    } else if (activeContent.status === 'error') {
      // 有档位码时用本地化文案；`{error}` 槽的宿主侧数据源是原始 detail（issue
      // #5：宿主不再拼散文）。旧宿主无 code 则回退宿主原文。
      const text = activeContent.code === undefined
        ? translate(t, 'panel.contentError', { error: activeContent.error ?? translate(t, 'panel.unknownError') })
        : translate(t, `panel.contentErr.${activeContent.code}` as LocaleKey, { error: activeContent.detail ?? '' })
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
      }, activeContent.items.slice(0, 200).map(item => createElement('li', { key: `${item.sessionId}:${item.seq}`, role: 'option' }, createElement('div', { className: 'dsws_rowLine' }, [
        createElement('button', {
          key: 'row',
          type: 'button',
          className: 'dsws_row',
          // B 路线定位臂（T7.4）：先开会话，再异步把命中行滚进视口高亮；
          // 定位失败静默——行为与接臂前逐行一致（仅打开）。展开态下同会话
          // 多行各自成行，行键/定位态键都降到 (sessionId,seq) 粒度。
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
            // The session clock — the very field the 「时间」 ordering sorts by and
            // the one the title rows already show. Ordering rows by a time the
            // rows never display is illegible: you cannot tell what the sort did.
            // 展开态例外：同会话各行 updatedAt 相同，改显命中行自己的 time。
            createElement('span', { key: 'time', className: 'dsws_tag' }, fmtTime(groupMode === 'expand' ? item.time : item.updatedAt)),
            ...(locateStatus[`${item.sessionId}:${item.seq}`] === undefined ? [] : [createElement('span', {
              key: 'loc', className: 'dsws_tag',
              title: locateStatus[`${item.sessionId}:${item.seq}`] === 'pending' ? translate(t, 'panel.locate.pending')
                : locateStatus[`${item.sessionId}:${item.seq}`] === 'ok' ? translate(t, 'panel.locate.ok')
                  : translate(t, 'panel.locate.miss'),
            }, locateStatus[`${item.sessionId}:${item.seq}`] === 'pending'
              ? (deepProgress?.key === `${item.sessionId}:${item.seq}` ? `⏳ ${String(deepProgress.pulled)}/${String(deepProgress.budget)}` : '⏳')
              : locateStatus[`${item.sessionId}:${item.seq}`] === 'ok' ? '✓' : '✗')]),
          ]),
          createElement('span', { key: 'meta', className: 'dsws_rowMeta' }, [
            createElement('span', { key: 'uuid', className: 'dsws_uuid', title: item.sessionId }, sessionUuid(item.sessionId)),
          ]),
          createElement('span', { key: 's', className: 'dsws_snippet' }, item.snippet || translate(t, 'panel.noText')),
        ]),
        directDelete && deleteBtn(item.sessionId),
      ])))))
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
            className: `dsws_modeBtn${mode === 'title' ? ' dsws_modeBtnActive' : ''}`,
            onClick: () => { setMode('title') },
          }, translate(t, 'panel.titleSearch')),
          createElement('button', {
            key: 'content',
            type: 'button',
            className: `dsws_modeBtn${mode === 'content' ? ' dsws_modeBtnActive' : ''}`,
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
        // 检索域 chips（全部/活跃/归档）在前——标题与内容两模式共用。
        ...ARCHIVED_CHIPS.map(chip => createElement('button', {
          key: chip.id,
          type: 'button',
          className: `dsws_chip${archivedFilter === chip.id ? ' dsws_chipActive' : ''}`,
          'aria-pressed': archivedFilter === chip.id,
          onClick: () => { setArchivedFilter(chip.id) },
        }, translate(t, chip.labelKey))),
        // 日期范围（R6）:两个 date 输入,标题/内容共用;空 = 不限。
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
        // 类型筛选与排序只属于内容模式。
        ...(mode === 'content' ? CONTENT_TYPE_CHIPS.map(chip => createElement('button', {
          key: chip.id,
          type: 'button',
          className: `dsws_chip${contentType === chip.id ? ' dsws_chipActive' : ''}`,
          'aria-pressed': contentType === chip.id,
          onClick: () => { setContentType(chip.id) },
        }, translate(t, chip.labelKey))) : []),
        // 命中粒度开关（仅内容模式）：分开显示=同会话多命中各自成行
        // （DRS expand=1 臂）；合并=每会话只显最强命中（既有行为）。
        ...(mode === 'content' ? GROUP_CHIPS.map(chip => createElement('button', {
          key: `g-${chip.id}`,
          type: 'button',
          className: `dsws_chip${groupMode === chip.id ? ' dsws_chipActive' : ''}`,
          'aria-pressed': groupMode === chip.id,
          title: translate(t, chip.id === 'expand' ? 'group.expand.hint' : 'group.merge.hint'),
          onClick: () => { setGroupMode(chip.id) },
        }, translate(t, chip.labelKey))) : []),
        // Ordering sits on the same row, pushed right: it filters the same
        // result set the type chips do, so it is not a separate toolbar.
        createElement('span', { key: 'gap', className: 'dsws_chipGap' }),
        ...(mode === 'content' ? [createElement('span', { key: 'sort', className: 'dsws_sortGroup', role: 'group', 'aria-label': translate(t, 'sort.label') },
          SORT_CHIPS.map(chip => createElement('button', {
            key: chip.id,
            type: 'button',
            className: `dsws_chip${sortBy === chip.id ? ' dsws_chipActive' : ''}`,
            'aria-pressed': sortBy === chip.id,
            title: chip.id === 'time' ? translate(t, 'sort.time.hint') : translate(t, 'sort.relevance.hint'),
            onClick: () => { setSortBy(chip.id) },
          }, translate(t, chip.labelKey))))] : []),
        // 「保留搜索历史」开着且确实恢复了现场时，给一条显式出口：
        // 没有它，用户想换一个全新检索只能挨个清筛选，而且不确定旧状态还会不会回来。
        remember && hasRestorable ? createElement('button', {
          key: 'clearHistory',
          type: 'button',
          className: 'dsws_chip',
          title: translate(t, 'panel.history.clear.hint'),
          onClick: clearHistory,
        }, translate(t, 'panel.history.clear')) : null,
      ]),
      children,
      // The key bar. It advertises only chords that are actually bound: the
      // invoke chord (see `SwitchFooter`) and Escape (see the effect above).
      // A key cap for a key nothing listens to is a lie the user has to
      // discover by pressing it.
      createElement('div', { key: 'foot', className: 'dsws_panelFoot' }, [
        createElement('span', { key: 'index', className: 'dsws_footItem' }, [
          createElement('span', { key: 'label' }, searchStatus.rebuilding
            ? translate(t, 'panel.index.rebuilding', { done: searchStatus.done, total: searchStatus.total || '?' })
            : searchStatus.available === false
              ? translate(t, 'panel.index.none')
              : translate(t, 'panel.index.count', { n: searchStatus.count })),
          createElement('button', {
            key: 'rebuild',
            type: 'button',
            className: 'dsws_actBtn',
            style: { height: '20px', padding: '0 8px', fontSize: '11px', lineHeight: '18px' },
            disabled: searchStatus.rebuilding,
            title: translate(t, 'card.index.rebuild.hint'),
            onClick: startIndexBuild,
          }, searchStatus.rebuilding ? translate(t, 'card.index.rebuilding.btn') : translate(t, 'card.index.rebuild')),
          createElement('button', {
            key: 'deepSync',
            type: 'button',
            className: 'dsws_actBtn',
            style: { height: '20px', padding: '0 8px', fontSize: '11px', lineHeight: '18px' },
            disabled: searchStatus.deepSync === 'drs-syncing' || searchStatus.deepSync === 'rebuilding',
            /**
             * 失败时 title 换成具体原因（issue #4）：宿主半边抓到的错误一直存在
             * `deepSync.error` 里，但面板此前只画「同步失败」，用户拿不到任何可排查
             * 的线索。成功/进行中的 title 仍是操作提示。
             */
            title: searchStatus.deepSync === 'failed' && searchStatus.deepSyncError !== undefined
              ? searchStatus.deepSyncError
              : translate(t, 'panel.deepSync.hint'),
            onClick: startDeepSync,
          }, searchStatus.deepSync === 'drs-syncing'
            ? translate(t, 'panel.deepSync.drs')
            : searchStatus.deepSync === 'rebuilding'
              ? translate(t, 'panel.deepSync.rebuild')
              : searchStatus.deepSync === 'done'
                ? translate(t, 'panel.deepSync.done')
                : searchStatus.deepSync === 'failed'
                  ? translate(t, 'panel.deepSync.failed')
                  : translate(t, 'panel.deepSync')),
          createElement('button', {
            key: 'doctor',
            type: 'button',
            className: 'dsws_actBtn',
            style: { height: '20px', padding: '0 8px', fontSize: '11px', lineHeight: '18px' },
            /**
             * 诊断报告（issue #4 后续）：把异常台账 + 探针现状编排成一份可粘贴的
             * Markdown，每步带可执行命令。报 issue 的人拿不到宿主日志，这份报告
             * 就是替代品 —— 复制成功会顺手清台账，避免下次报告带着旧失败。
             */
            title: translate(t, 'panel.doctor.hint'),
            onClick: () => { void copyDoctorReport() },
          }, translate(t, 'panel.doctor')),
        ]),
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

  // 整页形态直接占用主栏（宿主已给页容器，不再叠遮罩 / 传送门）。
  if (variant === 'page') return panelEl
  return createPortal(createElement('div', { key: 'switch-root' }, [
    createElement('div', { key: 'backdrop', className: 'dsws_backdrop', onClick: onClose }),
    panelEl,
  ]), document.body)
}

/**
 * Whether the user has the sidebar entry switched on.
 *
 * The `enabled` field has existed since the card shipped, but nothing read it:
 * the switch promised "show the search entry at the bottom of the sidebar" and
 * controlled nothing at all. Reading it here is the whole fix.
 *
 * An absent or unreadable scope keeps the entry visible — a settings service we
 * cannot read is not a user asking for the feature off, and hiding the entry
 * would also hide the only way back to the panel.
 *
 * @param scope - the bound `switch-search` namespace scope, when available.
 * @returns `false` only when a readable scope says the entry is switched off.
 */
function useEntryEnabled(scope: SwitchCardScope | undefined): boolean {
  const snapshot = useSyncExternalStore(
    (listener) => scope?.subscribe(listener) ?? (() => {}),
    () => scope?.getSnapshot(),
  )
  return snapshot?.value?.enabled !== false
}

/**
 * Whether the panel should remember the last search scene.
 *
 * 与 {@link useEntryEnabled} 结构同款，但**默认方向相反**：读不到设置时按
 * **关**处理。理由：`enabled` 缺省是开（入口消失会让用户找不到回来的路），
 * 而「记忆用户输入」是一件需要被同意的事——读不到同意就不做。
 *
 * 特别注意这里必须写 `=== true` 而不是 `!== false`：后者会把 undefined
 * 判成「开」，一次符号写反就是一次未经同意的行为变更。
 *
 * @param scope - the bound `switch-search` namespace scope, when available.
 * @returns `true` only when a readable scope says `rememberQuery` is on.
 */
function useRememberQuery(scope: SwitchCardScope | undefined): boolean {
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
}: SwitchFooterProps & { t?: CardLocale; open: (sessionId: string) => void; scope?: SwitchCardScope }): ReactElement | null {
  const [openPanel, setOpenPanel] = useState(false)
  const enabled = useEntryEnabled(scope)

  // The invoke chord. Bound here, next to the entry, so the shortcut exists
  // exactly while the entry does: a sidebar button that the `enabled` switch
  // hid, but a chord that still opened a panel out of nowhere, would be two
  // answers to "is this plugin on". The match itself lives in `platform.ts`
  // so the chord and the `⌘K`/`Ctrl K` chip cannot disagree.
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

  // Hook order is fixed above; the early return sits after every hook.
  if (!enabled) return null

  return createElement('div', { className: wide ? 'dsws_root' : 'dsws_root dsws_rootRail' }, [
    createElement('button', {
      key: 'btn',
      type: 'button',
      className: wide ? 'dsws_button' : 'dsws_button dsws_buttonRail',
      title: `${translate(t, 'panel.entry')}（${LABELS.invokeLabel}）`,
      'aria-label': `${translate(t, 'panel.entry')}（${translate(t, 'panel.titleSearch')} / ${translate(t, 'panel.contentSearch')}，${LABELS.invokeLabel}）`,
      'aria-expanded': openPanel,
      onClick: () => { setOpenPanel(true) },
    }, [
      searchIcon(),
      // The label and the key chip carry the same `wide` condition: a chip
      // beside an icon-only entry would be the only thing in the collapsed
      // rail, and `.dsws_button` clips rather than wraps.
      wide && createElement('span', { key: 'label', className: 'dsws_buttonLabel' }, translate(t, 'panel.entry')),
      wide && createElement('kbd', { key: 'key', className: 'dsws_kbd' }, LABELS.invokeLabel),
    ]),
    openPanel && createElement(SwitchPanel, {
      key: 'panel',
      t,
      // 弹窗形态同样接开关：scope 由 footer 入口透传进来（见 index.ts 的 mountFooter）。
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

/** Format an epoch-ms timestamp: today → HH:mm, else YYYY-MM-DD HH:mm. */
function fmtTime(ms: number): string {
  if (!ms || typeof ms !== 'number') return ''
  try {
    const d = new Date(ms)
    const now = new Date()
    const pad = (n: number): string => String(n).padStart(2, '0')
    const sameDay = d.getFullYear() === now.getFullYear()
      && d.getMonth() === now.getMonth()
      && d.getDate() === now.getDate()
    const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`
    if (sameDay) return time
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${time}`
  } catch {
    return ''
  }
}

/** Short label for a content-hit event type. */
function typeLabel(t: CardLocale | undefined, type: string): string {
  if (type === 'user/message' || type === 'assistant/message'
    || type === 'tool/call' || type === 'tool/result') {
    return translate(t, `type.${type}` as LocaleKey)
  }
  return type
}

/** Inline search icon (stroke aligned with the product's 1.75 hairline). */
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
