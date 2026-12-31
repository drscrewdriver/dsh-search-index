# dsh-search-index (Session Search)

A DSH plugin (**0.4 line**): **title + content full-text search over sessions**, an experience layer on top of the official sessionSearch / sessionQuery services. The plugin stores no session body, keeps no second full-text index, and does not depend on dsh-reference-session-collector. DSH 0.3 and below keep using the main branch (its own FTS5 index + reference collector transport).

- **Title mode** — official session list and titles (sessionQuery.listSessions / readTitleSnapshots);
- **Content mode** — official sessionSearch.stream grouped per session, with snippets and mark highlights; type chips map to official fields, the archive domain maps to the official archive set, date range maps to official createdAt; relevance ordering comes from the official index (time ordering and hit expansion are removed);
- **Hit locating** — opening a hit reads the current surface via sessionQuery.readSurface (locate-rows op); cold-hit tiers and backtracking paging are kept (turnGap > 40 🧊 / > 200 ❄️);
- **Removed** — the independent SQLite index, rebuild / deep-sync / snapshot import-export / doctor / settings card. Official complete / hasMore flags are passed through, with an incomplete-index hint when the host is still indexing.

> All search and body reads go through public host services; when a service is absent the route degrades to an empty result or an error code and never blocks the conversation.

## Entry forms

When the 0.4 host exposes both sidebar.workspaces.session.menu.item and main, the plugin uses the page form (sidebar row + main page + Ctrl/Cmd+K); otherwise it falls back to the sidebar footer dialog.

## Routes

All methods are POST /switch-search/api/<method>, fenced by loopback / trustedHosts and same-origin checks.

| Method | Purpose |
|---|---|
| list-sessions | session list: sessionQuery.listSessions + readTitleSnapshots; archived flag from workspaceRegistry.archivedSessionIds |
| content-search | sessionSearch.stream (fallback search); accepts query/limit/types/archived/from/to; returns items/hasMore/complete/progress; hits enriched with turn/turnGap via readSurface |
| locate-rows | current surface rows: sessionQuery.readSurface -> {seq,type,text,turn,turnGap}; read-only |

## Settings

| Key | Default | Meaning |
|---|---|---|
| enabled | true | when off, all subdomain methods and the sidebar entry are withdrawn |
| defaultMode | title | title / content |
| rememberQuery | false | remember query, filters and scroll position for 12 hours |

## Development

Requires Node >= 22 and DSH >= 0.4.0-rc.1 < 0.5.0-0.

pnpm install; npm run typecheck; npm run lint; npm test; npm run build

## TUI face (dsh-tui)

| Command | Purpose |
|---|---|
| /sfind | search channel status (official session service availability, session count) |
| /sfind <q> | title mode (substring) |
| /sfind <q> --content | content mode (official session index full-text search) |

## License

MIT
