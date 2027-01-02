/** switch-search client dictionaries (zh / en / ja / ko / fr / de / it / ru / es / pt). */
export declare const NS = "switch-search";
/** Simplified Chinese dictionary (the key-set source of truth). */
export declare const zh: {
    readonly "card.title": "搜索索引";
    readonly "card.defaultMode": "默认搜索模式";
    readonly "panel.titleSearch": "标题";
    readonly "panel.contentSearch": "内容";
    readonly "panel.searchTitle": "搜索会话标题…";
    readonly "panel.searchContent": "搜索会话内容…";
    readonly "panel.entry": "搜索";
    readonly "panel.history.clear": "清除";
    readonly "panel.history.clear.hint": "清除已保存的搜索现场，回到空白检索。";
    readonly "panel.loadingSessions": "正在读取会话列表…";
    readonly "panel.sessionsError": "读取会话列表失败：{error}";
    readonly "panel.sessionsError.bare": "读取会话列表失败";
    readonly "panel.noSessions": "暂无会话";
    readonly "panel.noMatch": "没有匹配的会话。";
    readonly "panel.loadingContent": "正在搜索会话内容…";
    readonly "panel.contentError": "内容搜索失败：{error}";
    readonly "panel.noContent": "没有匹配的内容。";
    readonly "panel.contentHint": "输入内容关键词开始搜索。";
    readonly "panel.noText": "(无文本)";
    readonly "panel.untitled": "(未命名)";
    readonly "panel.footer.invoke": "唤出";
    readonly "panel.footer.close": "关闭";
    readonly "panel.searchFailed": "搜索失败";
    readonly "panel.unknownError": "未知错误";
    readonly "panel.incomplete": "索引仍在建，结果可能不全。";
    readonly "panel.contentErr.archive-unavailable": "归档集合不可用，已按全部会话检索（{error}）";
    readonly "panel.contentErr.search-unavailable": "官方会话检索服务不可用（{error}）";
    readonly "panel.locate.pending": "定位巡逻中";
    readonly "panel.locate.ok": "已跳转到命中行";
    readonly "panel.locate.miss": "未能定位（行未渲染/文本被拆分/超时）";
    readonly "filter.all": "全部";
    readonly "filter.user": "用户";
    readonly "filter.reply": "回复";
    readonly "filter.tool": "工具";
    readonly "type.user/message": "用户";
    readonly "type.assistant/message": "回复";
    readonly "type.tool/call": "工具调用";
    readonly "type.tool/result": "工具结果";
    readonly "domain.all": "全部";
    readonly "domain.active": "活跃";
    readonly "domain.archived": "归档";
    readonly "tag.archived": "归档";
    readonly "date.from": "开始日期";
    readonly "date.to": "结束日期";
    readonly "cold.badge.hint": "冷数据：目标超出消息轨索引范围（>40 回合），点击需回溯加载";
    readonly "toocold.badge.hint": "过冷数据：目标超出安全回溯范围（>200 回合），不自动翻页";
    readonly "cold.confirm.body": "目标在最新回合前约 {gap} 回合，超出消息轨索引范围，需回溯翻页加载（预计约 {pages} 页）。确认后将尽力加载并跳转。";
    readonly "cold.confirm.ok": "确认加载并跳转";
    readonly "cold.confirm.cancel": "取消";
    readonly "toocold.hint": "已打开会话，但目标超出安全回溯范围（>200 回合），请手动向上翻页查找。";
    readonly "frozen.badge.hint": "冻结数据：该命中已被压缩/改写，原行不在当前会话表面";
    readonly "frozen.hint": "该命中已被压缩或改写，原行不在当前会话表面，无法定位；可打开会话查看替换后的内容。";
    readonly "hud.progress": "正在回溯加载更早历史… {pulled}/{budget}";
    readonly "hud.done": "历史已加载完成";
    readonly "hud.jump": "跳转";
    readonly "hud.fail": "回溯未命中目标";
    readonly "hud.retry": "再试一次（追加翻页预算）";
    readonly "hud.close": "关闭";
    readonly "err.requestFailed": "请求失败";
    readonly "err.timeout": "请求超时";
};
export type LocaleKey = keyof typeof zh;
export type Dict = Record<LocaleKey, string>;
export declare const en: Partial<Dict>;
export declare const ja: Partial<Dict>;
export declare const ko: Partial<Dict>;
export declare const fr: Partial<Dict>;
export declare const de: Partial<Dict>;
export declare const it: Partial<Dict>;
export declare const ru: Partial<Dict>;
export declare const es: Partial<Dict>;
export declare const pt: Partial<Dict>;
/** All shipped dictionaries by locale id. */
export declare const dictionaries: Record<string, Record<string, string>>;
/** A translate function bound to one namespace, as returned by locale.bind(ns). */
export type TranslateFn = (key: LocaleKey, params?: Record<string, unknown>) => string;
/** Bind the plugin locale namespace as the fallback seat. */
export declare function bindDefaultSeat(seat: TranslateFn | undefined): void;
/** Translate with {param} interpolation; falls back to zh, then the key itself. */
export declare function translate(locale: TranslateFn | undefined, key: LocaleKey, params?: Record<string, unknown>): string;
//# sourceMappingURL=locales.d.ts.map