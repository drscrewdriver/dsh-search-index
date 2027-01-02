window.__ModuleLoader__.load({
	id: "dsh-search-index",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let react_dom = require("react-dom");
		//#region src/client/locales.ts
		/** switch-search client dictionaries (zh / en / ja / ko / fr / de / it / ru / es / pt). */
		const NS = "switch-search";
		/** All shipped dictionaries by locale id. */
		const dictionaries = {
			zh: {
				"card.title": "搜索索引",
				"card.defaultMode": "默认搜索模式",
				"panel.titleSearch": "标题",
				"panel.contentSearch": "内容",
				"panel.searchTitle": "搜索会话标题…",
				"panel.searchContent": "搜索会话内容…",
				"panel.entry": "搜索",
				"panel.history.clear": "清除",
				"panel.history.clear.hint": "清除已保存的搜索现场，回到空白检索。",
				"panel.loadingSessions": "正在读取会话列表…",
				"panel.sessionsError": "读取会话列表失败：{error}",
				"panel.sessionsError.bare": "读取会话列表失败",
				"panel.noSessions": "暂无会话",
				"panel.noMatch": "没有匹配的会话。",
				"panel.loadingContent": "正在搜索会话内容…",
				"panel.contentError": "内容搜索失败：{error}",
				"panel.noContent": "没有匹配的内容。",
				"panel.contentHint": "输入内容关键词开始搜索。",
				"panel.noText": "(无文本)",
				"panel.untitled": "(未命名)",
				"panel.footer.invoke": "唤出",
				"panel.footer.close": "关闭",
				"panel.searchFailed": "搜索失败",
				"panel.unknownError": "未知错误",
				"panel.incomplete": "索引仍在建，结果可能不全。",
				"panel.contentErr.archive-unavailable": "归档集合不可用，已按全部会话检索（{error}）",
				"panel.contentErr.search-unavailable": "官方会话检索服务不可用（{error}）",
				"panel.locate.pending": "定位巡逻中",
				"panel.locate.ok": "已跳转到命中行",
				"panel.locate.miss": "未能定位（行未渲染/文本被拆分/超时）",
				"filter.all": "全部",
				"filter.user": "用户",
				"filter.reply": "回复",
				"filter.tool": "工具",
				"type.user/message": "用户",
				"type.assistant/message": "回复",
				"type.tool/call": "工具调用",
				"type.tool/result": "工具结果",
				"domain.all": "全部",
				"domain.active": "活跃",
				"domain.archived": "归档",
				"tag.archived": "归档",
				"date.from": "开始日期",
				"date.to": "结束日期",
				"cold.badge.hint": "冷数据：目标超出消息轨索引范围（>40 回合），点击需回溯加载",
				"toocold.badge.hint": "过冷数据：目标超出安全回溯范围（>200 回合），不自动翻页",
				"cold.confirm.body": "目标在最新回合前约 {gap} 回合，超出消息轨索引范围，需回溯翻页加载（预计约 {pages} 页）。确认后将尽力加载并跳转。",
				"cold.confirm.ok": "确认加载并跳转",
				"cold.confirm.cancel": "取消",
				"toocold.hint": "已打开会话，但目标超出安全回溯范围（>200 回合），请手动向上翻页查找。",
				"frozen.badge.hint": "冻结数据：该命中已被压缩/改写，原行不在当前会话表面",
				"frozen.original.hint": "原始事件（已被压缩或改写，不在当前表面）：",
				"frozen.original.loading": "正在读取原文…",
				"frozen.original.error": "读取原文失败：{error}",
				"frozen.original.jump": "定位替换后的行",
				"frozen.original.noRow": "替换后的行不在当前表面，无法定位",
				"frozen.hint": "该命中已被压缩或改写，原行不在当前会话表面，无法定位；可打开会话查看替换后的内容。",
				"hud.progress": "正在回溯加载更早历史… {pulled}/{budget}",
				"hud.done": "历史已加载完成",
				"hud.jump": "跳转",
				"hud.fail": "回溯未命中目标",
				"hud.retry": "再试一次（追加翻页预算）",
				"hud.close": "关闭",
				"err.requestFailed": "请求失败",
				"err.timeout": "请求超时"
			},
			en: {
				"card.title": "Search Index",
				"card.defaultMode": "Default search mode",
				"panel.titleSearch": "Title",
				"panel.contentSearch": "Content",
				"panel.searchTitle": "Search session titles…",
				"panel.searchContent": "Search session content…",
				"panel.entry": "Search",
				"panel.history.clear": "Clear",
				"panel.history.clear.hint": "Discard the saved search scene and start from an empty search.",
				"panel.loadingSessions": "Loading sessions…",
				"panel.sessionsError": "Failed to load sessions: {error}",
				"panel.sessionsError.bare": "Failed to load session list",
				"panel.noSessions": "No sessions",
				"panel.noMatch": "No matching sessions.",
				"panel.loadingContent": "Searching content…",
				"panel.contentError": "Content search failed: {error}",
				"panel.noContent": "No matching content.",
				"panel.contentHint": "Type keywords to search content.",
				"panel.noText": "(no text)",
				"panel.untitled": "(untitled)",
				"panel.footer.invoke": "Open",
				"panel.footer.close": "Close",
				"panel.searchFailed": "Search failed",
				"panel.unknownError": "Unknown error",
				"panel.incomplete": "The index is still building; results may be incomplete.",
				"panel.contentErr.archive-unavailable": "The archive set is unavailable; searched all sessions instead ({error})",
				"panel.contentErr.search-unavailable": "Official session search service is unavailable ({error})",
				"panel.locate.pending": "Locating the hit…",
				"panel.locate.ok": "Jumped to the hit line",
				"panel.locate.miss": "Could not locate (line not rendered / text split / timed out)",
				"filter.all": "All",
				"filter.user": "User",
				"filter.reply": "Reply",
				"filter.tool": "Tool",
				"type.user/message": "User",
				"type.assistant/message": "Reply",
				"type.tool/call": "Tool call",
				"type.tool/result": "Tool result",
				"domain.all": "All",
				"domain.active": "Active",
				"domain.archived": "Archived",
				"tag.archived": "Archived",
				"date.from": "From date",
				"date.to": "To date",
				"cold.badge.hint": "Cold data: target is beyond the message-rail index (>40 turns); clicking needs backfill loading",
				"toocold.badge.hint": "Very cold: target exceeds the safe backtrack range (>200 turns); no auto paging",
				"cold.confirm.body": "Target is ~{gap} turns before the latest, beyond the rail index. Backfill paging is needed (~{pages} pages). Confirm to best-effort load and jump.",
				"cold.confirm.ok": "Load & jump",
				"cold.confirm.cancel": "Cancel",
				"toocold.hint": "Session opened, but the target exceeds the safe backtrack range (>200 turns). Please page up manually.",
				"frozen.badge.hint": "Frozen hit: this event was compacted or rewritten; the original line is not on the current surface",
				"frozen.original.hint": "Original event (compacted or rewritten; no longer on the current surface):",
				"frozen.original.loading": "Loading the original text…",
				"frozen.original.error": "Failed to load the original text: {error}",
				"frozen.original.jump": "Locate the replacement line",
				"frozen.original.noRow": "The replacement line is not on the current surface; cannot locate",
				"frozen.hint": "This hit was compacted or rewritten; the original line is no longer on the current session surface and cannot be located. Open the session to view its replacement.",
				"hud.progress": "Backfilling earlier history… {pulled}/{budget}",
				"hud.done": "History loaded",
				"hud.jump": "Jump",
				"hud.fail": "Backfill did not find the target",
				"hud.retry": "Retry (extra page budget)",
				"hud.close": "Close",
				"err.requestFailed": "Request failed",
				"err.timeout": "Request timed out"
			},
			ja: {
				"card.title": "検索インデックス",
				"card.defaultMode": "デフォルト検索モード",
				"panel.titleSearch": "タイトル",
				"panel.contentSearch": "コンテンツ",
				"panel.searchTitle": "セッションタイトルを検索…",
				"panel.searchContent": "セッション内容を検索…",
				"panel.entry": "検索",
				"panel.history.clear": "クリア",
				"panel.history.clear.hint": "保存された検索状態を破棄し、空の検索に戻ります。",
				"panel.loadingSessions": "セッション一覧を読み込み中…",
				"panel.sessionsError": "セッション一覧の読み込み失敗：{error}",
				"panel.sessionsError.bare": "セッション一覧の読み込みに失敗しました",
				"panel.noSessions": "セッションなし",
				"panel.noMatch": "一致するセッションがありません。",
				"panel.loadingContent": "セッション内容を検索中…",
				"panel.contentError": "コンテンツ検索失敗：{error}",
				"panel.noContent": "一致するコンテンツがありません。",
				"panel.contentHint": "キーワードを入力してコンテンツを検索。",
				"panel.noText": "（テキストなし）",
				"panel.untitled": "（無題）",
				"panel.footer.invoke": "開く",
				"panel.footer.close": "閉じる",
				"panel.searchFailed": "検索に失敗しました",
				"panel.unknownError": "不明なエラー",
				"panel.incomplete": "インデックス作成中です。結果が不完全な場合があります。",
				"panel.contentErr.archive-unavailable": "アーカイブ集合が利用できないため、全セッションを検索しました（{error}）",
				"panel.contentErr.search-unavailable": "公式のセッション検索サービスが利用できません（{error}）",
				"panel.locate.pending": "ヒット行を探しています…",
				"panel.locate.ok": "ヒット行にジャンプしました",
				"panel.locate.miss": "位置特定できませんでした（行が未レンダリング／テキスト分割／タイムアウト）",
				"filter.all": "すべて",
				"filter.user": "ユーザー",
				"filter.reply": "返信",
				"filter.tool": "ツール",
				"type.user/message": "ユーザー",
				"type.assistant/message": "返信",
				"type.tool/call": "ツール呼び出し",
				"type.tool/result": "ツール結果",
				"domain.all": "すべて",
				"domain.active": "有効",
				"domain.archived": "アーカイブ済み",
				"tag.archived": "アーカイブ",
				"date.from": "開始日",
				"date.to": "終了日",
				"cold.badge.hint": "冷データ：対象はメッセージレールのインデックス範囲外（>40 ターン）です。クリック時には遡り読み込みが必要です。",
				"toocold.badge.hint": "極冷データ：対象が安全な遡り範囲（>200 ターン）を超えています。自動ページングはしません。",
				"cold.confirm.body": "対象は最新ターンの約 {gap} ターン前で、メッセージレールのインデックス範囲外です。遡りページング読み込みが必要です（約 {pages} ページ）。確認すると、可能な範囲で読み込んでジャンプします。",
				"cold.confirm.ok": "読み込んでジャンプ",
				"cold.confirm.cancel": "キャンセル",
				"toocold.hint": "セッションは開きましたが、対象が安全な遡り範囲（>200 ターン）を超えています。手動で上へページングして探してください。",
				"frozen.badge.hint": "凍結データ：このヒットは統合または書き換え済みで、元の行は現在のセッション表面にありません",
				"frozen.original.hint": "元のイベント（統合または書き換え済みで、現在の表面にありません）:",
				"frozen.original.loading": "原文を読み込み中…",
				"frozen.original.error": "原文の読み込みに失敗しました: {error}",
				"frozen.original.jump": "置換後の行を特定",
				"frozen.original.noRow": "置換後の行は現在の表面にないため位置特定できません",
				"frozen.hint": "このヒットは統合または書き換え済みで、元の行は現在のセッション表面に存在しないため位置特定できません。セッションを開いて置換後の内容を確認してください。",
				"hud.progress": "以前の履歴を遡って読み込み中… {pulled}/{budget}",
				"hud.done": "履歴を読み込みました",
				"hud.jump": "ジャンプ",
				"hud.fail": "遡っても対象が見つかりませんでした",
				"hud.retry": "再試行（ページング予算を追加）",
				"hud.close": "閉じる",
				"err.requestFailed": "リクエストに失敗しました",
				"err.timeout": "リクエストがタイムアウトしました"
			},
			ko: {
				"card.title": "검색 인덱스",
				"card.defaultMode": "기본 검색 모드",
				"panel.titleSearch": "제목",
				"panel.contentSearch": "콘텐츠",
				"panel.searchTitle": "세션 제목 검색…",
				"panel.searchContent": "세션 콘텐츠 검색…",
				"panel.entry": "검색",
				"panel.history.clear": "지우기",
				"panel.history.clear.hint": "저장된 검색 상태를 지우고 빈 검색으로 돌아갑니다.",
				"panel.loadingSessions": "세션 목록 읽는 중…",
				"panel.sessionsError": "세션 목록 읽기 실패: {error}",
				"panel.sessionsError.bare": "세션 목록을 불러오지 못했습니다",
				"panel.noSessions": "세션 없음",
				"panel.noMatch": "일치하는 세션이 없습니다.",
				"panel.loadingContent": "세션 콘텐츠 검색 중…",
				"panel.contentError": "콘텐츠 검색 실패: {error}",
				"panel.noContent": "일치하는 콘텐츠가 없습니다.",
				"panel.contentHint": "키워드를 입력하여 콘텐츠를 검색하세요.",
				"panel.noText": "(텍스트 없음)",
				"panel.untitled": "(제목 없음)",
				"panel.footer.invoke": "열기",
				"panel.footer.close": "닫기",
				"panel.searchFailed": "검색에 실패했습니다",
				"panel.unknownError": "알 수 없는 오류",
				"panel.incomplete": "인덱스가 아직 구축 중입니다. 결과가 불완전할 수 있습니다.",
				"panel.contentErr.archive-unavailable": "아카이브 집합을 사용할 수 없어 전체 세션을 검색했습니다({error})",
				"panel.contentErr.search-unavailable": "공식 세션 검색 서비스를 사용할 수 없습니다({error})",
				"panel.locate.pending": "히트 줄을 찾는 중…",
				"panel.locate.ok": "히트 줄로 이동했습니다",
				"panel.locate.miss": "위치를 찾지 못했습니다(줄 미렌더링/텍스트 분할/시간 초과)",
				"filter.all": "전체",
				"filter.user": "사용자",
				"filter.reply": "답변",
				"filter.tool": "도구",
				"type.user/message": "사용자",
				"type.assistant/message": "답변",
				"type.tool/call": "도구 호출",
				"type.tool/result": "도구 결과",
				"domain.all": "전체",
				"domain.active": "활성",
				"domain.archived": "보관됨",
				"tag.archived": "아카이브",
				"date.from": "시작일",
				"date.to": "종료일",
				"cold.badge.hint": "콜드 데이터: 대상이 메시지 레일 인덱스 범위를 벗어남(>40턴). 클릭 시 소급 불러오기가 필요합니다.",
				"toocold.badge.hint": "극저온 데이터: 대상이 안전 소급 범위(>200턴)를 초과함. 자동 페이징 없음.",
				"cold.confirm.body": "대상은 최신 턴의 약 {gap}턴 전으로 메시지 레일 인덱스 범위를 벗어납니다. 소급 페이징 불러오기가 필요합니다(약 {pages}페이지). 확인하면 최선을 다해 불러온 뒤 이동합니다.",
				"cold.confirm.ok": "불러오고 이동",
				"cold.confirm.cancel": "취소",
				"toocold.hint": "세션은 열었지만 대상이 안전 소급 범위(>200턴)를 초과합니다. 수동으로 위로 페이징하여 찾아 주세요.",
				"frozen.badge.hint": "동결 데이터: 이 히트는 압축 또는 재작성되어 원래 줄이 현재 세션 표면에 없습니다",
				"frozen.original.hint": "원래 이벤트(압축 또는 재작성되어 현재 표면에 없음):",
				"frozen.original.loading": "원문을 불러오는 중…",
				"frozen.original.error": "원문을 불러오지 못했습니다: {error}",
				"frozen.original.jump": "대체된 줄 찾기",
				"frozen.original.noRow": "대체된 줄이 현재 표면에 없어 위치를 찾을 수 없습니다",
				"frozen.hint": "이 히트는 압축 또는 재작성되어 원래 줄이 현재 세션 표면에 없으므로 위치를 찾을 수 없습니다. 세션을 열어 대체된 내용을 확인하세요.",
				"hud.progress": "이전 기록을 소급하여 불러오는 중… {pulled}/{budget}",
				"hud.done": "기록을 불러왔습니다",
				"hud.jump": "이동",
				"hud.fail": "소급했지만 대상을 찾지 못했습니다",
				"hud.retry": "다시 시도(페이지 예산 추가)",
				"hud.close": "닫기",
				"err.requestFailed": "요청 실패",
				"err.timeout": "요청 시간 초과"
			},
			fr: {
				"card.title": "Index de recherche",
				"card.defaultMode": "Mode de recherche par défaut",
				"panel.titleSearch": "Titre",
				"panel.contentSearch": "Contenu",
				"panel.searchTitle": "Rechercher dans les titres…",
				"panel.searchContent": "Rechercher dans le contenu…",
				"panel.entry": "Recherche",
				"panel.history.clear": "Effacer",
				"panel.history.clear.hint": "Supprime la scène de recherche enregistrée et repart d'une recherche vide.",
				"panel.loadingSessions": "Chargement des sessions…",
				"panel.sessionsError": "Échec du chargement des sessions : {error}",
				"panel.sessionsError.bare": "Échec du chargement de la liste des sessions",
				"panel.noSessions": "Aucune session",
				"panel.noMatch": "Aucune session correspondante.",
				"panel.loadingContent": "Recherche dans le contenu…",
				"panel.contentError": "Échec de la recherche de contenu : {error}",
				"panel.noContent": "Aucun contenu correspondant.",
				"panel.contentHint": "Saisissez des mots-clés pour rechercher dans le contenu.",
				"panel.noText": "(pas de texte)",
				"panel.untitled": "(sans titre)",
				"panel.footer.invoke": "Ouvrir",
				"panel.footer.close": "Fermer",
				"panel.searchFailed": "Échec de la recherche",
				"panel.unknownError": "Erreur inconnue",
				"panel.incomplete": "L’index est encore en cours de construction ; les résultats peuvent être incomplets.",
				"panel.contentErr.archive-unavailable": "Ensemble des archives indisponible ; recherche effectuée sur toutes les sessions ({error})",
				"panel.contentErr.search-unavailable": "Le service officiel de recherche de sessions est indisponible ({error})",
				"panel.locate.pending": "Recherche de la ligne correspondante…",
				"panel.locate.ok": "Allé à la ligne correspondante",
				"panel.locate.miss": "Impossible de localiser (ligne non rendue / texte fractionné / délai dépassé)",
				"filter.all": "Tout",
				"filter.user": "Utilisateur",
				"filter.reply": "Réponse",
				"filter.tool": "Outil",
				"type.user/message": "Utilisateur",
				"type.assistant/message": "Réponse",
				"type.tool/call": "Appel d'outil",
				"type.tool/result": "Résultat d'outil",
				"domain.all": "Tout",
				"domain.active": "Actif",
				"domain.archived": "Archivé",
				"tag.archived": "Archivé",
				"date.from": "Date de début",
				"date.to": "Date de fin",
				"cold.badge.hint": "Données froides : la cible est hors de l'index du rail de messages (>40 tours) ; le clic nécessite une récupération",
				"toocold.badge.hint": "Données très froides : la cible dépasse la plage de récupération sûre (>200 tours) ; pas de pagination automatique",
				"cold.confirm.body": "La cible se trouve ~{gap} tours avant la plus récente, hors de l'index du rail. Une récupération paginée est nécessaire (~{pages} pages). Confirmez pour charger au mieux et atteindre la cible.",
				"cold.confirm.ok": "Charger et atteindre",
				"cold.confirm.cancel": "Annuler",
				"toocold.hint": "La session est ouverte, mais la cible dépasse la plage de récupération sûre (>200 tours). Paginez manuellement vers le haut.",
				"frozen.badge.hint": "Donnée gelée : ce résultat a été compacté ou réécrit ; la ligne d'origine n'est plus sur la surface de la session",
				"frozen.original.hint": "Événement d'origine (compacté ou réécrit ; plus sur la surface actuelle) :",
				"frozen.original.loading": "Chargement du texte d'origine…",
				"frozen.original.error": "Échec du chargement du texte d'origine : {error}",
				"frozen.original.jump": "Localiser la ligne de remplacement",
				"frozen.original.noRow": "La ligne de remplacement n'est pas sur la surface actuelle ; localisation impossible",
				"frozen.hint": "Ce résultat a été compacté ou réécrit ; la ligne d'origine n'est plus sur la surface actuelle de la session et ne peut pas être localisée. Ouvrez la session pour voir son remplacement.",
				"hud.progress": "Récupération de l'historique antérieur… {pulled}/{budget}",
				"hud.done": "Historique chargé",
				"hud.jump": "Atteindre",
				"hud.fail": "La récupération n'a pas trouvé la cible",
				"hud.retry": "Réessayer (budget de pages supplémentaire)",
				"hud.close": "Fermer",
				"err.requestFailed": "Échec de la requête",
				"err.timeout": "Délai de requête dépassé"
			},
			de: {
				"card.title": "Suchindex",
				"card.defaultMode": "Standardsuchmodus",
				"panel.titleSearch": "Titel",
				"panel.contentSearch": "Inhalt",
				"panel.searchTitle": "Sitzungstitel durchsuchen…",
				"panel.searchContent": "Sitzungsinhalt durchsuchen…",
				"panel.entry": "Suche",
				"panel.history.clear": "Zurücksetzen",
				"panel.history.clear.hint": "Verwirft die gespeicherte Suchsituation und startet mit einer leeren Suche.",
				"panel.loadingSessions": "Sitzungen werden geladen…",
				"panel.sessionsError": "Sitzungen konnten nicht geladen werden: {error}",
				"panel.sessionsError.bare": "Sitzungsliste konnte nicht geladen werden",
				"panel.noSessions": "Keine Sitzungen",
				"panel.noMatch": "Keine passenden Sitzungen.",
				"panel.loadingContent": "Inhalt wird durchsucht…",
				"panel.contentError": "Inhaltssuche fehlgeschlagen: {error}",
				"panel.noContent": "Kein passender Inhalt.",
				"panel.contentHint": "Geben Sie Stichwörter ein, um Inhalte zu durchsuchen.",
				"panel.noText": "(kein Text)",
				"panel.untitled": "(unbenannt)",
				"panel.footer.invoke": "Öffnen",
				"panel.footer.close": "Schließen",
				"panel.searchFailed": "Suche fehlgeschlagen",
				"panel.unknownError": "Unbekannter Fehler",
				"panel.incomplete": "Der Index wird noch aufgebaut; Ergebnisse können unvollständig sein.",
				"panel.contentErr.archive-unavailable": "Archiv-Set nicht verfügbar; stattdessen wurden alle Sitzungen durchsucht ({error})",
				"panel.contentErr.search-unavailable": "Der offizielle Sitzungssuchdienst ist nicht verfügbar ({error})",
				"panel.locate.pending": "Suche die Trefferzeile…",
				"panel.locate.ok": "Zur Trefferzeile gesprungen",
				"panel.locate.miss": "Konnte nicht lokalisiert werden (Zeile nicht gerendert / Text aufgeteilt / Timeout)",
				"filter.all": "Alle",
				"filter.user": "Benutzer",
				"filter.reply": "Antwort",
				"filter.tool": "Werkzeug",
				"type.user/message": "Benutzer",
				"type.assistant/message": "Antwort",
				"type.tool/call": "Werkzeugaufruf",
				"type.tool/result": "Werkzeugergebnis",
				"domain.all": "Alle",
				"domain.active": "Aktiv",
				"domain.archived": "Archiviert",
				"tag.archived": "Archiviert",
				"date.from": "Startdatum",
				"date.to": "Enddatum",
				"cold.badge.hint": "Kalte Daten: Ziel liegt außerhalb des Nachrichten-Rail-Index (>40 Turns); Klicken erfordert Rückladen",
				"toocold.badge.hint": "Sehr kalte Daten: Ziel überschreitet den sicheren Rückladebereich (>200 Turns); kein automatisches Blättern",
				"cold.confirm.body": "Das Ziel liegt ~{gap} Turns vor dem neuesten, außerhalb des Rail-Index. Rückladen mit Seitenwechsel ist nötig (~{pages} Seiten). Nach Bestätigung wird bestmöglich geladen und gesprungen.",
				"cold.confirm.ok": "Laden & springen",
				"cold.confirm.cancel": "Abbrechen",
				"toocold.hint": "Sitzung geöffnet, aber das Ziel überschreitet den sicheren Rückladebereich (>200 Turns). Bitte blättern Sie manuell nach oben.",
				"frozen.badge.hint": "Eingefrorener Treffer: Dieses Ereignis wurde komprimiert oder umgeschrieben; die ursprüngliche Zeile liegt nicht mehr auf der aktuellen Sitzungsoberfläche",
				"frozen.original.hint": "Ursprüngliches Ereignis (komprimiert oder umgeschrieben; nicht mehr auf der aktuellen Oberfläche):",
				"frozen.original.loading": "Originaltext wird geladen…",
				"frozen.original.error": "Originaltext konnte nicht geladen werden: {error}",
				"frozen.original.jump": "Ersatzzeile lokalisieren",
				"frozen.original.noRow": "Die Ersatzzeile liegt nicht auf der aktuellen Oberfläche; Lokalisierung nicht möglich",
				"frozen.hint": "Dieser Treffer wurde komprimiert oder umgeschrieben; die ursprüngliche Zeile liegt nicht mehr auf der aktuellen Sitzungsoberfläche und kann nicht lokalisiert werden. Öffne die Sitzung, um den Ersatz zu sehen.",
				"hud.progress": "Früheren Verlauf wird nachgeladen… {pulled}/{budget}",
				"hud.done": "Verlauf geladen",
				"hud.jump": "Springen",
				"hud.fail": "Rückladen hat das Ziel nicht gefunden",
				"hud.retry": "Erneut versuchen (zusätzliches Seitenbudget)",
				"hud.close": "Schließen",
				"err.requestFailed": "Anforderung fehlgeschlagen",
				"err.timeout": "Zeitüberschreitung der Anforderung"
			},
			it: {
				"card.title": "Indice di ricerca",
				"card.defaultMode": "Modalità di ricerca predefinita",
				"panel.titleSearch": "Titolo",
				"panel.contentSearch": "Contenuto",
				"panel.searchTitle": "Cerca nei titoli delle sessioni…",
				"panel.searchContent": "Cerca nel contenuto delle sessioni…",
				"panel.entry": "Ricerca",
				"panel.history.clear": "Azzera",
				"panel.history.clear.hint": "Elimina la ricerca salvata e riparte da una ricerca vuota.",
				"panel.loadingSessions": "Caricamento sessioni…",
				"panel.sessionsError": "Caricamento sessioni fallito: {error}",
				"panel.sessionsError.bare": "Caricamento dell'elenco delle sessioni non riuscito",
				"panel.noSessions": "Nessuna sessione",
				"panel.noMatch": "Nessuna sessione corrispondente.",
				"panel.loadingContent": "Ricerca nel contenuto…",
				"panel.contentError": "Ricerca contenuto fallita: {error}",
				"panel.noContent": "Nessun contenuto corrispondente.",
				"panel.contentHint": "Inserisci parole chiave per cercare nel contenuto.",
				"panel.noText": "(nessun testo)",
				"panel.untitled": "(senza titolo)",
				"panel.footer.invoke": "Apri",
				"panel.footer.close": "Chiudi",
				"panel.searchFailed": "Ricerca non riuscita",
				"panel.unknownError": "Errore sconosciuto",
				"panel.incomplete": "L’indice è ancora in costruzione; i risultati potrebbero essere incompleti.",
				"panel.contentErr.archive-unavailable": "Set degli archivi non disponibile; ricerca eseguita su tutte le sessioni ({error})",
				"panel.contentErr.search-unavailable": "Il servizio ufficiale di ricerca sessioni non è disponibile ({error})",
				"panel.locate.pending": "Ricerca della riga corrispondente…",
				"panel.locate.ok": "Passato alla riga corrispondente",
				"panel.locate.miss": "Impossibile localizzare (riga non renderizzata / testo diviso / timeout)",
				"filter.all": "Tutti",
				"filter.user": "Utente",
				"filter.reply": "Risposta",
				"filter.tool": "Strumento",
				"type.user/message": "Utente",
				"type.assistant/message": "Risposta",
				"type.tool/call": "Chiamata strumento",
				"type.tool/result": "Risultato strumento",
				"domain.all": "Tutti",
				"domain.active": "Attivo",
				"domain.archived": "Archiviato",
				"tag.archived": "Archiviato",
				"date.from": "Data di inizio",
				"date.to": "Data di fine",
				"cold.badge.hint": "Dati freddi: l'obiettivo è oltre l'indice della rail dei messaggi (>40 turni); il clic richiede il caricamento all'indietro",
				"toocold.badge.hint": "Dati molto freddi: l'obiettivo supera l'intervallo sicuro di retrocaricamento (>200 turni); nessun paging automatico",
				"cold.confirm.body": "L'obiettivo è ~{gap} turni prima del più recente, oltre l'indice della rail. Serve il caricamento paginato all'indietro (~{pages} pagine). Conferma per caricare al meglio e saltare.",
				"cold.confirm.ok": "Carica e salta",
				"cold.confirm.cancel": "Annulla",
				"toocold.hint": "Sessione aperta, ma l'obiettivo supera l'intervallo sicuro di retrocaricamento (>200 turni). Scorrere manualmente verso l'alto.",
				"frozen.badge.hint": "Dato congelato: questo risultato è stato compattato o riscritto; la riga originale non è più sulla superficie della sessione",
				"frozen.original.hint": "Evento originale (compattato o riscritto; non più sulla superficie attuale):",
				"frozen.original.loading": "Caricamento del testo originale…",
				"frozen.original.error": "Impossibile caricare il testo originale: {error}",
				"frozen.original.jump": "Localizza la riga sostitutiva",
				"frozen.original.noRow": "La riga sostitutiva non è sulla superficie attuale; impossibile localizzarla",
				"frozen.hint": "Questo risultato è stato compattato o riscritto; la riga originale non è più sulla superficie attuale della sessione e non può essere localizzata. Apri la sessione per vedere la sostituzione.",
				"hud.progress": "Caricamento della cronologia precedente… {pulled}/{budget}",
				"hud.done": "Cronologia caricata",
				"hud.jump": "Salta",
				"hud.fail": "Il caricamento all'indietro non ha trovato l'obiettivo",
				"hud.retry": "Riprova (budget pagine extra)",
				"hud.close": "Chiudi",
				"err.requestFailed": "Richiesta non riuscita",
				"err.timeout": "Richiesta scaduta"
			},
			ru: {
				"card.title": "Поисковый индекс",
				"card.defaultMode": "Режим поиска по умолчанию",
				"panel.titleSearch": "Заголовок",
				"panel.contentSearch": "Содержимое",
				"panel.searchTitle": "Поиск по заголовкам сессий…",
				"panel.searchContent": "Поиск по содержимому сессий…",
				"panel.entry": "Поиск",
				"panel.history.clear": "Очистить",
				"panel.history.clear.hint": "Удаляет сохранённое состояние поиска и возвращает пустой поиск.",
				"panel.loadingSessions": "Загрузка сессий…",
				"panel.sessionsError": "Не удалось загрузить сессии: {error}",
				"panel.sessionsError.bare": "Не удалось загрузить список сессий",
				"panel.noSessions": "Нет сессий",
				"panel.noMatch": "Нет подходящих сессий.",
				"panel.loadingContent": "Поиск по содержимому…",
				"panel.contentError": "Поиск по содержимому не удался: {error}",
				"panel.noContent": "Нет подходящего содержимого.",
				"panel.contentHint": "Введите ключевые слова для поиска по содержимому.",
				"panel.noText": "(без текста)",
				"panel.untitled": "(без названия)",
				"panel.footer.invoke": "Открыть",
				"panel.footer.close": "Закрыть",
				"panel.searchFailed": "Поиск не удался",
				"panel.unknownError": "Неизвестная ошибка",
				"panel.incomplete": "Индекс ещё строится; результаты могут быть неполными.",
				"panel.contentErr.archive-unavailable": "Набор архивов недоступен; выполнен поиск по всем сессиям ({error})",
				"panel.contentErr.search-unavailable": "Официальный сервис поиска по сессиям недоступен ({error})",
				"panel.locate.pending": "Ищу строку с совпадением…",
				"panel.locate.ok": "Перешёл на строку с совпадением",
				"panel.locate.miss": "Не удалось найти позицию (строка не отрисована / текст разбит / таймаут)",
				"filter.all": "Все",
				"filter.user": "Пользователь",
				"filter.reply": "Ответ",
				"filter.tool": "Инструмент",
				"type.user/message": "Пользователь",
				"type.assistant/message": "Ответ",
				"type.tool/call": "Вызов инструмента",
				"type.tool/result": "Результат инструмента",
				"domain.all": "Все",
				"domain.active": "Активные",
				"domain.archived": "Архив",
				"tag.archived": "Архив",
				"date.from": "Дата начала",
				"date.to": "Дата окончания",
				"cold.badge.hint": "Холодные данные: цель вне индекса дорожки сообщений (>40 ходов); для перехода нужна догрузка",
				"toocold.badge.hint": "Очень холодные данные: цель за пределами безопасной догрузки (>200 ходов); автолистания нет",
				"cold.confirm.body": "Цель примерно на {gap} ходов позади последней, вне индекса дорожки сообщений. Нужна догрузка с перелистыванием (~{pages} стр.). После подтверждения будет выполнена догрузка и переход.",
				"cold.confirm.ok": "Загрузить и перейти",
				"cold.confirm.cancel": "Отмена",
				"toocold.hint": "Сессия открыта, но цель за пределами безопасной догрузки (>200 ходов). Листайте вверх вручную.",
				"frozen.badge.hint": "Замороженный результат: это событие сжато или переписано; исходной строки нет на текущей поверхности сессии",
				"frozen.original.hint": "Исходное событие (сжато или переписано; отсутствует на текущей поверхности):",
				"frozen.original.loading": "Загрузка исходного текста…",
				"frozen.original.error": "Не удалось загрузить исходный текст: {error}",
				"frozen.original.jump": "Найти заменённую строку",
				"frozen.original.noRow": "Заменённой строки нет на текущей поверхности — найти её нельзя",
				"frozen.hint": "Этот результат сжат или переписан; исходной строки больше нет на текущей поверхности сессии, её нельзя найти. Откройте сессию, чтобы увидеть замену.",
				"hud.progress": "Догрузка более ранней истории… {pulled}/{budget}",
				"hud.done": "История загружена",
				"hud.jump": "Перейти",
				"hud.fail": "При догрузке цель не найдена",
				"hud.retry": "Повторить (добавить лимит страниц)",
				"hud.close": "Закрыть",
				"err.requestFailed": "Запрос не выполнен",
				"err.timeout": "Превышено время ожидания запроса"
			},
			es: {
				"card.title": "Índice de búsqueda",
				"card.defaultMode": "Modo de búsqueda predeterminado",
				"panel.titleSearch": "Título",
				"panel.contentSearch": "Contenido",
				"panel.searchTitle": "Buscar títulos de sesión…",
				"panel.searchContent": "Buscar contenido de sesión…",
				"panel.entry": "Buscar",
				"panel.history.clear": "Borrar",
				"panel.history.clear.hint": "Descarta la búsqueda guardada y vuelve a una búsqueda vacía.",
				"panel.loadingSessions": "Cargando sesiones…",
				"panel.sessionsError": "Error al cargar sesiones: {error}",
				"panel.sessionsError.bare": "No se pudo cargar la lista de sesiones",
				"panel.noSessions": "Sin sesiones",
				"panel.noMatch": "Sin sesiones coincidentes.",
				"panel.loadingContent": "Buscando en el contenido…",
				"panel.contentError": "Búsqueda de contenido fallida: {error}",
				"panel.noContent": "Sin contenido coincidente.",
				"panel.contentHint": "Escriba palabras clave para buscar contenido.",
				"panel.noText": "(sin texto)",
				"panel.untitled": "(sin título)",
				"panel.footer.invoke": "Abrir",
				"panel.footer.close": "Cerrar",
				"panel.searchFailed": "La búsqueda falló",
				"panel.unknownError": "Error desconocido",
				"panel.incomplete": "El índice aún se está construyendo; los resultados pueden estar incompletos.",
				"panel.contentErr.archive-unavailable": "El conjunto de archivos no está disponible; se buscó en todas las sesiones ({error})",
				"panel.contentErr.search-unavailable": "El servicio oficial de búsqueda de sesiones no está disponible ({error})",
				"panel.locate.pending": "Buscando la línea del resultado…",
				"panel.locate.ok": "Saltó a la línea del resultado",
				"panel.locate.miss": "No se pudo localizar (línea no renderizada / texto dividido / tiempo agotado)",
				"filter.all": "Todos",
				"filter.user": "Usuario",
				"filter.reply": "Respuesta",
				"filter.tool": "Herramienta",
				"type.user/message": "Usuario",
				"type.assistant/message": "Respuesta",
				"type.tool/call": "Llamada de herramienta",
				"type.tool/result": "Resultado de herramienta",
				"domain.all": "Todos",
				"domain.active": "Activos",
				"domain.archived": "Archivados",
				"tag.archived": "Archivado",
				"date.from": "Fecha de inicio",
				"date.to": "Fecha de fin",
				"cold.badge.hint": "Datos fríos: el objetivo está fuera del índice del carril de mensajes (>40 turnos); hacer clic requiere carga retrospectiva",
				"toocold.badge.hint": "Datos muy fríos: el objetivo supera el rango seguro de retroceso (>200 turnos); sin paginación automática",
				"cold.confirm.body": "El objetivo está ~{gap} turnos antes del más reciente, fuera del índice del carril. Se necesita carga paginada retrospectiva (~{pages} páginas). Confirme para cargar lo mejor posible y saltar.",
				"cold.confirm.ok": "Cargar y saltar",
				"cold.confirm.cancel": "Cancelar",
				"toocold.hint": "La sesión se abrió, pero el objetivo supera el rango seguro de retroceso (>200 turnos). Busque paginando manualmente hacia arriba.",
				"frozen.badge.hint": "Dato congelado: este resultado se compactó o reescribió; la línea original ya no está en la superficie de la sesión",
				"frozen.original.hint": "Evento original (compactado o reescrito; ya no está en la superficie actual):",
				"frozen.original.loading": "Cargando el texto original…",
				"frozen.original.error": "No se pudo cargar el texto original: {error}",
				"frozen.original.jump": "Localizar la línea de reemplazo",
				"frozen.original.noRow": "La línea de reemplazo no está en la superficie actual; no se puede localizar",
				"frozen.hint": "Este resultado se compactó o reescribió; la línea original ya no está en la superficie actual de la sesión y no se puede localizar. Abre la sesión para ver su reemplazo.",
				"hud.progress": "Cargando historial anterior… {pulled}/{budget}",
				"hud.done": "Historial cargado",
				"hud.jump": "Saltar",
				"hud.fail": "El retroceso no encontró el objetivo",
				"hud.retry": "Reintentar (presupuesto extra de páginas)",
				"hud.close": "Cerrar",
				"err.requestFailed": "La solicitud falló",
				"err.timeout": "La solicitud agotó el tiempo de espera"
			},
			pt: {
				"card.title": "Índice de busca",
				"card.defaultMode": "Modo de busca padrão",
				"panel.titleSearch": "Título",
				"panel.contentSearch": "Conteúdo",
				"panel.searchTitle": "Buscar títulos de sessões…",
				"panel.searchContent": "Buscar conteúdo das sessões…",
				"panel.entry": "Buscar",
				"panel.history.clear": "Limpar",
				"panel.history.clear.hint": "Descarta o cenário de busca salvo e volta para uma busca vazia.",
				"panel.loadingSessions": "Carregando a lista de sessões…",
				"panel.sessionsError": "Falha ao carregar a lista de sessões: {error}",
				"panel.sessionsError.bare": "Falha ao carregar a lista de sessões",
				"panel.noSessions": "Nenhuma sessão",
				"panel.noMatch": "Nenhuma sessão correspondente.",
				"panel.loadingContent": "Buscando no conteúdo das sessões…",
				"panel.contentError": "Falha na busca de conteúdo: {error}",
				"panel.noContent": "Nenhum conteúdo correspondente.",
				"panel.contentHint": "Digite palavras-chave para buscar no conteúdo.",
				"panel.noText": "(sem texto)",
				"panel.untitled": "(sem título)",
				"panel.footer.invoke": "Abrir",
				"panel.footer.close": "Fechar",
				"panel.searchFailed": "A busca falhou",
				"panel.unknownError": "Erro desconhecido",
				"panel.incomplete": "O índice ainda está sendo construído; os resultados podem estar incompletos.",
				"panel.contentErr.archive-unavailable": "Conjunto de arquivos indisponível; busca realizada em todas as sessões ({error})",
				"panel.contentErr.search-unavailable": "O serviço oficial de busca de sessões está indisponível ({error})",
				"panel.locate.pending": "Localizando a linha do resultado…",
				"panel.locate.ok": "Saltou para a linha do resultado",
				"panel.locate.miss": "Não foi possível localizar (linha não renderizada / texto dividido / tempo esgotado)",
				"filter.all": "Todos",
				"filter.user": "Usuário",
				"filter.reply": "Resposta",
				"filter.tool": "Ferramenta",
				"type.user/message": "Usuário",
				"type.assistant/message": "Resposta",
				"type.tool/call": "Chamada de ferramenta",
				"type.tool/result": "Resultado de ferramenta",
				"domain.all": "Todos",
				"domain.active": "Ativas",
				"domain.archived": "Arquivadas",
				"tag.archived": "Arquivada",
				"date.from": "Data inicial",
				"date.to": "Data final",
				"cold.badge.hint": "Dados frios: o alvo está fora da faixa do índice da trilha de mensagens (>40 turnos); o clique exige carregamento retroativo",
				"toocold.badge.hint": "Dados muito frios: o alvo ultrapassa a faixa segura de retrocesso (>200 turnos); sem virar páginas automaticamente",
				"cold.confirm.body": "O alvo está cerca de {gap} turnos antes do mais recente, fora do índice da trilha de mensagens; é preciso retroceder páginas (cerca de {pages} página(s)). Após confirmar, o carregamento e o salto serão tentados.",
				"cold.confirm.ok": "Carregar e saltar",
				"cold.confirm.cancel": "Cancelar",
				"toocold.hint": "Sessão aberta, mas o alvo ultrapassa a faixa segura de retrocesso (>200 turnos); procure virando a página para cima manualmente.",
				"frozen.badge.hint": "Dado congelado: este resultado foi compactado ou reescrito; a linha original não está mais na superfície da sessão",
				"frozen.original.hint": "Evento original (compactado ou reescrito; não está mais na superfície atual):",
				"frozen.original.loading": "Carregando o texto original…",
				"frozen.original.error": "Falha ao carregar o texto original: {error}",
				"frozen.original.jump": "Localizar a linha substituída",
				"frozen.original.noRow": "A linha substituída não está na superfície atual; não é possível localizar",
				"frozen.hint": "Este resultado foi compactado ou reescrito; a linha original não está mais na superfície atual da sessão e não pode ser localizada. Abra a sessão para ver a substituição.",
				"hud.progress": "Carregando histórico anterior… {pulled}/{budget}",
				"hud.done": "Histórico carregado",
				"hud.jump": "Saltar",
				"hud.fail": "O retrocesso não encontrou o alvo",
				"hud.retry": "Tentar de novo (orçamento extra de páginas)",
				"hud.close": "Fechar",
				"err.requestFailed": "Falha na solicitação",
				"err.timeout": "Tempo limite da solicitação esgotado"
			}
		};
		let defaultSeat;
		/** Bind the plugin locale namespace as the fallback seat. */
		function bindDefaultSeat(seat) {
			defaultSeat = seat;
		}
		/** Translate with {param} interpolation; falls back to zh, then the key itself. */
		function translate(locale, key, params) {
			const raw = locale?.(key, params) ?? defaultSeat?.(key, params);
			if (typeof raw === "string" && raw !== "" && raw !== key) return raw;
			const template = dictionaries.zh[key] ?? key;
			if (params === void 0) return template;
			return template.replace(/\{(\w+)\}/gu, (_, name) => String(params[name] ?? "{" + name + "}"));
		}
		//#endregion
		//#region src/client/host-api.ts
		/**
		* Client-side helpers and structural mirrors shared by the search panel.
		* Everything talks to the host through the fenced /switch-search/api route;
		* no official package is value-imported.
		*/
		const errText = (key) => translate(void 0, key);
		/**
		* Fetch timeout for one host call. Content search and title listing wait on the
		* official services (index slices / Session title folds), which can legitimately
		* take several seconds on a large corpus; the old 10s ceiling aborted those
		* requests before the host could answer. Kept above the host's own 15s search
		* budget so an official timeout is reported as an official error, not a
		* client-side abort.
		*/
		const FETCH_TIMEOUT = 3e4;
		/** POST a JSON body to a fenced switch-search API method (items shape). */
		function callHost(method, body) {
			const controller = typeof AbortController === "undefined" ? void 0 : new AbortController();
			const timer = controller !== void 0 && typeof setTimeout === "function" ? setTimeout(() => {
				controller.abort();
			}, FETCH_TIMEOUT) : void 0;
			return fetch("/switch-search/api/" + method, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(body),
				signal: controller?.signal
			}).then((res) => res.ok ? res.json() : Promise.reject(/* @__PURE__ */ new Error("HTTP " + res.status))).then((data) => {
				const record = typeof data === "object" && data !== null ? data : {};
				if (record.ok === true && Array.isArray(record.items)) return {
					ok: true,
					items: record.items,
					...typeof record.code === "string" ? { code: record.code } : {},
					...typeof record.hasMore === "boolean" ? { hasMore: record.hasMore } : {},
					...typeof record.complete === "boolean" ? { complete: record.complete } : {},
					...record.progress === void 0 ? {} : { progress: record.progress }
				};
				return {
					ok: false,
					items: [],
					error: record.error ?? errText("err.requestFailed"),
					...typeof record.code === "string" ? { code: record.code } : {},
					...typeof record.detail === "string" ? { detail: record.detail } : {}
				};
			}).catch((err) => ({
				ok: false,
				items: [],
				error: err instanceof DOMException && err.name === "AbortError" ? errText("err.timeout") : String(err instanceof Error ? err.message : err)
			})).finally(() => {
				if (timer !== void 0) clearTimeout(timer);
			});
		}
		/** POST a body to a fenced switch-search API method, returning the whole record. */
		function callHostAny(method, body, timeout = FETCH_TIMEOUT) {
			const controller = typeof AbortController === "undefined" ? void 0 : new AbortController();
			const timer = typeof setTimeout === "function" ? setTimeout(() => {
				controller?.abort();
			}, timeout) : void 0;
			return fetch("/switch-search/api/" + method, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: typeof body === "string" ? body : JSON.stringify(body),
				signal: controller?.signal
			}).then((res) => res.ok ? res.json() : Promise.reject(/* @__PURE__ */ new Error("HTTP " + res.status))).catch((err) => ({
				ok: false,
				error: err instanceof DOMException && err.name === "AbortError" ? errText("err.timeout") : String(err instanceof Error ? err.message : err)
			})).finally(() => {
				if (timer !== void 0) clearTimeout(timer);
			});
		}
		/** Fetch the raw (possibly shadowed) event text and its final surface replacement. */
		async function fetchHitOriginal(sessionId, seq) {
			try {
				const res = await callHostAny("hit-original", {
					sessionId,
					seq
				});
				if (res.ok === true && res.item !== void 0) return {
					ok: true,
					item: res.item
				};
				return {
					ok: false,
					error: res.error ?? ""
				};
			} catch (err) {
				return {
					ok: false,
					error: String(err instanceof Error ? err.message : err)
				};
			}
		}
		/** Fetch current-surface rows for hit location (host locate-rows op). */
		async function fetchLocateRows(sessionId) {
			const res = await callHostAny("locate-rows", { sessionId });
			if (res.ok !== true || !Array.isArray(res.rows)) return [];
			return res.rows;
		}
		/**
		* Ask the host to prewarm turn indexes for content-search hits. Runs off the
		* search hot path; failures return an empty map and hits stay `unknown`.
		*/
		async function prewarmHits(hits) {
			const out = /* @__PURE__ */ new Map();
			if (hits.length === 0) return out;
			try {
				const res = await callHostAny("prewarm-hits", { hits }, FETCH_TIMEOUT);
				if (res.ok !== true || !Array.isArray(res.items)) return out;
				for (const item of res.items) {
					if (typeof item.sessionId !== "string" || typeof item.seq !== "number") continue;
					out.set(item.sessionId + ":" + item.seq, item);
				}
			} catch {}
			return out;
		}
		/** Open a session from a search hit through whichever face the host offers. */
		function openSessionThrough(get, sessionId) {
			const uiWorkspace = get("uiWorkspace");
			if (uiWorkspace !== void 0 && typeof uiWorkspace.openSession === "function") {
				uiWorkspace.openSession(sessionId);
				return;
			}
			const sessions = get("sessions");
			if (sessions !== void 0 && typeof sessions.open === "function") sessions.open(sessionId);
		}
		//#endregion
		//#region src/client/locate.ts
		/**
		* 命中定位臂（B 路线 v3，T7.4）：内容搜索点击打开会话后，把宿主会话视图 DOM
		* 里对应的那一行滚进视口并瞬时高亮。
		*
		* 前提实证（0.2.1 宿主前端包扫描）：会话列表**无虚拟化**（无 virtuoso/
		* react-window 指纹，IntersectionObserver 仅做 sticky 标题与入视口激活），
		* 打开会话后历史行全量在 DOM。宿主导航接口面无消息锚点
		* （uiWorkspace.openSession(SessionTarget) 全签名），DOM 文本匹配是唯一通路；
		* 一切失败静默退化为「仅打开」（绝不抛、绝不遮主流程）。
		*
		* v2 教训（真机「还停在底部」）：一次性 scrollIntoView 会被宿主会话打开后
		* 的贴底/滚动恢复覆盖——v3 改「巡逻-驻留」模型：每 TICK 重定位+补滚，
		* 目标行稳定驻留视口 STICK_MS 后才打高亮；用户手动滚动立即让位。
		*
		* v4 根因修正（宿主接口面实锤）：dsh-client-ui-conversation 的 IConversation
		* 暴露 loadOlder()（"Pull one older history page"）——历史是**分页**的，
		* 首轮视口外找不到的真实原因是目标行根本没挂载。巡逻循环每 N tick 调
		* 一次 loadOlder 往回翻页，直到目标 turn 的行进入 DOM 再驻留跳转；
		* 翻页能力经 configureLocator 由 client apply 注入（本模块不持 ctx）。
		*
		* 数据面：宿主 locate-rows（sessionQuery.readSurface 的当前表面行，含 turn/turnGap）。
		*/
		/** 定位总超时（打开会话后 DOM 渲染窗口）。 */
		const LOCATE_TIMEOUT_MS = 8e3;
		/** 高亮驻留时长后自动摘除。 */
		const FLASH_MS = 6e3;
		/** needle 下限——短于此值的行（"好的"）歧义面太大，不值得定位。 */
		const MIN_NEEDLE_CHARS = 12;
		/** needle 上限——取前缀足够唯一，过长整串匹配反而更易被渲染差异打断。 */
		const MAX_NEEDLE_CHARS = 80;
		/** 驻留确认窗口：目标行在视口内稳定停留这么久才算跳转成功。 */
		const STICK_MS = 900;
		/** 翻页上限：24 页 × 宿主页宽足够任何真机会话；防无限拉页。 */
		const MAX_OLDER_PAGES = 24;
		/** 硬封顶：带翻页的定位窗口上限。 */
		const HARD_DEADLINE_MS = 3e4;
		/** 深加载硬封顶（冷数据确认后的定位窗口上限）。 */
		const DEEP_HARD_DEADLINE_MS = 6e4;
		/** 巡逻间隔：会话重渲染会换 DOM 节点，每轮重新定位。 */
		const TICK_MS = 350;
		/** 定位行在视口内的判定余量（顶部允许略出屏，代码块开头行高度不定）。 */
		const VISIBILITY_SLACK = 40;
		/** markdown 结构符与空白——DOM 渲染后不含这些，两侧同抹才能对上。 */
		const MATCH_NOISE_RE = /[\s`*_~#>|[\]()!，。：；、"'\\{}-]+/gu;
		/** 归一化比对文本：去空白与 markdown 噪声字符。 */
		function normalizeForMatch(text) {
			return text.replace(MATCH_NOISE_RE, "");
		}
		/**
		* 从段行选一条可定位 needle（按纯函数导出，供单测）。
		* @returns 归一化 needle；null=该行不可定位（被替换原文/无有效文本/过短歧义）。
		*/
		function resolveNeedle(row) {
			if (row === void 0) return null;
			const source = row.text;
			if (typeof source !== "string" || source === "") return null;
			const needle = normalizeForMatch(source.split("\n").find((line) => line.trim() !== "") ?? source).slice(0, MAX_NEEDLE_CHARS);
			if (needle.length >= MIN_NEEDLE_CHARS) return needle;
			const whole = normalizeForMatch(source).slice(0, MAX_NEEDLE_CHARS);
			return whole.length >= MIN_NEEDLE_CHARS ? whole : null;
		}
		/**
		* 分档：onSurface=false → frozen（原事件已被压缩/改写，不在当前表面）；
		* 否则按 turn_gap：≤40 热（直接跳）、41..200 冷（确认+深加载）、>200 过冷
		* （不自动回溯）、undefined 未知（预热尚未返回/失败，按热处理）。
		*/
		function classifyHit(hit) {
			if (hit.onSurface === false) return "frozen";
			const g = hit.turnGap;
			if (typeof g !== "number" || !Number.isFinite(g)) return "unknown";
			if (g <= 40) return "hot";
			if (g > 200) return "too-cold";
			return "cold";
		}
		/**
		* Build the hit used to jump to the final replacement row of a frozen hit.
		* The row must exist on the current surface so its turn distance is real;
		* a missing row degrades to "show original only".
		*/
		function replacementJumpTarget(hit, replacedBy, rows) {
			const row = rows.find((r) => Number(r.seq) === Number(replacedBy));
			if (row === void 0) return void 0;
			return {
				...hit,
				seq: replacedBy,
				onSurface: true,
				...typeof row.turnGap === "number" ? { turnGap: row.turnGap } : {}
			};
		}
		/** 正文候选标签：只取消息渲染会用的块级/内联代码标签——不含 div/span，
		* 否则搜索面板自己的结果行（dsws_snippet 的 span，文本就含 needle 前缀）会抢先命中。 */
		const MESSAGE_TAGS = "p, li, pre, blockquote, h1, h2, h3, h4, td, code";
		/** 阅读线偏移（dsh-tidy-display conversation-scroll.ts READING_LINE_OFFSET_PX 同值）。 */
		const READING_LINE_OFFSET_PX = 24;
		/** 有布局才叫可见：未挂载页签（display:none）的 rect 全 0，旧视口判定会误判驻留。 */
		function hasLayout(el) {
			return el.offsetHeight > 0 || el.offsetWidth > 0;
		}
		/** 祖先滚动盒（tidy-display 官方选择子）；缺席时退化窗口滚动。 */
		function scrollerOf(el) {
			return el.closest("[data-conversation-scroll]");
		}
		/** 在滚动窗口坐标系里把行着陆到顶部偏读线位——**绝不 scrollIntoView**
		* （dsh-tidy-display 实锤：它会爬祖先 scroller 把 sticky composer 抬离底部，
		* 随后宿主回贴 = 「还停在底部」）；与阅读模式 landTurn 同款 scrollTop 数学。 */
		function landRow(el, offsetPx = READING_LINE_OFFSET_PX) {
			const html = el;
			const port = scrollerOf(html) ?? el.ownerDocument.scrollingElement ?? html;
			if (port === html) {
				html.scrollIntoView({
					block: "start",
					behavior: "auto"
				});
				return;
			}
			port.scrollTop += html.getBoundingClientRect().top - port.getBoundingClientRect().top - offsetPx;
		}
		/** 行在**其滚动窗口**内是否已就位（驻留判定也用窗口系，不用视口系）。 */
		function landedInPort(el) {
			const html = el;
			if (!hasLayout(html)) return false;
			const port = scrollerOf(html);
			if (port === null) {
				const rect = html.getBoundingClientRect();
				const vh = html.ownerDocument.defaultView?.innerHeight ?? 0;
				return rect.top >= -40 && rect.bottom <= vh + VISIBILITY_SLACK;
			}
			const flow = html.getBoundingClientRect().top - port.getBoundingClientRect().top;
			return flow >= -40 && flow <= port.clientHeight + VISIBILITY_SLACK;
		}
		/**
		* 找正文行：以宿主官方消息轨锚点 `[data-chat-anchor-key]` 为主——0.1.2+ 原生会话行
		* 都带此属性（tidy-display 的 RailView 也正是镜像它），其 textContent 含整轮正文，
		* needle 命中即取该锚点；多义时取最深者。官方锚点缺席（老宿主）才回退块级正文标签
		* 文本匹配。两条路都不依赖 tidy-display 的 [data-reader-turn]，也不按哈希类名匹配。
		* 回退路径额外排除插件自家子树（dsws_ / role=dialog），绝不停到面板自己身上。
		*/
		function findMessageElement(root, needle) {
			const deepestMatch = (nodes, excludePanel) => {
				let best = null;
				let bestDepth = -1;
				for (const el of nodes) {
					if (!hasLayout(el)) continue;
					const text = el.textContent;
					if (text === null) continue;
					if (excludePanel && el.closest("[class*=\"dsws_\"], [role=\"dialog\"]") !== null) continue;
					if (!normalizeForMatch(text).includes(needle)) continue;
					let depth = 0;
					for (let n = el.parentElement; n !== null; n = n.parentElement) depth += 1;
					if (depth > bestDepth) {
						best = el;
						bestDepth = depth;
					}
				}
				return best;
			};
			const byAnchor = deepestMatch(Array.from(root.querySelectorAll("[data-chat-anchor-key]")), false);
			if (byAnchor !== null) return byAnchor;
			return deepestMatch(Array.from(root.querySelectorAll(MESSAGE_TAGS)), true);
		}
		/** 瞬时高亮：类切换（不写 inline 样式——真机教训：prepend 历史后 React 复用
		* 节点，定时器迟到把旧样式写在不相干元素上）。首次使用时惰性注入样式表。 */
		const FLASH_CLASS = "dss-located-flash";
		let flashCssReady = false;
		function ensureFlashCss(doc) {
			if (flashCssReady) return;
			flashCssReady = true;
			const style = doc.createElement("style");
			style.textContent = `.${FLASH_CLASS}{outline:2px solid var(--dsw-alias-accent,#4a9eff);outline-offset:2px;transition:outline 120ms ease}`;
			doc.head.appendChild(style);
		}
		function flashElement(el) {
			if (el.ownerDocument !== null) ensureFlashCss(el.ownerDocument);
			el.setAttribute("data-dss-located", "1");
			el.classList.add(FLASH_CLASS);
			setTimeout(() => {
				el.classList.remove(FLASH_CLASS);
				el.removeAttribute("data-dss-located");
			}, FLASH_MS);
		}
		let injectedDeps = {};
		/** 接线点：client apply 调一次；未接线时定位退化为 v3 纯 DOM 巡逻。 */
		function configureLocator(deps) {
			injectedDeps = deps;
		}
		/** 已加载回合数（官方消息轨锚点 [data-chat-anchor-key] 计数，不依赖 tidy-display）。 */
		function countLoadedTurns(root) {
			try {
				return root.querySelectorAll("[data-chat-anchor-key]").length;
			} catch {
				return 0;
			}
		}
		/**
		* 点击豁免探测：拉表面行→选 needle→单次 findMessageElement 判目标行是否已在 DOM。
		* 不滚动、不翻页；命中=true（用户已翻到过，算激活，可直接跳）。任何异常返回 false。
		*/
		async function probeHitInDom(hit, env = {}) {
			const doc = env.doc ?? (typeof document === "undefined" ? void 0 : document);
			if (doc === void 0) return false;
			try {
				const needle = resolveNeedle((await fetchLocateRows(hit.sessionId)).find((r) => Number(r.seq) === Number(hit.seq)));
				if (needle === null) return false;
				return findMessageElement(doc.body ?? doc, needle) !== null;
			} catch {
				return false;
			}
		}
		/** 目标行是否基本完整落在**其滚动窗口**内由 landedInPort 判定；旧视口函数已废弃。 */
		/**
		* 主管线：拉当前表面行 → 选 needle → 巡逻宿主 DOM 补滚 → 驻留后高亮。
		* fire-and-forget 语义：任何一步不满足都 resolve(false)，从不抛。
		*/
		async function locateSearchHit(hit, env = {}) {
			const doc = env.doc ?? (typeof document === "undefined" ? void 0 : document);
			if (doc === void 0) return false;
			const win = env.win ?? doc.defaultView ?? (typeof window === "undefined" ? void 0 : window);
			if (win === void 0) return false;
			const log = env.log ?? ((message) => {
				console.debug("[dsh-session-steward] " + message);
			});
			try {
				const rows = await fetchLocateRows(hit.sessionId);
				if (rows.length === 0) {
					log("locate: no rows for session");
					return false;
				}
				const needle = resolveNeedle(rows.find((r) => Number(r.seq) === Number(hit.seq)));
				if (needle === null) {
					log("locate: no locatable row seq=" + String(hit.seq));
					return false;
				}
				const startedAt = Date.now();
				const deep = env.deep === true;
				let budget = env.pageBudget ?? (deep ? 40 : MAX_OLDER_PAGES);
				let deadline = startedAt + (env.timeoutMs ?? LOCATE_TIMEOUT_MS);
				const hardDeadline = startedAt + (deep ? DEEP_HARD_DEADLINE_MS : HARD_DEADLINE_MS);
				let lastScrollAt = 0;
				let userTookOver = false;
				const pullOlder = env.loadOlder ?? injectedDeps.loadOlder;
				let pagesPulled = 0;
				let pullInFlight = false;
				let lastPullAt = 0;
				let turnsBeforePull;
				let pageSizeMeasured = false;
				const USER_EVENTS = [
					"wheel",
					"touchstart",
					"keydown",
					"pointerdown"
				];
				const onUser = () => {
					userTookOver = true;
				};
				return await new Promise((resolve) => {
					const finish = (ok, why) => {
						clearInterval(ticker);
						for (const ev of USER_EVENTS) win.removeEventListener(ev, onUser);
						log(`${why}: seq=${String(hit.seq)} ${hit.sessionId.slice(0, 12)} +${String(Date.now() - startedAt)}ms`);
						resolve(ok);
					};
					for (const ev of USER_EVENTS) win.addEventListener(ev, onUser, {
						passive: true,
						once: true
					});
					const ticker = setInterval(() => {
						if (env.cancel?.cancelled === true) {
							finish(false, "cancelled");
							return;
						}
						if (userTookOver) {
							finish(false, "yield user");
							return;
						}
						if (Date.now() >= deadline) {
							finish(false, `locate timeout (pages=${String(pagesPulled)})`);
							return;
						}
						const el = findMessageElement(doc.body ?? doc, needle);
						if (el === null) {
							if (pullOlder !== void 0 && !pullInFlight && pagesPulled < budget && deadline < hardDeadline && Date.now() - lastPullAt >= TICK_MS * 2) {
								pullInFlight = true;
								lastPullAt = Date.now();
								if (turnsBeforePull === void 0) turnsBeforePull = countLoadedTurns(doc);
								Promise.resolve().then(() => pullOlder()).then((pulled) => {
									if (pulled) {
										pagesPulled += 1;
										env.onProgress?.(pagesPulled, budget);
										if (!pageSizeMeasured && env.pageBudget === void 0 && typeof hit.turnGap === "number" && hit.turnGap > 0 && turnsBeforePull !== void 0) {
											pageSizeMeasured = true;
											const delta = countLoadedTurns(doc) - turnsBeforePull;
											if (delta > 0) budget = Math.min(budget, Math.ceil(hit.turnGap / delta) + 1);
										}
										deadline = Math.min(hardDeadline, Date.now() + 2e3 + (env.timeoutMs ?? LOCATE_TIMEOUT_MS) / 2);
									} else deadline = Math.min(deadline, Date.now());
								}).catch(() => {}).finally(() => {
									pullInFlight = false;
								});
							}
							return;
						}
						if (landedInPort(el)) {
							if (env.forceLand === true || lastScrollAt === 0 || Date.now() - lastScrollAt >= STICK_MS) {
								landRow(el);
								flashElement(el);
								finish(true, "located");
							}
							return;
						}
						if (Date.now() - lastScrollAt >= TICK_MS) {
							landRow(el);
							lastScrollAt = Date.now();
						}
					}, TICK_MS);
				});
			} catch (err) {
				log(`locate error(silent): ${String(err instanceof Error ? err.message : err)}`);
				return false;
			}
		}
		//#endregion
		//#region src/client/locate-hud.ts
		let host = null;
		let labelEl = null;
		let actionsEl = null;
		/** 重建按钮组：每次 show 都按最新 buttons 渲染（本地化与回调保持新鲜）。 */
		function renderButtons(buttons) {
			if (actionsEl === null) return;
			while (actionsEl.firstChild !== null) actionsEl.removeChild(actionsEl.firstChild);
			for (const b of buttons) {
				const btn = document.createElement("button");
				btn.type = "button";
				btn.textContent = b.label;
				btn.style.cssText = [
					"flex:none",
					"font:inherit",
					"font-size:12px",
					"cursor:pointer",
					"border-radius:7px",
					"padding:3px 10px",
					"color:var(--dsw-alias-label-primary, inherit)",
					b.primary === true ? "border:1px solid transparent;background:var(--dsw-alias-state-business-primary, rgba(76,110,245,.9))" : "border:1px solid var(--dsw-alias-border-l2, currentColor);background:transparent"
				].join(";");
				btn.addEventListener("click", () => {
					b.onClick();
				});
				actionsEl.appendChild(btn);
			}
		}
		/** 显示（或更新）浮窗。buttons 即当前全部动作，重复 show 只替换不重建。 */
		function showLocateHud(text, buttons) {
			if (typeof document === "undefined") return;
			if (host !== null && document.body.contains(host)) {
				if (labelEl !== null) labelEl.textContent = text;
				renderButtons(buttons);
				return;
			}
			host = document.createElement("div");
			host.setAttribute("role", "status");
			host.setAttribute("aria-live", "polite");
			host.style.cssText = [
				"position:fixed",
				"left:50%",
				"bottom:28px",
				"transform:translateX(-50%)",
				"z-index:2147483000",
				"display:flex",
				"align-items:center",
				"gap:10px",
				"padding:8px 12px",
				"border-radius:10px",
				"border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.35))",
				"background:var(--dsw-specific-tip, rgba(127,127,127,.12))",
				"backdrop-filter:blur(8px)",
				"color:var(--dsw-alias-label-primary, inherit)",
				"font-size:13px",
				"line-height:18px",
				"max-width:80vw",
				"box-shadow:var(--dsw-shadow-lv3, 0 6px 24px rgba(0,0,0,.16))"
			].join(";");
			labelEl = document.createElement("span");
			labelEl.textContent = text;
			actionsEl = document.createElement("div");
			actionsEl.style.cssText = [
				"display:flex",
				"align-items:center",
				"gap:6px",
				"flex:none"
			].join(";");
			host.appendChild(labelEl);
			host.appendChild(actionsEl);
			document.body.appendChild(host);
			renderButtons(buttons);
		}
		/** 仅更新文案（浮窗不在则忽略——落定后迟到的 onProgress 不该把它唤回）。 */
		function updateLocateHud(text) {
			if (host !== null && document.body.contains(host) && labelEl !== null) labelEl.textContent = text;
		}
		/** 移除浮窗。幂等。只由用户动作（取消/跳转/关闭）或新一次 show 之前的清理触发。 */
		function hideLocateHud() {
			if (host !== null && host.parentNode !== null) host.parentNode.removeChild(host);
			host = null;
			labelEl = null;
			actionsEl = null;
		}
		//#endregion
		//#region src/client/highlight.ts
		function splitHighlights(snippet, highlights) {
			const text = typeof snippet === "string" ? snippet : "";
			if (text === "") return [];
			if (!Array.isArray(highlights) || highlights.length === 0) return [{
				text,
				mark: false
			}];
			const spans = highlights.filter((s) => typeof s === "object" && s !== null && typeof s.start === "number" && Number.isFinite(s.start) && typeof s.end === "number" && Number.isFinite(s.end)).map((s) => ({
				start: Math.max(0, Math.min(text.length, Math.floor(s.start))),
				end: Math.max(0, Math.min(text.length, Math.floor(s.end)))
			})).filter((s) => s.end > s.start).sort((a, b) => a.start - b.start || a.end - b.end);
			if (spans.length === 0) return [{
				text,
				mark: false
			}];
			const merged = [];
			for (const span of spans) {
				const last = merged[merged.length - 1];
				if (last !== void 0 && span.start <= last.end) last.end = Math.max(last.end, span.end);
				else merged.push({ ...span });
			}
			const pieces = [];
			let cursor = 0;
			for (const span of merged) {
				if (span.start > cursor) pieces.push({
					text: text.slice(cursor, span.start),
					mark: false
				});
				pieces.push({
					text: text.slice(span.start, span.end),
					mark: true
				});
				cursor = span.end;
			}
			if (cursor < text.length) pieces.push({
				text: text.slice(cursor),
				mark: false
			});
			return pieces;
		}
		//#endregion
		//#region src/client/query-history.ts
		/**
		* 搜索现场快照（「保留搜索历史」开关的数据层）。
		*
		* 为什么单独成文件
		* ----------------
		* 本仓的测试跑不了 React 渲染路径（见 `tests/client-store.test.mjs` 的说明：
		* 客户端只用 vm + stub 验注册面）。把快照的读写、校验、越界收敛抽成**纯函数**，
		* 是这块唯一能被真用例覆盖的办法——和 `platform.ts` 同一个模式。
		*
		* 语义边界
		* --------
		* 只存**检索意图**：关键词、检索域、类型筛选、日期范围、面板模式、列表滚动位置。
		* 不存**进行中的动作**（冷数据确认卡 `pendingCold`、深回溯进度 `deepProgress`、
		* 定位巡逻态 `locateStatus`）——恢复它们会把用户拖回一个半截的确认框，比丢失更糟。
		*
		* 本插件没有分页：内容检索固定 `limit:50`、渲染 `slice(0,200)`、靠 `overflow-y:auto`
		* 滚动。所以「翻到上次点的地方」对应的是 `scrollTop`，不是页码。
		*/
		/** localStorage 键。与 `dsh-search-index.sortBy` / `.groupMode` 同一命名族。 */
		const QUERY_HISTORY_KEY = "dsh-search-index.queryHistory";
		/**
		* 取默认存储。
		*
		* 隐私模式 / SSR / 沙箱 iframe 下 `window` 或 `localStorage` 可能不存在，
		* 或访问即抛——这里全部收敛成 `undefined`，让调用方退化为「不记忆」而不是崩掉面板。
		*/
		function defaultStorage() {
			try {
				const candidate = globalThis.localStorage;
				if (candidate === void 0 || candidate === null) return void 0;
				if (typeof candidate.getItem !== "function" || typeof candidate.setItem !== "function") return void 0;
				return candidate;
			} catch {
				return;
			}
		}
		/** 快照里的字符串字段：非字符串一律当空串（中性值），不抛错。 */
		function asText(value) {
			return typeof value === "string" ? value : "";
		}
		/**
		* 清除快照。
		*
		* 开关关闭、快照过期、快照损坏三条路径都要调它——留着陈旧数据的后果是：
		* 用户关掉开关又打开，会恢复一个「关开关之前」的旧现场，语义错乱。
		*
		* @param storage - 注入的存储面；缺省取 `localStorage`。
		*/
		function clearSnapshot(storage) {
			const target = storage ?? defaultStorage();
			if (target === void 0) return;
			try {
				target.removeItem(QUERY_HISTORY_KEY);
			} catch {}
		}
		/**
		* 读一份有效快照。
		*
		* 五道校验，任一不过都视为「没有快照」并顺手清掉：
		* 1. 存储不可用；
		* 2. 没有这个键；
		* 3. JSON 解析失败；
		* 4. 不是对象 / 版本号不是 {@link QUERY_HISTORY_VERSION}；
		* 5. 超过 {@link QUERY_HISTORY_TTL_MS}。
		*
		* @param now - 当前时刻（epoch ms），注入以便测 TTL；缺省 `Date.now()`。
		* @param storage - 注入的存储面；缺省取 `localStorage`。
		* @returns 有效快照，或 `null`。
		*/
		function readSnapshot(now, storage) {
			const target = storage ?? defaultStorage();
			if (target === void 0) return null;
			let raw = null;
			try {
				raw = target.getItem(QUERY_HISTORY_KEY);
			} catch {
				return null;
			}
			if (raw === null || raw === "") return null;
			let parsed;
			try {
				parsed = JSON.parse(raw);
			} catch {
				clearSnapshot(target);
				return null;
			}
			if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
				clearSnapshot(target);
				return null;
			}
			const doc = parsed;
			if (doc["v"] !== 1) {
				clearSnapshot(target);
				return null;
			}
			const at = typeof doc["at"] === "number" && Number.isFinite(doc["at"]) ? doc["at"] : 0;
			if (at <= 0 || (now ?? Date.now()) - at > 432e5) {
				clearSnapshot(target);
				return null;
			}
			const mode = doc["mode"] === "content" ? "content" : "title";
			const scrollRaw = doc["scrollTop"];
			const scrollTop = typeof scrollRaw === "number" && Number.isFinite(scrollRaw) && scrollRaw > 0 ? scrollRaw : 0;
			return {
				v: 1,
				at,
				mode,
				query: asText(doc["query"]),
				contentType: asText(doc["contentType"]),
				archivedFilter: asText(doc["archivedFilter"]),
				dateFrom: asText(doc["dateFrom"]),
				dateTo: asText(doc["dateTo"]),
				scrollTop
			};
		}
		/**
		* 写一份快照。
		*
		* `at` 由本函数盖戳（调用方不必关心时钟）；`v` 强制为当前版本。
		* 存储抛异常时静默——记忆是锦上添花，不能因为它让面板挂掉。
		*
		* @param snapshot - 待写的现场（`v` / `at` 会被覆盖）。
		* @param storage - 注入的存储面；缺省取 `localStorage`。
		*/
		function writeSnapshot(snapshot, storage) {
			const target = storage ?? defaultStorage();
			if (target === void 0) return;
			const doc = {
				...snapshot,
				v: 1,
				at: Date.now()
			};
			try {
				target.setItem(QUERY_HISTORY_KEY, JSON.stringify(doc));
			} catch {}
		}
		/**
		* 把目标滚动位置收敛到合法区间。
		*
		* 为什么需要：快照存下之后，用户可能删过会话（`session-history-purge` 会把行
		* 从列表里摸掉），行数变少后原 `scrollTop` 会超出新的 `scrollHeight`。浏览器
		* 自己会夹住，但不同引擎行为不完全一致，显式收敛更稳。
		*
		* @param top - 期望的滚动位置。
		* @param scrollHeight - 列表内容总高。
		* @param clientHeight - 列表可视高。
		* @returns `[0, scrollHeight - clientHeight]` 内的值。
		*/
		function clampScroll(top, scrollHeight, clientHeight) {
			if (!Number.isFinite(top) || top <= 0) return 0;
			const max = scrollHeight - clientHeight;
			if (!Number.isFinite(max) || max <= 0) return 0;
			return Math.min(top, max);
		}
		//#endregion
		//#region src/client/title-filter.ts
		/** 查询侧可能带的 `session-` / `session_` 前缀（剥一次得到裸 UUID / 短名）。 */
		const SESSION_PREFIX$1 = /^session[-_]/u;
		/**
		* 判定一行是否命中标题模式的**文本**条件（归档域与日期区间由调用方串联）。
		* @param item - 语料行（只读 title / cwd / sessionId）。
		* @param normalized - 查询串，大小写任意；空串视为全部命中。
		* @returns 标题、cwd 或 sessionId 任一命中即为 true。
		*/
		function matchesSessionText(item, normalized) {
			const needle = normalized.trim().toLowerCase();
			if (needle === "") return true;
			const bare = needle.replace(SESSION_PREFIX$1, "");
			const id = item.sessionId.toLowerCase();
			return item.title.toLowerCase().includes(needle) || item.cwd.toLowerCase().includes(needle) || id.includes(needle) || bare !== "" && id.includes(bare);
		}
		/**
		* 对标题语料做本地筛选。
		* @param sessions - `list-sessions` 返回的语料行。
		* @param input - 归档域、关键词与日期边界。
		* @returns 同时满足三个条件的新数组（不改原数组）。
		*/
		function filterTitleRows(sessions, input) {
			const { normalized, archivedFilter, dateRange } = input;
			return sessions.filter((item) => {
				if (archivedFilter === "active" && item.archived === true) return false;
				if (archivedFilter === "archived" && item.archived !== true) return false;
				if (dateRange.from !== void 0 && item.updatedAt < dateRange.from) return false;
				if (dateRange.to !== void 0 && item.updatedAt >= dateRange.to) return false;
				return matchesSessionText(item, normalized);
			});
		}
		//#endregion
		//#region src/client/session-identity.ts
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
		const SESSION_PREFIX = /^session[-_]/u;
		/** 行内展示的会话 UUID：去掉 session- 前缀；空串原样返回。 */
		function sessionUuid(sessionId) {
			const id = sessionId.trim();
			if (id === "") return "";
			return id.replace(SESSION_PREFIX, "");
		}
		/** 行内展示的当前标题：列表标题优先，命中标题兜底，空则未命名文案。 */
		function currentSessionTitle(sessionId, hitTitle, titles, untitled) {
			const listed = titles?.get(sessionId);
			const title = (listed !== void 0 && listed.trim() !== "" ? listed : hitTitle ?? "").trim();
			return title === "" ? untitled : title;
		}
		//#endregion
		//#region src/client/platform.ts
		/**
		* Resolve the running platform string, three tiers deep.
		*
		* 1. UA-CH (`navigator.userAgentData.platform`) — modern and precise.
		* 2. `navigator.platform` — broadly available, deprecated, and empty in some
		*    privacy modes.
		* 3. The UA string — last resort, still non-empty in practice.
		*
		* @param nav - the navigator to read; `undefined` is allowed (non-DOM host).
		* @returns a lower-cased platform string, or `''` when nothing could be read.
		*/
		function detectPlatform(nav) {
			const chPlatform = nav?.userAgentData?.platform;
			if (typeof chPlatform === "string" && chPlatform !== "") return chPlatform.toLowerCase();
			const legacy = nav?.platform;
			if (typeof legacy === "string" && legacy !== "") return legacy.toLowerCase();
			const agent = nav?.userAgent;
			if (typeof agent === "string" && agent !== "") return agent.toLowerCase();
			return "";
		}
		/**
		* Derive the label vocabulary from a platform string.
		*
		* An unrecognised platform — an empty string, or a UA that names neither
		* system — takes the non-Mac vocabulary on purpose: `Ctrl` is legible to
		* everyone, while `⌘` is opaque to anyone who has never used a Mac.
		*
		* @param platform - the string produced by {@link detectPlatform}.
		* @returns the label vocabulary for that platform.
		*/
		function platformLabels(platform) {
			const isMac = /mac|iphone|ipad|ipod/u.test(platform);
			const isWindows = /win/u.test(platform);
			const modLabel = isMac ? "⌘" : "Ctrl";
			return {
				platform,
				isMac,
				isWindows,
				modLabel,
				altLabel: isMac ? "⌥" : "Alt",
				shiftLabel: isMac ? "⇧" : "Shift",
				enterLabel: "↵",
				escLabel: isMac ? "esc" : "Esc",
				invokeLabel: isMac ? `${modLabel}K` : `${modLabel} K`
			};
		}
		/** Read `globalThis.navigator` without assuming a DOM (or a DOM lib). */
		function currentNavigator() {
			const candidate = globalThis.navigator;
			if (candidate === null || typeof candidate !== "object") return void 0;
			return candidate;
		}
		/** The labels for the platform this bundle is running on. */
		const LABELS = platformLabels(detectPlatform(currentNavigator()));
		/**
		* Whether a keydown event is the invoke chord advertised by
		* {@link PlatformLabels.invokeLabel}.
		*
		* The hint and the binding have to agree: a footer promising `⌘K` while the
		* handler matches `Ctrl+K` is worse than showing no hint at all. Both sides
		* call this, so neither can be changed alone. Requiring the other modifier to
		* be *absent* keeps the two chords distinct instead of letting either one
		* satisfy both platforms.
		*
		* @param event - the keydown payload.
		* @param isMac - the running platform's macOS-ness, from {@link LABELS}.
		* @returns `true` when the event is the invoke chord.
		*/
		function isInvokeChord(event, isMac) {
			if (event.key !== "k" && event.key !== "K") return false;
			if (event.altKey || event.shiftKey) return false;
			return isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
		}
		//#endregion
		//#region src/client/panel.tsx
		/**
		* Search panel (0.4 line): title rows and content hits both come from the
		* host route, which in turn reads official sessionQuery / sessionSearch.
		*/
		const CONTENT_TYPE_CHIPS = [
			{
				id: "all",
				labelKey: "filter.all"
			},
			{
				id: "user",
				labelKey: "filter.user"
			},
			{
				id: "reply",
				labelKey: "filter.reply"
			},
			{
				id: "tool",
				labelKey: "filter.tool"
			}
		];
		const ARCHIVED_CHIPS = [
			{
				id: "all",
				labelKey: "domain.all"
			},
			{
				id: "active",
				labelKey: "domain.active"
			},
			{
				id: "archived",
				labelKey: "domain.archived"
			}
		];
		/** Field label keys for official match fields (and legacy event type names). */
		const FIELD_LABEL_KEYS = {
			prompt: "type.user/message",
			"user/message": "type.user/message",
			response: "type.assistant/message",
			"assistant/message": "type.assistant/message",
			"tool-call": "type.tool/call",
			"tool/call": "type.tool/call",
			"tool-result": "type.tool/result",
			"tool/result": "type.tool/result"
		};
		const KEY_SEP = String.fromCharCode(0);
		/** Identity of one content-search request from every input that changes results. */
		function contentRequestKey(normalized, contentType, archivedFilter, dateRange) {
			return normalized + KEY_SEP + contentType + KEY_SEP + archivedFilter + KEY_SEP + dateRange.from + KEY_SEP + dateRange.to;
		}
		/** Last panel mode used this web session (mode memory, not persisted). */
		let lastPanelMode = "title";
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
`;
		/** Inject the plugin stylesheet once per activation (removed on disposal). */
		function injectStyles() {
			if (typeof document === "undefined") return () => {};
			if (document.querySelector("style[data-plugin-css=\"dsw-session-search-toggle/styles\"]") !== null) return () => {};
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-search-index";
			tag.dataset.pluginCss = "dsw-session-search-toggle/styles";
			tag.textContent = CSS;
			document.head.appendChild(tag);
			return () => {
				if (tag.parentNode !== null) tag.parentNode.removeChild(tag);
			};
		}
		/** ------------------------------------------------------------------ view */
		/** The floating search panel. */
		function SwitchPanel({ t, onClose, open, variant = "dialog", scope }) {
			const remember = useRememberQuery(scope);
			const bootedRef = (0, react.useRef)(false);
			const bootRef = (0, react.useRef)(null);
			if (!bootedRef.current) {
				bootedRef.current = true;
				bootRef.current = remember ? readSnapshot() : null;
				if (!remember) clearSnapshot();
			}
			const boot = bootRef.current;
			const [mode, setModeState] = (0, react.useState)(boot?.mode ?? lastPanelMode);
			const setMode = (next) => {
				lastPanelMode = next;
				setModeState(next);
			};
			const [query, setQuery] = (0, react.useState)(boot?.query ?? "");
			const [contentType, setContentType] = (0, react.useState)(boot?.contentType ?? "all");
			const [archivedFilter, setArchivedFilter] = (0, react.useState)(boot?.archivedFilter ?? "all");
			const [dateFrom, setDateFrom] = (0, react.useState)(boot?.dateFrom ?? "");
			const [dateTo, setDateTo] = (0, react.useState)(boot?.dateTo ?? "");
			const [locateStatus, setLocateStatus] = (0, react.useState)({});
			const [pendingCold, setPendingCold] = (0, react.useState)(null);
			const [deepProgress, setDeepProgress] = (0, react.useState)(null);
			const cancelRef = (0, react.useRef)({ cancelled: false });
			const [coldNote, setColdNote] = (0, react.useState)(null);
			const [frozenView, setFrozenView] = (0, react.useState)(null);
			const [sessions, setSessions] = (0, react.useState)(null);
			const [sessionsError, setSessionsError] = (0, react.useState)(null);
			const [content, setContent] = (0, react.useState)({
				query: "",
				status: "idle",
				items: []
			});
			const inputRef = (0, react.useRef)(null);
			const listRef = (0, react.useRef)(null);
			const scrollRef = (0, react.useRef)(boot?.scrollTop ?? 0);
			const restoreRef = (0, react.useRef)(boot !== null && boot.scrollTop > 0 ? boot.scrollTop : null);
			const latestRef = (0, react.useRef)({
				mode,
				query,
				contentType,
				archivedFilter,
				dateFrom,
				dateTo
			});
			latestRef.current = {
				mode,
				query,
				contentType,
				archivedFilter,
				dateFrom,
				dateTo
			};
			(0, react.useEffect)(() => {
				if (!remember) return void 0;
				const timer = window.setTimeout(() => {
					const cur = latestRef.current;
					writeSnapshot({
						mode: cur.mode,
						query: cur.query,
						contentType: cur.contentType,
						archivedFilter: cur.archivedFilter,
						dateFrom: cur.dateFrom,
						dateTo: cur.dateTo,
						scrollTop: scrollRef.current
					});
				}, 300);
				return () => {
					window.clearTimeout(timer);
				};
			}, [
				remember,
				mode,
				query,
				contentType,
				archivedFilter,
				dateFrom,
				dateTo
			]);
			(0, react.useEffect)(() => {
				if (!remember) return void 0;
				return () => {
					const cur = latestRef.current;
					writeSnapshot({
						mode: cur.mode,
						query: cur.query,
						contentType: cur.contentType,
						archivedFilter: cur.archivedFilter,
						dateFrom: cur.dateFrom,
						dateTo: cur.dateTo,
						scrollTop: scrollRef.current
					});
				};
			}, [remember]);
			const normalized = query.trim().toLowerCase();
			(0, react.useEffect)(() => {
				if (sessions !== null) return;
				let cancelled = false;
				callHost("list-sessions", {}).then((res) => {
					if (cancelled) return;
					if (res.ok) {
						setSessions(res.items);
						setSessionsError(null);
					} else setSessionsError(res.error ?? translate(t, "panel.sessionsError.bare"));
				});
				return () => {
					cancelled = true;
				};
			}, [sessions]);
			(0, react.useEffect)(() => {
				if (mode !== "content" || normalized === "") {
					if (mode !== "content") setContent({
						query: normalized,
						status: "idle",
						items: []
					});
					return;
				}
				let cancelled = false;
				const requestType = contentType;
				const requestKey = contentRequestKey(normalized, requestType, archivedFilter, {
					from: dateFrom,
					to: dateTo
				});
				setContent((prev) => ({
					query: requestKey,
					status: "loading",
					items: prev.query === requestKey ? prev.items : []
				}));
				const timer = window.setTimeout(() => {
					callHost("content-search", {
						query: normalized,
						limit: 50,
						types: requestType === "all" ? void 0 : [requestType],
						archived: archivedFilter,
						from: dateFrom === "" ? void 0 : dateFrom,
						to: dateTo === "" ? void 0 : dateTo
					}).then((res) => {
						if (cancelled) return;
						setContent({
							query: requestKey,
							status: res.ok ? "ready" : "error",
							items: res.ok ? res.items : [],
							error: res.ok ? void 0 : res.error ?? translate(t, "panel.searchFailed"),
							code: res.ok ? res.code : res.code,
							detail: res.ok ? void 0 : res.detail,
							complete: res.ok ? res.complete : void 0
						});
					});
				}, 250);
				return () => {
					cancelled = true;
					window.clearTimeout(timer);
				};
			}, [
				mode,
				normalized,
				contentType,
				archivedFilter,
				dateFrom,
				dateTo
			]);
			(0, react.useEffect)(() => {
				inputRef.current?.focus();
			}, []);
			(0, react.useEffect)(() => {
				const onKey = (e) => {
					if (e.key === "Escape") onClose();
				};
				document.addEventListener("keydown", onKey);
				return () => {
					document.removeEventListener("keydown", onKey);
				};
			}, [onClose]);
			const dateRangeMs = (0, react.useMemo)(() => {
				const parse = (value, nextDay) => {
					if (value === "") return void 0;
					const [year, month, day] = value.split("-").map(Number);
					if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return void 0;
					const date = new Date(year, month - 1, day);
					if (nextDay) date.setDate(date.getDate() + 1);
					return date.getTime();
				};
				const from = parse(dateFrom, false);
				const to = parse(dateTo, true);
				return {
					...from === void 0 ? {} : { from },
					...to === void 0 ? {} : { to }
				};
			}, [dateFrom, dateTo]);
			const titleRows = (0, react.useMemo)(() => sessions === null ? [] : filterTitleRows(sessions, {
				normalized,
				archivedFilter,
				dateRange: dateRangeMs
			}), [
				sessions,
				normalized,
				archivedFilter,
				dateRangeMs
			]);
			/** list-sessions 的当前标题（权威）；内容命中自带的 title 只作兜底。 */
			const titleById = (0, react.useMemo)(() => new Map((sessions ?? []).map((s) => [s.sessionId, s.title])), [sessions]);
			const runPlainLocate = (hit, hitKey) => {
				setLocateStatus((s) => ({
					...s,
					[hitKey]: "pending"
				}));
				locateSearchHit(hit).then((ok) => {
					setLocateStatus((s) => ({
						...s,
						[hitKey]: ok ? "ok" : "fail"
					}));
				});
			};
			const runDeepLocate = (hit, hitKey) => {
				cancelRef.current = { cancelled: false };
				setDeepProgress({
					key: hitKey,
					pulled: 0,
					budget: 1
				});
				setLocateStatus((s) => ({
					...s,
					[hitKey]: "pending"
				}));
				const hudText = (pulled, budget) => translate(t, "hud.progress", {
					pulled,
					budget
				});
				const cancelBtn = () => ({
					label: translate(t, "cold.confirm.cancel"),
					onClick: () => {
						cancelRef.current.cancelled = true;
						hideLocateHud();
						setDeepProgress(null);
						setLocateStatus((s) => ({
							...s,
							[hitKey]: "fail"
						}));
					}
				});
				let initialBudget = 40;
				let lastBudget = 40;
				let budgetSeen = false;
				const MAX_RETRY = 2;
				const enterBacktrack = (pageBudget, attempt = 0) => {
					showLocateHud(hudText(0, pageBudget ?? initialBudget), [cancelBtn()]);
					locateSearchHit(hit, {
						deep: true,
						pageBudget,
						onProgress: (pulled, budget) => {
							if (!budgetSeen) {
								budgetSeen = true;
								initialBudget = budget;
							}
							lastBudget = Math.max(lastBudget, budget);
							setDeepProgress({
								key: hitKey,
								pulled,
								budget
							});
							updateLocateHud(hudText(pulled, budget));
						},
						cancel: cancelRef.current
					}).then((ok) => {
						setLocateStatus((s) => ({
							...s,
							[hitKey]: ok ? "ok" : "fail"
						}));
						setDeepProgress(null);
						if (ok) {
							showLocateHud(translate(t, "hud.done"), [{
								label: translate(t, "hud.jump"),
								primary: true,
								onClick: () => {
									hideLocateHud();
									locateSearchHit(hit, { forceLand: true });
								}
							}, cancelBtn()]);
							return;
						}
						const buttons = [];
						if (attempt < MAX_RETRY) buttons.push({
							label: translate(t, "hud.retry"),
							primary: true,
							onClick: () => {
								enterBacktrack(Math.min(40, lastBudget + initialBudget), attempt + 1);
							}
						});
						buttons.push({
							label: translate(t, "hud.close"),
							onClick: () => {
								hideLocateHud();
							}
						});
						showLocateHud(translate(t, "hud.fail"), buttons);
					});
				};
				enterBacktrack();
			};
			const applyWarm = (hit, info) => ({
				...hit,
				...info.onSurface === void 0 ? {} : { onSurface: info.onSurface },
				...info.turn === void 0 ? {} : { turn: info.turn },
				...info.turnGap === void 0 ? {} : { turnGap: info.turnGap }
			});
			const handleHitClick = (hit) => {
				const hitKey = hit.sessionId + ":" + hit.seq;
				setColdNote(null);
				setFrozenView(null);
				const proceed = (target) => {
					const cls = classifyHit(target);
					if (cls === "frozen") {
						setFrozenView({
							key: hitKey,
							hit: target,
							loading: true
						});
						fetchHitOriginal(target.sessionId, target.seq).then((res) => {
							setFrozenView((prev) => {
								if (prev === null || prev.key !== hitKey) return prev;
								if (!res.ok || res.item === void 0) return {
									...prev,
									loading: false,
									error: res.error ?? ""
								};
								return {
									...prev,
									loading: false,
									text: res.item.text,
									...res.item.replacedBy === void 0 ? {} : { replacedBy: res.item.replacedBy }
								};
							});
						});
						return;
					}
					if (cls === "cold") {
						(async () => {
							if (await probeHitInDom(target)) {
								open(target.sessionId);
								runPlainLocate(target, hitKey);
								return;
							}
							setPendingCold({
								hit: target,
								gap: typeof target.turnGap === "number" ? target.turnGap : 0
							});
						})();
						return;
					}
					if (cls === "too-cold") {
						setColdNote(translate(t, "toocold.hint"));
						return;
					}
					open(target.sessionId);
					runPlainLocate(target, hitKey);
				};
				if (hit.turnGap === void 0 && hit.onSurface === void 0) {
					prewarmHits([{
						sessionId: hit.sessionId,
						seq: hit.seq
					}]).then((warm) => {
						const info = warm.get(hitKey);
						if (info === void 0) {
							proceed(hit);
							return;
						}
						const merged = applyWarm(hit, info);
						setContent((prev) => prev.items.some((item) => item.sessionId === hit.sessionId && item.seq === hit.seq) ? {
							...prev,
							items: prev.items.map((item) => item.sessionId === hit.sessionId && item.seq === hit.seq ? applyWarm(item, info) : item)
						} : prev);
						proceed(merged);
					});
					return;
				}
				proceed(hit);
			};
			const jumpToReplacement = (view) => {
				const replacedBy = view.replacedBy;
				if (replacedBy === void 0) return;
				fetchLocateRows(view.hit.sessionId).then((rows) => {
					const target = replacementJumpTarget(view.hit, replacedBy, rows);
					if (target === void 0) {
						setColdNote(translate(t, "frozen.original.noRow"));
						return;
					}
					setFrozenView(null);
					const cls = classifyHit(target);
					if (cls === "cold") {
						(async () => {
							if (await probeHitInDom(target)) {
								open(target.sessionId);
								runPlainLocate(target, view.key);
								return;
							}
							setPendingCold({
								hit: target,
								gap: typeof target.turnGap === "number" ? target.turnGap : 0
							});
						})();
						return;
					}
					if (cls === "too-cold") {
						setColdNote(translate(t, "toocold.hint"));
						return;
					}
					open(target.sessionId);
					runPlainLocate(target, view.key);
				});
			};
			const children = [];
			if (coldNote !== null) children.push((0, react.createElement)("div", {
				key: "coldnote",
				className: "dsws_status"
			}, coldNote));
			if (frozenView !== null) {
				const view = frozenView;
				children.push((0, react.createElement)("div", {
					key: "frozenview",
					className: "dsws_status",
					style: {
						display: "flex",
						flexDirection: "column",
						alignItems: "stretch",
						gap: "8px",
						padding: "8px",
						border: "1px solid var(--dsw-alias-border-default, #444)",
						borderRadius: "6px"
					}
				}, [
					(0, react.createElement)("span", { key: "hint" }, translate(t, "frozen.original.hint")),
					...view.loading ? [(0, react.createElement)("span", { key: "loading" }, translate(t, "frozen.original.loading"))] : view.text !== void 0 ? [(0, react.createElement)("pre", {
						key: "text",
						style: {
							whiteSpace: "pre-wrap",
							wordBreak: "break-word",
							margin: "0",
							maxHeight: "240px",
							overflow: "auto"
						}
					}, view.text)] : [(0, react.createElement)("span", { key: "err" }, translate(t, "frozen.original.error", { error: view.error ?? "" }))],
					...view.replacedBy === void 0 || view.loading ? [] : [(0, react.createElement)("button", {
						key: "jump",
						type: "button",
						className: "dsws_actBtn",
						onClick: () => {
							jumpToReplacement(view);
						}
					}, translate(t, "frozen.original.jump"))]
				]));
			}
			if (pendingCold !== null) {
				const pk = pendingCold.hit.sessionId + ":" + pendingCold.hit.seq;
				const pages = Math.max(1, Math.ceil(pendingCold.gap / 40));
				children.push((0, react.createElement)("div", {
					key: "coldconfirm",
					className: "dsws_status",
					style: {
						display: "flex",
						flexWrap: "wrap",
						alignItems: "center",
						gap: "8px",
						padding: "8px",
						border: "1px solid var(--dsw-alias-border-default, #444)",
						borderRadius: "6px"
					}
				}, [
					(0, react.createElement)("span", { key: "msg" }, translate(t, "cold.confirm.body", {
						gap: pendingCold.gap,
						pages
					})),
					(0, react.createElement)("button", {
						key: "ok",
						type: "button",
						className: "dsws_actBtn",
						onClick: () => {
							const hit = pendingCold.hit;
							setPendingCold(null);
							open(hit.sessionId);
							runDeepLocate(hit, pk);
						}
					}, translate(t, "cold.confirm.ok")),
					(0, react.createElement)("button", {
						key: "cancel",
						type: "button",
						className: "dsws_actBtn",
						onClick: () => {
							setPendingCold(null);
						}
					}, translate(t, "cold.confirm.cancel"))
				]));
			}
			if (sessionsError !== null) children.push((0, react.createElement)("div", {
				key: "err",
				className: "dsws_error"
			}, translate(t, "panel.sessionsError", { error: sessionsError })));
			const activeRequestKey = contentRequestKey(normalized, contentType, archivedFilter, {
				from: dateFrom,
				to: dateTo
			});
			const activeContent = content.query === activeRequestKey ? content : {
				query: activeRequestKey,
				status: "loading",
				items: []
			};
			const warmItems = activeContent.status === "ready" ? activeContent.items.slice(0, 100) : [];
			const warmKey = warmItems.length === 0 ? "" : activeContent.query + "\0" + warmItems.map((item) => item.sessionId + ":" + item.seq).join(",");
			const warmSigRef = (0, react.useRef)("");
			(0, react.useEffect)(() => {
				if (warmKey === "" || warmSigRef.current === warmKey) return;
				warmSigRef.current = warmKey;
				const queryKey = content.query;
				const refs = warmItems.map((item) => ({
					sessionId: item.sessionId,
					seq: item.seq
				}));
				let cancelled = false;
				prewarmHits(refs).then((warm) => {
					if (cancelled || warm.size === 0) return;
					setContent((prev) => {
						if (prev.query !== queryKey) return prev;
						let changed = false;
						const items = prev.items.map((item) => {
							const info = warm.get(item.sessionId + ":" + item.seq);
							if (info === void 0) return item;
							const next = applyWarm(item, info);
							if (next.onSurface === item.onSurface && next.turn === item.turn && next.turnGap === item.turnGap) return item;
							changed = true;
							return next;
						});
						return changed ? {
							...prev,
							items
						} : prev;
					});
				});
				return () => {
					cancelled = true;
				};
			}, [warmKey]);
			const listReady = mode === "title" ? sessions !== null && titleRows.length > 0 : activeContent.status === "ready" && activeContent.items.length > 0;
			(0, react.useEffect)(() => {
				const target = restoreRef.current;
				if (target === null || target <= 0) return;
				if (!listReady) return;
				const list = listRef.current;
				if (list === null) return;
				list.scrollTop = clampScroll(target, list.scrollHeight, list.clientHeight);
				restoreRef.current = null;
			}, [listReady, mode]);
			const hasRestorable = query !== "" || contentType !== "all" || archivedFilter !== "all" || dateFrom !== "" || dateTo !== "" || restoreRef.current !== null;
			const clearHistory = () => {
				setQuery("");
				setContentType("all");
				setArchivedFilter("all");
				setDateFrom("");
				setDateTo("");
				scrollRef.current = 0;
				restoreRef.current = null;
				clearSnapshot();
				if (listRef.current !== null) listRef.current.scrollTop = 0;
			};
			if (mode === "title") {
				if (sessions === null) children.push((0, react.createElement)("div", {
					key: "loading",
					className: "dsws_status"
				}, translate(t, "panel.loadingSessions")));
				else if (titleRows.length === 0) children.push((0, react.createElement)("div", {
					key: "empty",
					className: "dsws_empty"
				}, normalized === "" ? translate(t, "panel.noSessions") : translate(t, "panel.noMatch")));
				else children.push((0, react.createElement)("ul", {
					key: "list",
					ref: listRef,
					className: "dsws_list",
					role: "listbox",
					"aria-label": translate(t, "panel.titleSearch"),
					onScroll: (e) => {
						scrollRef.current = e.currentTarget.scrollTop;
					}
				}, titleRows.slice(0, 200).map((item) => (0, react.createElement)("li", {
					key: item.sessionId,
					role: "option"
				}, (0, react.createElement)("div", { className: "dsws_rowLine" }, [(0, react.createElement)("button", {
					key: "row",
					type: "button",
					className: "dsws_row",
					onClick: () => {
						open(item.sessionId);
					}
				}, [(0, react.createElement)("span", {
					key: "t",
					className: "dsws_rowTitle"
				}, [
					(0, react.createElement)("span", {
						key: "x",
						className: "dsws_titleText"
					}, currentSessionTitle(item.sessionId, item.title, titleById, translate(t, "panel.untitled"))),
					item.archived === true && (0, react.createElement)("span", {
						key: "arch",
						className: "dsws_tagArch"
					}, translate(t, "tag.archived")),
					(0, react.createElement)("span", {
						key: "tag",
						className: "dsws_tag"
					}, fmtTime(item.updatedAt))
				]), (0, react.createElement)("span", {
					key: "meta",
					className: "dsws_rowMeta"
				}, [(0, react.createElement)("span", {
					key: "uuid",
					className: "dsws_uuid",
					title: item.sessionId
				}, sessionUuid(item.sessionId)), item.cwd !== "" && (0, react.createElement)("span", {
					key: "c",
					className: "dsws_meta"
				}, item.cwd)])])])))));
			} else {
				if (activeContent.status === "loading") children.push((0, react.createElement)("div", {
					key: "loading",
					className: "dsws_status"
				}, translate(t, "panel.loadingContent")));
				else if (activeContent.status === "error") {
					const text = activeContent.code === "archive-unavailable" ? translate(t, "panel.contentErr.archive-unavailable", { error: activeContent.detail ?? activeContent.error ?? "" }) : activeContent.code === "search-unavailable" ? translate(t, "panel.contentErr.search-unavailable", { error: activeContent.detail ?? activeContent.error ?? "" }) : translate(t, "panel.contentError", { error: activeContent.error ?? translate(t, "panel.unknownError") });
					children.push((0, react.createElement)("div", {
						key: "error",
						className: "dsws_error"
					}, text));
				} else if (activeContent.items.length === 0) children.push((0, react.createElement)("div", {
					key: "empty",
					className: "dsws_empty"
				}, normalized === "" ? translate(t, "panel.contentHint") : translate(t, "panel.noContent")));
				else children.push((0, react.createElement)("ul", {
					key: "list",
					ref: listRef,
					className: "dsws_list",
					role: "listbox",
					"aria-label": translate(t, "panel.contentSearch"),
					onScroll: (e) => {
						scrollRef.current = e.currentTarget.scrollTop;
					}
				}, activeContent.items.slice(0, 200).map((item) => (0, react.createElement)("li", {
					key: item.sessionId + ":" + item.seq + ":" + item.type,
					role: "option"
				}, (0, react.createElement)("div", { className: "dsws_rowLine" }, [(0, react.createElement)("button", {
					key: "row",
					type: "button",
					className: "dsws_row",
					onClick: () => handleHitClick(item)
				}, [
					(0, react.createElement)("span", {
						key: "t",
						className: "dsws_rowTitle"
					}, [
						(0, react.createElement)("span", {
							key: "x",
							className: "dsws_titleText"
						}, [currentSessionTitle(item.sessionId, item.title, titleById, translate(t, "panel.untitled")), ...classifyHit(item) === "cold" ? [(0, react.createElement)("span", {
							key: "cold",
							title: translate(t, "cold.badge.hint")
						}, " 🧊")] : classifyHit(item) === "too-cold" ? [(0, react.createElement)("span", {
							key: "cold",
							title: translate(t, "toocold.badge.hint")
						}, " ❄️")] : classifyHit(item) === "frozen" ? [(0, react.createElement)("span", {
							key: "frozen",
							title: translate(t, "frozen.badge.hint")
						}, " ⛔")] : []]),
						(0, react.createElement)("span", {
							key: "tag",
							className: "dsws_tag"
						}, typeLabel(t, item.type)),
						(0, react.createElement)("span", {
							key: "time",
							className: "dsws_tag"
						}, fmtTime(item.updatedAt)),
						...locateStatus[item.sessionId + ":" + item.seq] === void 0 ? [] : [(0, react.createElement)("span", {
							key: "loc",
							className: "dsws_tag",
							title: locateStatus[item.sessionId + ":" + item.seq] === "pending" ? translate(t, "panel.locate.pending") : locateStatus[item.sessionId + ":" + item.seq] === "ok" ? translate(t, "panel.locate.ok") : translate(t, "panel.locate.miss")
						}, locateStatus[item.sessionId + ":" + item.seq] === "pending" ? deepProgress?.key === item.sessionId + ":" + item.seq ? "⏳ " + String(deepProgress.pulled) + "/" + String(deepProgress.budget) : "⏳" : locateStatus[item.sessionId + ":" + item.seq] === "ok" ? "✓" : "✗")]
					]),
					(0, react.createElement)("span", {
						key: "meta",
						className: "dsws_rowMeta"
					}, [(0, react.createElement)("span", {
						key: "uuid",
						className: "dsws_uuid",
						title: item.sessionId
					}, sessionUuid(item.sessionId))]),
					(0, react.createElement)("span", {
						key: "s",
						className: "dsws_snippet"
					}, snippetChildren(t, item))
				])])))));
				if (activeContent.complete === false) children.push((0, react.createElement)("div", {
					key: "incomplete",
					className: "dsws_status"
				}, translate(t, "panel.incomplete")));
			}
			const panelEl = (0, react.createElement)("div", {
				key: "panel",
				className: variant === "page" ? "dsws_trigger dsws_triggerPage" : "dsws_trigger",
				role: variant === "page" ? "region" : "dialog",
				"aria-label": translate(t, "card.title")
			}, [
				(0, react.createElement)("div", {
					key: "tools",
					className: "dsws_toolrow"
				}, [(0, react.createElement)("div", {
					key: "mode",
					className: "dsws_mode",
					role: "group",
					"aria-label": translate(t, "card.defaultMode")
				}, [(0, react.createElement)("button", {
					key: "title",
					type: "button",
					className: "dsws_modeBtn" + (mode === "title" ? " dsws_modeBtnActive" : ""),
					onClick: () => {
						setMode("title");
					}
				}, translate(t, "panel.titleSearch")), (0, react.createElement)("button", {
					key: "content",
					type: "button",
					className: "dsws_modeBtn" + (mode === "content" ? " dsws_modeBtnActive" : ""),
					onClick: () => {
						setMode("content");
					}
				}, translate(t, "panel.contentSearch"))]), (0, react.createElement)("input", {
					key: "search",
					ref: inputRef,
					className: "dsws_search",
					type: "text",
					placeholder: mode === "title" ? translate(t, "panel.searchTitle") : translate(t, "panel.searchContent"),
					value: query,
					onChange: (e) => setQuery(e.target.value)
				})]),
				(0, react.createElement)("div", {
					key: "chips",
					className: "dsws_chips",
					role: "group",
					"aria-label": translate(t, "domain.all")
				}, [
					...ARCHIVED_CHIPS.map((chip) => (0, react.createElement)("button", {
						key: chip.id,
						type: "button",
						className: "dsws_chip" + (archivedFilter === chip.id ? " dsws_chipActive" : ""),
						"aria-pressed": archivedFilter === chip.id,
						onClick: () => {
							setArchivedFilter(chip.id);
						}
					}, translate(t, chip.labelKey))),
					(0, react.createElement)("input", {
						key: "from",
						type: "date",
						className: "dsws_search",
						style: {
							flex: "none",
							width: "128px",
							height: "24px",
							padding: "0 6px",
							fontSize: "12px"
						},
						value: dateFrom,
						title: translate(t, "date.from"),
						onChange: (e) => {
							setDateFrom(e.target.value);
						}
					}),
					(0, react.createElement)("input", {
						key: "to",
						type: "date",
						className: "dsws_search",
						style: {
							flex: "none",
							width: "128px",
							height: "24px",
							padding: "0 6px",
							fontSize: "12px"
						},
						value: dateTo,
						title: translate(t, "date.to"),
						onChange: (e) => {
							setDateTo(e.target.value);
						}
					}),
					...mode === "content" ? CONTENT_TYPE_CHIPS.map((chip) => (0, react.createElement)("button", {
						key: chip.id,
						type: "button",
						className: "dsws_chip" + (contentType === chip.id ? " dsws_chipActive" : ""),
						"aria-pressed": contentType === chip.id,
						onClick: () => {
							setContentType(chip.id);
						}
					}, translate(t, chip.labelKey))) : [],
					remember && hasRestorable ? (0, react.createElement)("button", {
						key: "clearHistory",
						type: "button",
						className: "dsws_chip",
						title: translate(t, "panel.history.clear.hint"),
						onClick: clearHistory
					}, translate(t, "panel.history.clear")) : null
				]),
				children,
				(0, react.createElement)("div", {
					key: "foot",
					className: "dsws_panelFoot"
				}, [
					(0, react.createElement)("span", {
						key: "invoke",
						className: "dsws_footItem"
					}, [(0, react.createElement)("kbd", {
						key: "k",
						className: "dsws_kbd"
					}, LABELS.invokeLabel), translate(t, "panel.footer.invoke")]),
					(0, react.createElement)("span", {
						key: "gap",
						className: "dsws_footGap"
					}),
					(0, react.createElement)("span", {
						key: "close",
						className: "dsws_footItem"
					}, [(0, react.createElement)("kbd", {
						key: "k",
						className: "dsws_kbd"
					}, LABELS.escLabel), translate(t, "panel.footer.close")])
				])
			]);
			if (variant === "page") return panelEl;
			return (0, react_dom.createPortal)((0, react.createElement)("div", { key: "switch-root" }, [(0, react.createElement)("div", {
				key: "backdrop",
				className: "dsws_backdrop",
				onClick: onClose
			}), panelEl]), document.body);
		}
		function snippetChildren(t, item) {
			const pieces = splitHighlights(item.snippet, item.highlights);
			if (pieces.length === 0) return translate(t, "panel.noText");
			return pieces.map((piece, index) => piece.mark ? (0, react.createElement)("mark", {
				key: "h" + index,
				className: "dsws_hl"
			}, piece.text) : piece.text);
		}
		function useEntryEnabled(scope) {
			return (0, react.useSyncExternalStore)((listener) => scope?.subscribe(listener) ?? (() => {}), () => scope?.getSnapshot())?.value?.enabled !== false;
		}
		function useRememberQuery(scope) {
			return (0, react.useSyncExternalStore)((listener) => scope?.subscribe(listener) ?? (() => {}), () => scope?.getSnapshot())?.value?.rememberQuery === true;
		}
		/** The footer entry: one icon button that opens the search panel. */
		function SwitchFooter({ t, wide, open, scope }) {
			const [openPanel, setOpenPanel] = (0, react.useState)(false);
			const enabled = useEntryEnabled(scope);
			(0, react.useEffect)(() => {
				if (!enabled) return void 0;
				const onKey = (event) => {
					if (!isInvokeChord(event, LABELS.isMac)) return;
					event.preventDefault();
					setOpenPanel(true);
				};
				document.addEventListener("keydown", onKey);
				return () => {
					document.removeEventListener("keydown", onKey);
				};
			}, [enabled]);
			if (!enabled) return null;
			return (0, react.createElement)("div", { className: wide ? "dsws_root" : "dsws_root dsws_rootRail" }, [(0, react.createElement)("button", {
				key: "btn",
				type: "button",
				className: wide ? "dsws_button" : "dsws_button dsws_buttonRail",
				title: translate(t, "panel.entry") + "（" + LABELS.invokeLabel + "）",
				"aria-label": translate(t, "panel.entry") + "（" + translate(t, "panel.titleSearch") + " / " + translate(t, "panel.contentSearch") + "，" + LABELS.invokeLabel + "）",
				"aria-expanded": openPanel,
				onClick: () => {
					setOpenPanel(true);
				}
			}, [
				searchIcon(),
				wide && (0, react.createElement)("span", {
					key: "label",
					className: "dsws_buttonLabel"
				}, translate(t, "panel.entry")),
				wide && (0, react.createElement)("kbd", {
					key: "key",
					className: "dsws_kbd"
				}, LABELS.invokeLabel)
			]), openPanel && (0, react.createElement)(SwitchPanel, {
				key: "panel",
				t,
				scope,
				onClose: () => {
					setOpenPanel(false);
				},
				open: (sessionId) => {
					setOpenPanel(false);
					open(sessionId);
				}
			})]);
		}
		/** ------------------------------------------------------------------ helpers */
		function fmtTime(ms) {
			if (!ms || typeof ms !== "number") return "";
			try {
				const d = new Date(ms);
				const now = /* @__PURE__ */ new Date();
				const pad = (n) => String(n).padStart(2, "0");
				const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
				const time = pad(d.getHours()) + ":" + pad(d.getMinutes());
				if (sameDay) return time;
				return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + time;
			} catch {
				return "";
			}
		}
		function typeLabel(t, type) {
			const key = FIELD_LABEL_KEYS[type];
			return key === void 0 ? type : translate(t, key);
		}
		function searchIcon() {
			return (0, react.createElement)("svg", {
				width: 14,
				height: 14,
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": true
			}, (0, react.createElement)("circle", {
				cx: 7,
				cy: 7,
				r: 4.5,
				stroke: "currentColor",
				strokeWidth: 1.75,
				fill: "none"
			}), (0, react.createElement)("path", {
				d: "M10.5 10.5 L14 14",
				stroke: "currentColor",
				strokeWidth: 1.75,
				strokeLinecap: "round"
			}));
		}
		//#endregion
		//#region src/client/index.ts
		/** Services declared to the client plugin loader. */
		const inject = ["slots", "locale"];
		const PANEL_ID = "dsh-search-index";
		const ENTRY_ORDER = 5;
		const PANEL_SEAT = "sidebar.panellist";
		const MAIN_SEAT = "main";
		const GEN_017_SEAT = "sidebar.workspaces.session.menu.item";
		function FooterEntry(props) {
			return (0, react.createElement)(SwitchFooter, {
				wide: props.wide === true,
				open: props.open,
				scope: props.scope
			});
		}
		function SearchPage(props) {
			return (0, react.createElement)(SwitchPanel, {
				variant: "page",
				onClose: props.onClose,
				scope: props.scope,
				open: (sessionId) => {
					props.onClose();
					props.openSession(sessionId);
				}
			});
		}
		function PageHost(props) {
			return SearchPage({
				onClose: props.onClose,
				openSession: props.openSession,
				scope: props.scope
			});
		}
		const FALLBACK_SCOPE = {
			getSnapshot: () => ({ value: void 0 }),
			subscribe: () => () => {}
		};
		/** Client plugin body. */
		function apply(ctx) {
			ctx.effect(() => injectStyles(), "dsh-search-index: stylesheet");
			const locale = ctx.get("locale");
			if (locale !== void 0 && typeof locale.register === "function") {
				ctx.effect(() => locale.register(NS, dictionaries), "dsh-search-index: dictionaries");
				if (typeof locale.bind === "function") bindDefaultSeat(locale.bind(NS));
			}
			const configForms = ctx.get("configForms");
			let bound = FALLBACK_SCOPE;
			try {
				const scope = typeof configForms?.get === "function" ? configForms.get(PANEL_ID) : void 0;
				if (scope !== void 0 && typeof scope.getSnapshot === "function" && typeof scope.subscribe === "function") bound = scope;
			} catch {}
			const slots = ctx.get("slots");
			if (slots === void 0) return;
			const openHit = (sessionId) => {
				openSessionThrough((name) => ctx.get(name), sessionId);
			};
			configureLocator({ loadOlder: async () => {
				const earlier = /^(加载更早|正在加载更早|载入更早|加载历史|Load earlier|Load older|Loading earlier|Loading older)/i;
				const btn = Array.from(document.querySelectorAll("button")).find((b) => earlier.test((b.textContent || "").trim()));
				if (btn !== void 0) {
					if (!btn.disabled) btn.click();
					return true;
				}
				try {
					const conv = ctx.get("conversation");
					if (conv !== void 0 && typeof conv.loadOlder === "function") {
						await conv.loadOlder();
						return true;
					}
				} catch {
					return false;
				}
				return false;
			} });
			const closePage = () => {
				try {
					ctx.get("layout")?.selectPanel?.(null);
				} catch {}
			};
			const openPage = () => {
				try {
					ctx.get("layout")?.selectPanel?.(PANEL_ID);
				} catch {}
			};
			ctx.effect(() => {
				let gen017 = false;
				let mainSeat = false;
				let wired = false;
				let footerOff;
				let pageOff;
				let chordOff;
				const mountPage = () => {
					const row = slots.inject(PANEL_SEAT, () => slots.register({
						name: PANEL_SEAT,
						id: PANEL_ID,
						order: ENTRY_ORDER,
						label: () => translate(locale?.bind?.(NS), "card.title"),
						locale: NS
					}, () => (0, react.createElement)(SearchIcon, {})), "dsh-search-index: sidebar tool row");
					const page = slots.inject(MAIN_SEAT, () => slots.register({
						name: MAIN_SEAT,
						key: PANEL_ID,
						locale: NS
					}, () => (0, react.createElement)(PageHost, {
						onClose: closePage,
						openSession: openHit,
						scope: bound
					})), "dsh-search-index: main page");
					return () => {
						page();
						row();
					};
				};
				const mountFooter = () => slots.inject("sidebar.footer.action", () => slots.register({
					name: "sidebar.footer.action",
					id: PANEL_ID,
					order: ENTRY_ORDER,
					locale: NS
				}, (props) => (0, react.createElement)(FooterEntry, {
					...props,
					scope: bound,
					open: openHit
				})), "dsh-search-index: sidebar footer entry");
				const sync = () => {
					const pageReady = gen017 && mainSeat;
					if (pageReady && pageOff === void 0) {
						if (footerOff !== void 0) {
							const off = footerOff;
							footerOff = void 0;
							off();
						}
						pageOff = mountPage();
						chordOff = bindInvokeChord(() => {
							openPage();
						});
						return;
					}
					if (!pageReady && footerOff === void 0 && pageOff === void 0) footerOff = mountFooter();
				};
				const onSeat = () => {
					if (wired) sync();
				};
				const offGen = slots.inject(GEN_017_SEAT, () => {
					gen017 = true;
					onSeat();
					return () => {
						gen017 = false;
					};
				}, "dsh-search-index: probe 017 seat");
				const offMain = slots.inject(MAIN_SEAT, () => {
					mainSeat = true;
					onSeat();
					return () => {
						mainSeat = false;
					};
				}, "dsh-search-index: probe main seat");
				wired = true;
				sync();
				return () => {
					offGen();
					offMain();
					if (chordOff !== void 0) {
						const off = chordOff;
						chordOff = void 0;
						off();
					}
					if (footerOff !== void 0) {
						const off = footerOff;
						footerOff = void 0;
						off();
					}
					if (pageOff !== void 0) {
						const off = pageOff;
						pageOff = void 0;
						off();
					}
				};
			}, "dsh-search-index: sidebar entry");
		}
		function SearchIcon({ size }) {
			const edge = size ?? 16;
			return (0, react.createElement)("svg", {
				width: edge,
				height: edge,
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": true
			}, (0, react.createElement)("circle", {
				cx: 7,
				cy: 7,
				r: 4.5,
				stroke: "currentColor",
				strokeWidth: 1.75,
				fill: "none"
			}), (0, react.createElement)("path", {
				d: "M10.5 10.5 L14 14",
				stroke: "currentColor",
				strokeWidth: 1.75,
				strokeLinecap: "round"
			}));
		}
		function bindInvokeChord(open) {
			if (typeof document === "undefined") return () => {};
			const onKey = (event) => {
				if (!isInvokeChord(event, LABELS.isMac)) return;
				event.preventDefault();
				open();
			};
			document.addEventListener("keydown", onKey);
			return () => {
				document.removeEventListener("keydown", onKey);
			};
		}
		//#endregion
		exports.SWITCH_SEARCH_LOCALE_NAMESPACE = NS;
		exports.apply = apply;
		exports.inject = inject;
		exports.translate = translate;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map