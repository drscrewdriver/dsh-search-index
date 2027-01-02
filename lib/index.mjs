import z from "@deepseek-ai/schemastery";
//#region src/tui-command.ts
const MAX_LINES = 40;
const MAX_WIDTH = 100;
function clip(text, width = MAX_WIDTH) {
	const value = String(text ?? "").replace(/[\r\n]+/g, " ").replace(/\s+$/, "");
	return value.length <= width ? value : value.slice(0, width - 1) + "…";
}
function renderLines(lines, limit = MAX_LINES) {
	const clipped = lines.map((line) => clip(line));
	if (clipped.length <= limit) return clipped.join("\n");
	const kept = clipped.slice(0, limit - 1);
	return [...kept, "… 还有 " + (clipped.length - kept.length) + " 行，加 --all 查看"].join("\n");
}
const ok = (lines) => ({
	kind: "success",
	text: renderLines(lines)
});
const fail = (reason, next) => ({
	kind: "error",
	text: renderLines([reason, ...next ? ["  " + next] : []])
});
function parse(rawInput) {
	const words = [];
	let json = false;
	let content = false;
	let all = false;
	for (const token of String(rawInput ?? "").trim().split(/\s+/).filter(Boolean)) if (token === "--json") json = true;
	else if (token === "--content") content = true;
	else if (token === "--title") {} else if (token === "--all") all = true;
	else if (!token.startsWith("--")) words.push(token);
	return {
		words,
		json,
		content,
		all
	};
}
const HELP = [
	"sfind — 会话检索（标题 / 内容双模式）",
	"  /sfind               检索通道状态（官方会话服务可用性、会话数）",
	"  /sfind <q>           标题模式：按标题包含匹配",
	"  /sfind <q> --content 内容模式：官方会话索引全文检索",
	"  flags                --json 单行 JSON；--all 取消行数截断"
];
function asHead(item) {
	if (item === null || typeof item !== "object") return void 0;
	const row = item;
	if (typeof row.sessionId !== "string") return void 0;
	return {
		sessionId: row.sessionId,
		title: typeof row.title === "string" ? row.title : "",
		cwd: typeof row.cwd === "string" ? row.cwd : "",
		updatedAt: typeof row.updatedAt === "number" ? row.updatedAt : void 0
	};
}
function hitText(item) {
	const row = item ?? {};
	const id = typeof row.sessionId === "string" ? row.sessionId : "(unknown)";
	const direct = typeof row.snippet === "string" ? row.snippet : typeof row.excerpt === "string" ? row.excerpt : "";
	const nested = Array.isArray(row.hits) ? row.hits.map((hit) => hit?.snippet ?? hit?.excerpt ?? hit?.text ?? "").filter(Boolean).join(" / ") : "";
	return {
		id,
		snippet: direct || nested
	};
}
function day(ms) {
	if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return "—";
	return new Date(ms).toISOString().slice(0, 10);
}
/** Pure command entry. */
async function runSfindCommand(rawInput, deps) {
	const { words, json, content, all } = parse(rawInput);
	const query = words.join(" ").trim();
	const limit = all ? 40 : 10;
	const wrap = (result, data) => {
		if (!json) return result;
		const body = result.kind === "error" ? {
			ok: false,
			cmd: "sfind",
			error: { message: result.text.split("\n")[0] ?? result.text }
		} : {
			ok: true,
			cmd: "sfind",
			data
		};
		return {
			kind: result.kind,
			text: JSON.stringify(body)
		};
	};
	if (query === "") {
		const status = await deps.status();
		const local = status?.local ?? {};
		return wrap(ok([
			"sfind — 通道 " + (status?.available === true ? "可用" : "不可用") + " (" + String(status?.mode ?? "none") + ")",
			"  transport  " + String(status?.transport ?? "official"),
			"  sessions   " + String(local.sessions ?? "—") + "  archived " + String(status?.archivedSessions ?? 0),
			"  indexing   " + (status?.indexing === true ? "yes" : "no"),
			"  reason     " + clip(String(status?.reason ?? "—"), 70),
			"  use        /sfind <关键词>   或   /sfind <关键词> --content"
		]), status);
	}
	if (query === "help" || query === "?") return wrap(ok(HELP), { help: true });
	if (!content) {
		const listed = await deps.titles();
		if (!listed.ok) return wrap(fail("sfind: 读取会话头失败：" + (listed.error ?? "未知原因"), "next: /sfind 查看通道状态"), listed);
		const heads = (listed.items ?? []).map(asHead).filter((head) => head !== void 0);
		const needle = query.toLowerCase();
		const matched = heads.filter((head) => (head.title ?? "").toLowerCase().includes(needle)).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
		if (matched.length === 0) return wrap(ok(["sfind — 标题无命中：\"" + query + "\"", "  next 试 /sfind " + query + " --content"]), {
			query,
			matched: 0
		});
		const lines = ["sfind — 标题命中 " + matched.length + " 个（显示前 " + Math.min(limit, matched.length) + "）"];
		for (const head of matched.slice(0, limit)) lines.push("  " + head.sessionId.slice(-8) + "  " + day(head.updatedAt) + "  " + clip(head.title || "(untitled)", 60));
		if (matched.length > limit) lines.push("  … 还有 " + (matched.length - limit) + " 个，加 --all 查看");
		return wrap(ok(lines), {
			query,
			matched: matched.length,
			items: matched.slice(0, limit)
		});
	}
	const found = await deps.content(query, limit);
	if (!found.ok) return wrap(fail("sfind: 内容检索失败：" + (found.error ?? "未知原因"), "next: /sfind 检查官方会话检索服务（code=" + (found.code ?? "n/a") + "）"), found);
	const hits = (found.items ?? []).map(hitText);
	if (hits.length === 0) return wrap(ok(["sfind — 内容无命中：\"" + query + "\""]), {
		query,
		hits: 0
	});
	const lines = ["sfind — 内容命中 " + hits.length + " 个会话（显示前 " + Math.min(limit, hits.length) + "）"];
	for (const hit of hits.slice(0, limit)) lines.push("  " + hit.id.slice(-8) + "  " + clip(hit.snippet || "(无节选)", 66));
	if (hits.length > limit) lines.push("  … 还有 " + (hits.length - limit) + " 个，加 --all 查看");
	return wrap(ok(lines), {
		query,
		hits: hits.length,
		items: hits.slice(0, limit)
	});
}
/** Register /sfind: silently skip when the host has no commands service. */
function registerSfindCommand(ctx, deps) {
	const registry = ctx.commands;
	if (!registry || typeof registry.register !== "function") return;
	registry.register({
		definitionId: "dsh-search-index",
		name: "sfind",
		description: "Session search console: title mode (substring) / content mode (official sessionSearch)",
		input: { hint: "[<query>] [--title|--content] [--all] [--json]" },
		handler: (invocation) => runSfindCommand(invocation?.rawInput ?? "", deps)
	});
}
//#endregion
//#region src/config.ts
/** Defaults when nothing is configured. */
const DEFAULT_CONFIG = {
	enabled: true,
	defaultMode: "title",
	rememberQuery: false
};
/** The settings namespace the host half registers (kept in lockstep with src/index.ts). */
const SWITCH_SEARCH_SETTINGS_NAMESPACE = "switch-search";
//#endregion
//#region src/host/official/list.ts
async function listSessions(deps) {
	const sessionQuery = deps.sessionQuery;
	if (sessionQuery === void 0 || typeof sessionQuery.listSessions !== "function") return {
		ok: false,
		items: [],
		error: "sessionQuery 服务不可用"
	};
	try {
		const records = await sessionQuery.listSessions();
		const archived = new Set(deps.archivedIds ?? []);
		const cache = deps.titleCache;
		const titles = /* @__PURE__ */ new Map();
		const stale = [];
		const updatedAtOf = /* @__PURE__ */ new Map();
		for (const record of records) {
			const id = record.header.id;
			const updatedAt = record.header.updatedAt ?? record.header.createdAt ?? 0;
			updatedAtOf.set(id, updatedAt);
			const cached = cache?.get(id);
			if (cached !== void 0 && cached.updatedAt === updatedAt) {
				if (cached.title !== "") titles.set(id, cached.title);
			} else stale.push({
				id,
				updatedAt
			});
		}
		if (typeof sessionQuery.readTitleSnapshots === "function" && stale.length > 0) try {
			const observations = await sessionQuery.readTitleSnapshots(stale.map((entry) => entry.id));
			for (const obs of observations) {
				if (obs.status !== "fulfilled") continue;
				const id = obs.value?.session?.id;
				const title = obs.value?.title?.title;
				if (typeof id !== "string" || typeof title !== "string" || title.trim() === "") continue;
				titles.set(id, title);
				const updatedAt = updatedAtOf.get(id);
				if (cache !== void 0 && updatedAt !== void 0) cache.set(id, {
					updatedAt,
					title
				});
			}
		} catch {}
		return {
			ok: true,
			items: records.map((record) => ({
				sessionId: record.header.id,
				title: titles.get(record.header.id) ?? "",
				cwd: record.header.cwd ?? "",
				updatedAt: record.header.updatedAt ?? record.header.createdAt ?? 0,
				archived: archived.has(record.header.id)
			}))
		};
	} catch (err) {
		return {
			ok: false,
			items: [],
			error: err instanceof Error ? err.message : String(err)
		};
	}
}
//#endregion
//#region src/host/official/search.ts
const TYPE_FIELDS = {
	user: ["prompt"],
	reply: ["response"],
	tool: ["tool-call", "tool-result"]
};
const DEFAULT_FIELDS = ["prompt", "response"];
function recordOf(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
}
function dayBoundaryMs(value, nextDay = false) {
	if (typeof value !== "string" || value.trim() === "") return void 0;
	const parsed = /* @__PURE__ */ new Date(value.trim() + "T00:00:00");
	if (Number.isNaN(parsed.getTime())) return void 0;
	return nextDay ? parsed.getTime() + 864e5 : parsed.getTime();
}
function pickTypes(value) {
	const kinds = (Array.isArray(value) ? value : []).filter((entry) => entry === "all" || entry === "user" || entry === "reply" || entry === "tool");
	if (kinds.length === 0) return DEFAULT_FIELDS;
	if (kinds.includes("all")) return [];
	const fields = [];
	for (const kind of kinds) {
		if (kind === "all") continue;
		for (const field of TYPE_FIELDS[kind]) if (!fields.includes(field)) fields.push(field);
	}
	return fields;
}
/**
* Translate a panel content-search payload into an official query.
* Unknown enum values degrade to defaults; missing registry degrades the
* archive chip to 'all' and reports code 'archive-unavailable'.
*/
function translateRequest(payload, archivedIds) {
	const record = recordOf(payload);
	const query = typeof record["query"] === "string" ? record["query"].trim() : "";
	if (query === "") return { error: "缺少 query" };
	const archived = record["archived"] === "active" ? "active" : record["archived"] === "archived" ? "archived" : "all";
	const requestedLimit = typeof record["limit"] === "number" && Number.isSafeInteger(record["limit"]) ? record["limit"] : 20;
	const out = {
		query,
		limit: Math.min(Math.max(1, requestedLimit), 100)
	};
	let code;
	if (archived !== "all") {
		if (archivedIds === void 0) code = "archive-unavailable";
		else if (archived === "active") out.excludeSessionIds = [...archivedIds];
		else {
			if (archivedIds.length === 0) return {
				query: out,
				empty: true,
				...code === void 0 ? {} : { code }
			};
			out.includeSessionIds = [...archivedIds];
		}
	}
	const fields = pickTypes(record["types"]);
	if (fields.length > 0) out.fields = fields;
	const fromMs = dayBoundaryMs(record["from"]);
	const toMs = record["to"] === void 0 ? void 0 : dayBoundaryMs(record["to"], true);
	if (fromMs !== void 0 || toMs !== void 0) out.createdAt = {
		...fromMs === void 0 ? {} : { from: fromMs },
		...toMs === void 0 ? {} : { toExclusive: toMs }
	};
	return {
		query: out,
		...code === void 0 ? {} : { code }
	};
}
function timeoutSignal(timeoutMs) {
	if (typeof AbortSignal === "undefined" || typeof AbortSignal.timeout !== "function") return void 0;
	try {
		return AbortSignal.timeout(timeoutMs);
	} catch {
		return;
	}
}
function errorCode(err) {
	if (typeof err === "object" && err !== null) {
		const code = err.code;
		if (typeof code === "string" && code !== "") return code;
	}
	return "search-error";
}
function mapHit(hit) {
	const match = hit.match ?? {};
	const field = typeof match.field === "string" ? match.field : "";
	const time = typeof match.time === "number" && Number.isFinite(match.time) ? match.time : 0;
	const highlights = Array.isArray(match.highlights) ? match.highlights.filter((span) => typeof span === "object" && span !== null && typeof span.start === "number" && typeof span.end === "number").map((span) => ({
		start: span.start,
		end: span.end
	})) : [];
	return {
		sessionId: hit.sessionId,
		title: typeof hit.title === "string" ? hit.title : "",
		snippet: typeof match.snippet === "string" ? match.snippet : "",
		seq: typeof match.seq === "number" && Number.isFinite(match.seq) ? match.seq : -1,
		type: field,
		field,
		time,
		updatedAt: typeof hit.createdAt === "number" && Number.isFinite(hit.createdAt) ? hit.createdAt : time,
		highlights
	};
}
async function runOfficialSearch(sessionSearch, query, timeoutMs) {
	const signal = timeoutSignal(timeoutMs);
	const items = [];
	let done = {};
	if (typeof sessionSearch.stream === "function") {
		for await (const frame of sessionSearch.stream(query, { signal })) if (frame.type === "matches") for (const hit of frame.items ?? []) items.push(mapHit(hit));
		else if (frame.type === "done") done = {
			hasMore: frame.hasMore,
			complete: frame.complete,
			progress: frame.progress
		};
		return {
			items,
			done
		};
	}
	if (typeof sessionSearch.search === "function") {
		const result = await sessionSearch.search(query, { signal });
		for (const hit of result?.items ?? []) items.push(mapHit(hit));
		return {
			items,
			done: {
				...result?.hasMore === void 0 ? {} : { hasMore: result.hasMore },
				...result?.complete === void 0 ? {} : { complete: result.complete },
				...result?.progress === void 0 ? {} : { progress: result.progress }
			}
		};
	}
	throw new Error("sessionSearch 服务不可用");
}
async function searchContent(payload, deps) {
	if (deps.sessionSearch === void 0) return {
		ok: false,
		error: "sessionSearch 服务不可用",
		code: "search-unavailable"
	};
	const translated = translateRequest(payload, deps.archivedIds);
	if (translated.error !== void 0 || translated.query === void 0) return {
		ok: false,
		error: translated.error ?? "缺少 query"
	};
	if (translated.empty === true) return {
		ok: true,
		items: [],
		hasMore: false,
		complete: true,
		...translated.code === void 0 ? {} : { code: translated.code }
	};
	try {
		const { items, done } = await runOfficialSearch(deps.sessionSearch, translated.query, deps.timeoutMs ?? 15e3);
		return {
			ok: true,
			items,
			...done.hasMore === void 0 ? {} : { hasMore: done.hasMore },
			...done.complete === void 0 ? {} : { complete: done.complete },
			...done.progress === void 0 ? {} : { progress: done.progress },
			...translated.code === void 0 ? {} : { code: translated.code }
		};
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
			code: errorCode(err)
		};
	}
}
//#endregion
//#region src/host/official/text.ts
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
function joinText(parts) {
	return parts.map((part) => typeof part === "string" ? part.trim() : "").filter(Boolean).join("\n");
}
function blockText(block) {
	if (!isRecord(block)) return [];
	switch (block["type"]) {
		case "text": return typeof block["text"] === "string" ? [block["text"]] : [];
		case "reasoning": return [];
		case "tool-call": return [block["name"], block["arguments"]].filter((v) => typeof v === "string");
		case "tool-result": {
			const content = block["content"];
			return Array.isArray(content) ? content.flatMap(blockText) : [];
		}
		default: return [];
	}
}
function contentText(content) {
	if (typeof content === "string") return content.trim();
	if (!Array.isArray(content)) return "";
	return joinText(content.flatMap(blockText));
}
function turnEndText(data) {
	const reason = data["reason"];
	if (!isRecord(reason)) return "";
	switch (reason["kind"]) {
		case "error": {
			const error = reason["error"];
			return joinText(["error", isRecord(error) && typeof error["message"] === "string" ? error["message"] : ""]);
		}
		case "aborted": return "aborted";
		case "max-tokens":
		case "interrupted": return String(reason["kind"]);
		case "completed": return "";
		default: return "";
	}
}
/** Extract user-visible/searchable semantic text from one surface event. */
function extractEventText(event) {
	const data = isRecord(event.data) ? event.data : {};
	switch (event.type) {
		case "user/message": return contentText(data["content"]);
		case "assistant/message": return contentText((isRecord(data["message"]) ? data["message"] : {})["content"]);
		case "tool/call": return joinText([data["name"], data["arguments"]].filter((v) => typeof v === "string"));
		case "tool/result": {
			const message = isRecord(data["message"]) ? data["message"] : {};
			const error = isRecord(data["error"]) ? data["error"] : {};
			return joinText([
				contentText(message["content"]),
				typeof error["name"] === "string" ? error["name"] : "",
				typeof error["code"] === "string" ? error["code"] : ""
			]);
		}
		case "todo/write": return joinText((Array.isArray(data["todos"]) ? data["todos"] : []).flatMap((todo) => {
			if (!isRecord(todo)) return [];
			return [todo["status"], todo["content"]].filter((v) => typeof v === "string");
		}));
		case "turn/end": return turnEndText(data);
		default: return "";
	}
}
//#endregion
//#region src/host/official/rows.ts
/**
* locate-rows: project the current surface (sessionQuery.readSurface) into
* locatable rows carrying seq, event type, text, and turn distance.
*/
function isRecordEvent(value) {
	return typeof value === "object" && value !== null && typeof value.seq === "number" && typeof value.type === "string";
}
/** Build locatable rows from one session's surface events. */
function buildLocateRows(events) {
	if (!Array.isArray(events) || events.length === 0) return [];
	let turnStarts = 0;
	for (const event of events) if (isRecordEvent(event) && event.type === "turn/start") turnStarts += 1;
	const latestTurn = Math.max(0, turnStarts - 1);
	let currentTurn = -1;
	const rows = [];
	for (const event of events) {
		if (!isRecordEvent(event)) continue;
		if (event.type === "turn/start") {
			currentTurn += 1;
			continue;
		}
		const text = extractEventText(event);
		if (text.length === 0) continue;
		const turn = Math.max(0, currentTurn);
		rows.push({
			seq: event.seq,
			type: event.type,
			text,
			turn,
			turnGap: Math.max(0, latestTurn - turn)
		});
	}
	return rows;
}
/** Build seq -> turn from surface events (same turn math as buildLocateRows). */
function buildTurnIndex(events) {
	const turns = /* @__PURE__ */ new Map();
	if (!Array.isArray(events) || events.length === 0) return {
		latestTurn: 0,
		turns
	};
	let turnStarts = 0;
	for (const event of events) if (typeof event === "object" && event !== null && event.type === "turn/start") turnStarts += 1;
	const latestTurn = Math.max(0, turnStarts - 1);
	let currentTurn = -1;
	for (const event of events) {
		if (typeof event !== "object" || event === null) continue;
		if (typeof event.seq !== "number" || typeof event.type !== "string") continue;
		if (event.type === "turn/start") currentTurn += 1;
		turns.set(event.seq, Math.max(0, currentTurn));
	}
	return {
		latestTurn,
		turns
	};
}
function parseHits(payload) {
	const record = typeof payload === "object" && payload !== null ? payload : {};
	if (!Array.isArray(record.hits)) return void 0;
	const out = [];
	for (const entry of record.hits) {
		if (out.length >= 200) break;
		if (typeof entry !== "object" || entry === null) continue;
		const hit = entry;
		if (typeof hit.sessionId !== "string" || hit.sessionId === "") continue;
		if (typeof hit.seq !== "number" || !Number.isFinite(hit.seq)) continue;
		out.push({
			sessionId: hit.sessionId,
			seq: hit.seq
		});
	}
	return out;
}
async function mapWithConcurrency(items, limit, work) {
	const results = new Array(items.length);
	let next = 0;
	const runners = Array.from({ length: Math.min(Math.max(1, limit), items.length) }, async () => {
		for (;;) {
			const index = next;
			next += 1;
			if (index >= items.length) return;
			results[index] = await work(items[index]);
		}
	});
	await Promise.all(runners);
	return results;
}
async function prewarmHits(payload, deps) {
	const query = deps.sessionQuery;
	if (query === void 0 || typeof query.readSurface !== "function") return {
		ok: false,
		error: "sessionQuery 服务不可用",
		code: "query-unavailable"
	};
	const hits = parseHits(payload);
	if (hits === void 0) return {
		ok: false,
		error: "缺少 hits"
	};
	if (hits.length === 0) return {
		ok: true,
		items: []
	};
	const cache = deps.cache ?? /* @__PURE__ */ new Map();
	const now = deps.now ?? (() => Date.now());
	const ttlMs = deps.ttlMs ?? 3e4;
	const maxSessions = deps.maxSessions ?? 32;
	const at = now();
	const unique = [];
	const seen = /* @__PURE__ */ new Set();
	for (const hit of hits) {
		if (seen.has(hit.sessionId)) continue;
		seen.add(hit.sessionId);
		if (unique.length >= 16) break;
		unique.push(hit.sessionId);
	}
	const indexes = /* @__PURE__ */ new Map();
	await mapWithConcurrency(unique, 2, async (sessionId) => {
		const cached = cache.get(sessionId);
		if (cached !== void 0 && at - cached.at < ttlMs) {
			indexes.set(sessionId, cached);
			return;
		}
		try {
			const { latestTurn, turns } = buildTurnIndex((await query.readSurface(sessionId))?.events);
			const entry = {
				at,
				latestTurn,
				turns
			};
			cache.set(sessionId, entry);
			while (cache.size > maxSessions) {
				const oldest = cache.keys().next().value;
				if (oldest === void 0) break;
				cache.delete(oldest);
			}
			indexes.set(sessionId, entry);
		} catch {
			indexes.set(sessionId, void 0);
		}
	});
	return {
		ok: true,
		items: hits.map((hit) => {
			if (!indexes.has(hit.sessionId)) return {
				sessionId: hit.sessionId,
				seq: hit.seq
			};
			const index = indexes.get(hit.sessionId);
			if (index === void 0) return {
				sessionId: hit.sessionId,
				seq: hit.seq
			};
			const turn = index.turns.get(hit.seq);
			if (turn === void 0) return {
				sessionId: hit.sessionId,
				seq: hit.seq,
				onSurface: false
			};
			return {
				sessionId: hit.sessionId,
				seq: hit.seq,
				onSurface: true,
				turn,
				turnGap: Math.max(0, index.latestTurn - turn)
			};
		})
	};
}
//#endregion
//#region src/host/official/original.ts
/**
* hit-original: on-demand read for a frozen hit (a seq that is no longer on
* the current surface because its event was compacted or rewritten). Returns
* the original raw event text plus the final surface replacement seq so the
* panel can show the original and offer a jump to the replacement row.
*
* Never called on the search hot path: the client asks only after a click.
*/
function parseHitRef(payload) {
	if (typeof payload !== "object" || payload === null) return void 0;
	const record = payload;
	if (typeof record.sessionId !== "string" || record.sessionId === "") return void 0;
	if (typeof record.seq !== "number" || !Number.isFinite(record.seq)) return void 0;
	return {
		sessionId: record.sessionId,
		seq: record.seq
	};
}
function finalReplacement(trace, self) {
	const chain = Array.isArray(trace?.replacementChain) ? trace.replacementChain : [];
	for (let i = chain.length - 1; i >= 0; i -= 1) {
		const seq = chain[i];
		if (typeof seq === "number" && Number.isFinite(seq) && seq !== self) return seq;
	}
	const direct = trace?.replacedBy;
	if (typeof direct === "number" && Number.isFinite(direct) && direct !== self) return direct;
}
/** Resolve one frozen hit's original text and final surface replacement. */
async function resolveHitOriginal(payload, deps) {
	const query = deps.sessionQuery;
	if (query === void 0 || typeof query.readEvent !== "function" || typeof query.traceEvent !== "function") return {
		ok: false,
		error: "sessionQuery 读面不可用",
		code: "query-unavailable"
	};
	const ref = parseHitRef(payload);
	if (ref === void 0) return {
		ok: false,
		error: "缺少 sessionId/seq",
		code: "invalid-input"
	};
	try {
		const [window, trace] = await Promise.all([query.readEvent({
			sessionId: ref.sessionId,
			seq: ref.seq
		}), query.traceEvent({
			sessionId: ref.sessionId,
			seq: ref.seq
		})]);
		const target = window?.target;
		if (target === void 0 || target === null) return {
			ok: false,
			error: "事件不存在",
			code: "event-missing"
		};
		const replacedBy = finalReplacement(trace, ref.seq);
		const onSurface = trace?.target?.surface === void 0 ? true : trace.target.surface === "current";
		return {
			ok: true,
			item: {
				sessionId: ref.sessionId,
				seq: ref.seq,
				type: typeof target.type === "string" ? target.type : String(target.type ?? ""),
				text: extractEventText(target),
				onSurface,
				...replacedBy === void 0 ? {} : { replacedBy }
			}
		};
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
			code: "read-failed"
		};
	}
}
//#endregion
//#region src/index.ts
/** Stable plugin name for the cordis row. */
const name = "dsh-search-index";
/** Services required before mounting: the web server routes and the trust list. */
const inject = ["webServer", "webStartup"];
/** Composition-entry schema: what a dsh profile may configure at assembly time. */
const Config = z.object({
	enabled: z.boolean().default(true).volatile(),
	defaultMode: z.union(["title", "content"]).default("title").volatile(),
	rememberQuery: z.boolean().default(false).volatile()
});
function readVolatileValue(value) {
	if (value !== null && typeof value === "object" && typeof value.get === "function") return value.get();
	return value;
}
/** Body size bound of one JSON request (defense against unbounded reads). */
const MAX_BODY_BYTES = 16 << 20;
/** Normalize a Host-header authority, or undefined when unparsable. */
function parseAuthority(authority) {
	try {
		return new URL("http://" + authority);
	} catch {
		return;
	}
}
function isLoopbackHostname(hostname) {
	if (hostname === "localhost" || hostname === "[::1]") return true;
	const parts = hostname.split(".");
	return parts.length === 4 && parts[0] === "127" && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}
function isTrustedAuthority(hostUrl, trustedHosts) {
	return trustedHosts.some((entry) => {
		const entryUrl = parseAuthority(entry);
		if (entryUrl === void 0) return false;
		return (entryUrl.port === "" ? entryUrl.hostname : entryUrl.host) === hostUrl.host;
	});
}
/**
* Browser-trust fence, behaviorally identical to the /api gateway's fence:
* loopback Host header or a configured trusted authority; cross-site browser
* markers refuse. DNS-rebinding / cross-site defense, not authentication.
*/
function isTrustedApiRequest(req, trustedHosts) {
	const host = req.headers.host;
	if (host === void 0) return false;
	const hostUrl = parseAuthority(host);
	if (hostUrl === void 0) return false;
	if (!isLoopbackHostname(hostUrl.hostname) && !isTrustedAuthority(hostUrl, trustedHosts)) return false;
	const fetchSite = req.headers["sec-fetch-site"];
	if (typeof fetchSite === "string" && fetchSite === "cross-site") return false;
	const origin = req.headers.origin;
	if (origin === void 0) return true;
	try {
		return new URL(origin).host === hostUrl.host;
	} catch {
		return false;
	}
}
async function readRawBody(req) {
	const chunks = [];
	let total = 0;
	for await (const chunk of req) {
		const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
		total += buffer.length;
		if (total > MAX_BODY_BYTES) throw new Error("request body too large");
		chunks.push(buffer);
	}
	return Buffer.concat(chunks).toString("utf8");
}
async function readJsonBody(req) {
	const text = await readRawBody(req);
	if (text.trim() === "") return {};
	try {
		return JSON.parse(text);
	} catch {
		throw new Error("malformed JSON body");
	}
}
function writeJson(res, status, body) {
	const text = JSON.stringify(body);
	res.writeHead(status, {
		"content-type": "application/json; charset=utf-8",
		"cache-control": "no-cache"
	});
	res.end(text);
}
/**
* Plugin body: mount the fenced /switch-search/api route on the official
* sessionQuery/sessionSearch services. Services are read lazily so a host
* that has not mounted them yet degrades per request instead of failing
* plugin activation.
*/
function apply(ctx, entry = {}) {
	const current = () => {
		const mode = readVolatileValue(entry.defaultMode) ?? DEFAULT_CONFIG.defaultMode;
		return {
			enabled: readVolatileValue(entry.enabled) ?? DEFAULT_CONFIG.enabled,
			defaultMode: mode === "content" ? "content" : "title",
			rememberQuery: readVolatileValue(entry.rememberQuery) ?? DEFAULT_CONFIG.rememberQuery
		};
	};
	const log = (msg) => {
		try {
			ctx.logger?.info?.("[switch-search] " + msg);
		} catch {}
	};
	const trustedRuntime = ctx.webStartup ?? ctx.webRuntime;
	const trimmedHosts = () => trustedRuntime.trustedHosts ?? [];
	const getQuery = () => ctx.get("sessionQuery");
	const getSearch = () => ctx.get("sessionSearch");
	const archivedIds = () => {
		const registry = ctx.get("workspaceRegistry");
		return Array.isArray(registry?.archivedSessionIds) ? registry.archivedSessionIds : void 0;
	};
	const readRows = async (sessionId) => {
		const query = getQuery();
		if (query === void 0 || typeof query.readSurface !== "function") return [];
		return buildLocateRows((await query.readSurface(sessionId))?.events);
	};
	const titleCache = /* @__PURE__ */ new Map();
	const warmCache = /* @__PURE__ */ new Map();
	const runList = () => listSessions({
		sessionQuery: getQuery(),
		archivedIds: archivedIds(),
		titleCache
	});
	const runSearch = (payload) => searchContent(payload, {
		sessionSearch: getSearch(),
		archivedIds: archivedIds()
	});
	ctx.inject?.(["commands"], (scope) => {
		registerSfindCommand(scope, {
			status: async () => {
				const listed = await runList();
				const search = getSearch();
				return {
					ok: listed.ok,
					available: search !== void 0,
					mode: search === void 0 ? "none" : "official",
					transport: "official",
					local: { sessions: listed.items.length },
					archivedSessions: archivedIds()?.length ?? 0,
					indexing: false,
					reason: listed.ok ? "ok" : listed.error ?? "sessionQuery 不可用"
				};
			},
			titles: () => runList(),
			content: async (query, limit) => {
				const res = await runSearch({
					query,
					limit,
					types: ["user", "reply"]
				});
				return res.ok ? {
					ok: true,
					items: res.items ?? [],
					...res.code === void 0 ? {} : { code: res.code }
				} : {
					ok: false,
					items: [],
					error: res.error,
					...res.code === void 0 ? {} : { code: res.code }
				};
			}
		});
	});
	ctx.effect(() => ctx.webServer.register({
		kind: "prefix",
		path: "/switch-search/api",
		handler: async (req, res) => {
			if (!isTrustedApiRequest(req, trimmedHosts())) {
				writeJson(res, 403, {
					ok: false,
					error: "forbidden"
				});
				return;
			}
			if (req.method !== "POST") {
				writeJson(res, 405, {
					ok: false,
					error: "method not allowed"
				});
				return;
			}
			const pathname = new URL(req.url ?? "/", "http://dsh.internal").pathname;
			const method = pathname.startsWith("/switch-search/api/") ? pathname.slice(19) : void 0;
			if (method === void 0 || method.includes("/")) {
				writeJson(res, 404, {
					ok: false,
					error: "unknown switch-search API method"
				});
				return;
			}
			try {
				if (current().enabled === false) {
					writeJson(res, 200, {
						ok: false,
						error: "子域已关闭（enabled=false）：" + method + " 未注册"
					});
					return;
				}
				const payload = await readJsonBody(req);
				if (method === "list-sessions") {
					writeJson(res, 200, await runList());
					return;
				}
				if (method === "content-search") {
					writeJson(res, 200, await runSearch(payload));
					return;
				}
				if (method === "prewarm-hits") {
					writeJson(res, 200, await prewarmHits(payload, {
						sessionQuery: getQuery(),
						cache: warmCache
					}));
					return;
				}
				if (method === "hit-original") {
					writeJson(res, 200, await resolveHitOriginal(payload, { sessionQuery: getQuery() }));
					return;
				}
				if (method === "locate-rows") {
					const record = typeof payload === "object" && payload !== null ? payload : {};
					const sessionId = typeof record.sessionId === "string" ? record.sessionId : "";
					if (sessionId === "") {
						writeJson(res, 200, {
							ok: false,
							error: "缺少 sessionId",
							rows: []
						});
						return;
					}
					let rows = [];
					try {
						rows = await readRows(sessionId);
					} catch (err) {
						log("locate-rows failed: " + String(err instanceof Error ? err.message : err));
					}
					writeJson(res, 200, {
						ok: true,
						rows
					});
					return;
				}
				writeJson(res, 404, {
					ok: false,
					error: "unknown switch-search API method \"" + method + "\""
				});
			} catch (err) {
				writeJson(res, 400, {
					ok: false,
					error: err instanceof Error ? err.message : String(err)
				});
			}
		}
	}), "dsh-search-index: /switch-search/api route");
}
//#endregion
export { Config, DEFAULT_CONFIG, SWITCH_SEARCH_SETTINGS_NAMESPACE, apply, buildLocateRows, buildTurnIndex, extractEventText, inject, listSessions, name, prewarmHits, resolveHitOriginal, searchContent, translateRequest };

//# sourceMappingURL=index.mjs.map