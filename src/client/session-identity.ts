/**
 * 每条检索结果的会话身份（0.10.1）：会话 UUID + 该会话的当前标题。
 *
 * 为什么抽成纯函数
 * ----------------
 * 标题模式的行来自 list-sessions 的当前标题快照；内容模式的行自带 title，
 * 它取自索引文档，可能滞后于会话的真实标题。两种行都要显示「会话 UUID +
 * 当前标题」，而渲染路径本套件跑不到，所以把取标题的优先级规则抽到这里，
 * 由 tests/session-identity.test.mjs 逐分支钉死。
 *
 * 取标题规则：list-sessions 的当前标题优先；列表尚未到达（首次渲染）或该
 * 会话不在列表里时回退命中自带的 title；两者都为空则用「未命名」文案。
 */

/** 会话 id 可能带的 session- / session_ 前缀（剥一次得到裸 UUID）。 */
const SESSION_PREFIX = /^session[-_]/u

/** 行内展示的会话 UUID：去掉 session- 前缀；空串原样返回。 */
export function sessionUuid(sessionId: string): string {
  const id = sessionId.trim()
  if (id === '') return ''
  return id.replace(SESSION_PREFIX, '')
}

/** 行内展示的当前标题：列表标题优先，命中标题兜底，空则未命名文案。 */
export function currentSessionTitle(
  sessionId: string,
  hitTitle: string | undefined,
  titles: Map<string, string> | undefined,
  untitled: string,
): string {
  const listed = titles?.get(sessionId)
  const pick = listed !== undefined && listed.trim() !== '' ? listed : (hitTitle ?? '')
  const title = pick.trim()
  return title === '' ? untitled : title
}
