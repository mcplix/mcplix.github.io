/* ==========================================================================
   MCPLIX Tool Hub — client logic
   - Loads the tool catalog (data/tools.json)
   - Renders cards, filters, pricing table and the connect drawer
   - EN / KO toggle (EN default), persisted in localStorage
   ========================================================================== */
(function () {
  "use strict";

  var DATA_URL = "data/tools.json";
  var STORAGE_KEY = "jth:lang";
  var state = {
    lang: "en",
    filter: "all",
    query: "",
    tools: [],
    meta: null,
    activeTool: null,
    connectTab: "claude",
    compatClient: null,
    lastFocus: null
  };

  /* ---------- Collectible pixel-art icons (32x32 grids rendered at 256px) ---------- */
  var ARCADE_ICONS = {
    "completion-receipt-qa": "assets/icons/completion-receipt-qa.png",
    "roblox-glb-spec-qa": "assets/icons/roblox-glb-spec-qa.png",
    "web-seo-a11y": "assets/icons/web-seo-a11y.png",
    "youtube-hook-analyzer": "assets/icons/youtube-hook-analyzer.png",
    "global-size-converter": "assets/icons/global-size-converter.png",
    "tastefullyjoy-kitchen": "assets/icons/tastefullyjoy-kitchen.png",
    "invoice-receipt-qa": "assets/icons/invoice-receipt-qa.png",
    "cs-review-qa": "assets/icons/cs-review-qa.png",
    "roblox-ugc-policy": "assets/icons/roblox-ugc-policy.png",
    "grain-woodworking": "assets/icons/grain-woodworking.png",
    "review-collector-guard": "assets/icons/review-collector-guard.png"
  };

  function arcadeIcon(tool) {
    return ARCADE_ICONS[tool.id] || tool.icon;
  }

  /* ---------- Flat vector badge icons (sprite in index.html) ---------- */
  function badgeIcon(name, size) {
    var cls = "badge-ic" + (size ? " badge-ic-" + size : "");
    return '<svg class="' + cls + '" aria-hidden="true"><use href="#ic-' + name + '"></use></svg>';
  }

  function statusIcon(status) {
    return badgeIcon(status === "scheduled" ? "clock" : "check-circle", "xs");
  }

  /* ---------- Static UI strings ---------- */
  var I18N = {
    en: {
      "a11y.skip": "Skip to content",
      "nav.tools": "Tools",
      "nav.distribution": "Distribution",
      "nav.pricing": "Pricing",
      "nav.audit": "Free audit",
      "nav.connect": "30-sec connect",
      "hero.badge": "MCPLIX · AI Agent Tool Hub",
      "hero.h1a": "Deterministic MCP tools",
      "hero.h1b": "for AI agents.",
      "hero.sub": "Handy QA tools for AI agents that return compact JSON receipts. Every tool gives you 3 free calls a day — 4 tools check out live on Apify Store at $0.02 per check · $0.08 per 5-check batch, and Completion Receipt QA is priced per image at $0.90 ($4.50 per 5). Works with Claude, Cursor and any MCP agent.",
      "hero.cta1": "Explore the tools",
      "hero.cta2": "See pricing & checkout",
      "hero.cta3": "Free URL audit",
      "hero.terminal_caption": "Real response from the live Web SEO & WCAG server · deterministic, no LLM",
      "hero.crew_eyebrow": "THE PIXEL CREW",
      "hero.crew_title": "Meet the crew",
      "hero.crew_sub": "11 collectible pixel helpers — one for every job. 3 free calls a day, no signup or card.",
      "hero.crew_note": "Tap any helper — or any card below — to peek inside and copy its setup.",
      "search.placeholder": "Search MCP tools...",
      "search.aria": "Search MCP tools",
      "search.clear": "Clear search",
      "search.hint_short": "to filter",
      "search.empty_title": "No pixel helper matched that search",
      "search.empty_body": "Try a shorter word, or reset the filters and browse all 11 tools.",
      "search.reset": "Reset filters",
      "card.free_tag": "FREE 3/DAY",
      "card.free_only_sub": "{n} free/day · free only (no paid plans)",
      "table.free_only": "Free only (no paid plans)",
      "drawer.free_only": "Free only · no paid plans",
      "stats.registry.name": "Official MCP Registry",
      "stats.registry.value": "11/11 Active",
      "stats.glama.name": "Glama",
      "stats.glama.value": "10 Healthy · TDQS A · 1 pending",
      "stats.mcpize.name": "MCPize",
      "stats.mcpize.value": "5 Live · 3 Listed · 2 Review",
      "stats.apify.name": "Apify Store",
      "stats.apify.value": "4 Paid live",
      "stats.schema.name": "Schema",
      "stats.schema.value": "v1.1 · Annotations",
      "stats.note": "11 live MCP endpoints · 3 free calls a day on every tool · 4 tools with live pay-per-check checkout on Apify Store ($0.02 per check · $0.08 per 5) · Completion Receipt QA $0.90 per image · Status verified Dec 24, 2026 HST",
      "tools.eyebrow": "THE CATALOG",
      "tools.title": "Eleven tools. One consistent receipt format.",
      "tools.sub": "Every server is stateless Streamable HTTP MCP, deterministic, and returns structured JSON you can parse without an LLM.",
      "filter.all": "All",
      "filter.mcpize": "MCPize",
      "filter.apify": "Apify Store",
      "filter.direct": "Direct MCP",
      "cat.qa-dev": "QA & Dev",
      "cat.creator": "Creator",
      "cat.commerce": "Commerce",
      "cat.kitchen": "Kitchen",
      "cat.woodworking": "Woodworking",
      "distribution.eyebrow": "DISTRIBUTION",
      "distribution.title": "Where MCPLIX tools live.",
      "distribution.sub": "Eleven MCP tools, listed on the Official MCP Registry, Glama and MCPize. Four are also live on Apify Store with instant pay-per-check checkout.",
      "registry.eyebrow": "REGISTRY & VERIFICATION",
      "registry.title": "Published in the Official MCP Registry. Verified on Glama.",
      "registry.sub": "Every tool has a verified Official MCP Registry record and the same v1.1 MCP schema — tool annotations and output schemas included. Ten also have an ownership-verified Glama listing (Healthy · TDQS A); the newest connector is awaiting Glama auto-import.",
      "registry.stamp": "Verified 2026-12-24 HST",
      "registry.mcp.pill": "11/11 Active",
      "registry.mcp.body": "Namespace io.github.imloveleejoy-code/* · version 1.0.0 · Streamable HTTP remotes · published 2026-12-22 06:21 UTC (five tools), 22:11 UTC (TastefullyJOY Kitchen), 23:26 UTC (Invoice & Receipt QA, CS & Review Safety QA), 23:37 UTC (Roblox UGC Policy QA, Grain by Joy Woodworking) & 2026-12-24 23:14 UTC (Review Collector Guard).",
      "registry.glama.ownership": "Ownership verified",
      "registry.glama.pill": "10 Healthy · 1 pending",
      "registry.glama.body": "Ownership verified on all ten listed connectors via GitHub. Every listing is Healthy with 100.0% uptime; Glama TDQS grade A on all ten (3.9–4.6 / 5.0). The five newest connectors finished their test and TDQS scoring on Dec 22 UTC — TastefullyJOY Kitchen 4.1 · Invoice & Receipt QA 4.6 · CS & Review Safety QA 4.6 · Roblox UGC Policy QA 4.5 · Grain by Joy Woodworking 4.6. One connector published to the Official MCP Registry on Dec 24 UTC is awaiting Glama auto-import — Review Collector Guard.",
      "registry.row.active": "Active · v1.0.0",
      "registry.row.glama_badge": "Glama · Healthy",
      "registry.row.tdqs": "TDQS",
      "registry.tool.completion-receipt-qa": "Completion Receipt QA",
      "registry.tool.roblox-glb-spec-qa": "Roblox GLB Spec QA",
      "registry.tool.web-seo-a11y": "Web SEO, OG & WCAG Audit",
      "registry.tool.youtube-hook-analyzer": "YouTube & Shorts Hook Analyzer",
      "registry.tool.global-size-converter": "Global Size Converter",
      "registry.tool.tastefullyjoy-kitchen": "TastefullyJOY Kitchen MCP",
      "registry.tool.invoice-receipt-qa": "Invoice & Receipt QA MCP",
      "registry.tool.cs-review-qa": "CS & Review Safety QA MCP",
      "registry.tool.roblox-ugc-policy": "Roblox UGC Policy QA MCP",
      "registry.tool.grain-woodworking": "Grain by Joy Woodworking MCP",
      "registry.tool.review-collector-guard": "Review Collector Guard MCP",
      "registry.row.pending_glama": "Auto-import pending",
      "registry.row.glama_test_pending": "Ownership verified · test pending",
      "channel.mcpize.badge": "Free Community Catalog",
      "channel.mcpize.body": "Five MCP servers are live on MCPize — Completion Receipt QA, Roblox GLB Spec QA and Web SEO, OG & WCAG Audit are listed in the marketplace, while Invoice & Receipt QA and CS & Review Safety QA work by direct link during marketplace review. Every one is also in the Official MCP Registry and on Glama.",
      "channel.mcpize.review_short": "In review",
      "channel.mcpize.scheduled_short": "Dec 22 · 15:40 HST",
      "channel.mcpize.pending_short": "Pending",
      "status.live": "Live",
      "verify.registry": "MCP Registry",
      "verify.active": "Active",
      "verify.glama": "Glama",
      "verify.healthy": "Healthy",
      "verify.schema": "Schema v1.1",
      "verify.official_registry": "Official MCP Registry",
      "verify.live": "Live",
      "verify.scheduled": "Scheduled",
      "verify.pending": "Pending",
      "verify.review_pending": "Marketplace review pending",
      "verify.paid_live": "Paid live",
      "verify.drawer_schema": "v1.1 · Schema & Annotations",
      "channel.hub.badge": "You are here",
      "channel.hub.body": "The home for every MCPLIX tool — plain pricing, live status and one-click connect configs for Claude Desktop, Cursor and any MCP client.",
      "channel.hub.li1": "3 free calls a day on every tool — no account needed",
      "channel.hub.li2": "Pay per check on Apify Store for live paid tools",
      "channel.hub.li3": "EN / KO bilingual catalog",
      "channel.apify.badge": "4 Live · Pay as you go",
      "channel.apify.body": "Four tools are live on Apify Store with simple pay-per-check pricing: $0.02 per single check and $0.08 per 5-check batch. Apify handles the card payment and billing — click any tool to pay and run.",
      "channel.apify.meta": "Card payment handled by Apify · $0.02 per check · $0.08 per 5-check batch.",
      "apify.tool.invoice": "Invoice & Receipt QA",
      "apify.tool.cs": "CS & Review Safety QA",
      "apify.tool.web": "Web SEO, OG & WCAG Audit",
      "apify.tool.roblox": "Roblox GLB Spec QA",
      "apify.pay_short": "Pay on Apify",
      "pricing.eyebrow": "PRICING",
      "pricing.title": "Free to try. Pay per check when you need more.",
      "pricing.sub": "Every tool gives you 3 free calls a day — no signup or card required. Nine tools share one flat rate: $0.02 per check or $0.08 per 5-check batch (four of them have live checkout on Apify Store). Completion Receipt QA is priced per image instead: $0.90 per image or $4.50 per 5-image bundle.",
      "table.tool": "Tool",
      "table.free": "Free / day",
      "table.single": "Single",
      "table.bundle": "Bundle",
      "table.planned": "planned",
      "pricing.footnote": "The 9 standard tools are $0.02 per single check and $0.08 per 5-check bundle; four of them check out live on Apify Store (card accepted). Completion Receipt QA is priced per image — $0.90 per image · $4.50 per 5-image bundle — and is listed on MCPize. Prices in the table are per single use and per bundle.",
      "checkout.eyebrow": "PAY AS YOU GO · LIVE NOW",
      "checkout.title": "Pay As You Go — Live Now on Apify",
      "checkout.sub": "These four Apify tools give you 3 free calls per day with no card required. Need more? Pay per check — $0.02 per check · $0.08 per 5-check batch — billed securely by Apify.",
      "checkout.single": "per check",
      "checkout.batch": "5-check batch",
      "checkout.pick": "Choose a tool and pay on Apify Store:",
      "checkout.go": "Pay on Apify",
      "checkout.tool.invoice": "Invoice & Receipt QA",
      "checkout.tool.cs": "CS & Review Safety QA",
      "checkout.tool.web": "Web SEO, OG & WCAG Audit",
      "checkout.tool.roblox": "Roblox GLB Spec QA",
      "checkout.note": "Card payments and billing for these four tools are handled by Apify Store. Completion Receipt QA is priced per image: $0.90 per image · $4.50 per 5-image bundle (MCPize listing).",
      "steps.eyebrow": "HOW IT WORKS",
      "steps.title": "Start in 3 steps.",
      "steps.1.title": "Try free",
      "steps.1.body": "3 calls a day on every tool. No signup, no card.",
      "steps.2.title": "Pay per check on Apify",
      "steps.2.body": "Apify Store: $0.02 per single check · $0.08 per 5-check batch. Completion Receipt QA: $0.90 per image · $4.50 per 5-image bundle.",
      "steps.3.title": "Connect your AI agent",
      "steps.3.body": "Copy one config for Claude Desktop, Cursor or any MCP client.",
      "footer.tagline": "Deterministic tools for AI agents.",
      "footer.verified": "Status verified from live records on Dec 22, 2026",
      "footer.fine": "Roblox is a trademark of Roblox Corporation; MCPLIX is not affiliated with or endorsed by Roblox Corporation. No user counts, reviews or revenue are claimed.",
      "footer.privacy": "Privacy",
      "footer.support": "Support",
      "footer.terms": "Terms",
      "drawer.tools": "Tools in this server",
      "drawer.connect": "Connect",
      "drawer.copy": "Copy",
      "drawer.copied": "Copied!",
      "drawer.endpoint": "Endpoint",
      "drawer.pricing": "Pricing",
      "drawer.metrics": "Verified metrics",
      "drawer.limits": "Known limits",
      "drawer.close": "Close details",
      "drawer.open_mcpize": "Open on MCPize",
      "drawer.open_glama": "Glama connector",
      "drawer.open_registry": "Registry record",
      "drawer.open_apify": "Open on Apify",
      "drawer.pay_apify": "Pay on Apify",
      "drawer.health": "Health endpoint",
      "drawer.copy_endpoint": "Copy endpoint",
      "drawer.not_deployed_title": "Endpoint not deployed yet",
      "drawer.not_deployed_body": "This build is verified locally and deployment is queued. The client config will appear here once the server is live.",
      "drawer.free": "free",
      "drawer.per_day": "/ day",
      "drawer.always_free": "always free",
      "drawer.single": "Single",
      "drawer.bundle": "Bundle",
      "drawer.subscription": "Heavy use",
      "drawer.apify_slot": "Apify Store",
      "connect.claude.hint": "Add to claude_desktop_config.json and restart Claude Desktop. Requires Node.js (npx).",
      "connect.cursor.hint": "Add to .cursor/mcp.json — Cursor connects to remote Streamable HTTP servers natively.",
      "connect.http.hint": "Any MCP client that speaks Streamable HTTP (protocol 2025-03-26). Stateless JSON-RPC 2.0; the direct Render endpoint needs no auth.",
      "connect.apify_hint": "Apify Actor endpoint (requires an Apify API token):",
      "toast.copied_config": "Client config copied",
      "toast.copied_endpoint": "Endpoint copied",
      "toast.copied_compat": "MCP config copied",
      "compat.eyebrow": "COMPATIBILITY",
      "compat.title": "Works wherever your agents do",
      "compat.sub": "Any MCP-capable client can add a server from a URL. Pick a client to copy the standard Streamable HTTP config.",
      "compat.list_aria": "Client wordmarks — standard MCP config",
      "compat.panel_label": "Standard Streamable HTTP MCP config",
      "compat.panel_note": "Generic mcpServers entry — not a per-client certification. Paste it into your client's MCP or connector settings.",
      "compat.copy": "Copy config",
      "compat.copied": "Copied ✓",
      "compat.close": "Close",
      "toast.lang_ko": "한국어로 전환했습니다",
      "toast.lang_en": "Switched to English",
      "result.showing": "Showing {n} of {total} tools",
      "card.connect": "Try free",
      "card.try_free": "Try free",
      "card.pay_apify": "Pay on Apify",
      "card.deployment_queued": "Deployment queued",
      "card.mcpize_scheduled": "MCPize · scheduled",
      "card.mcpize_pending": "MCPize · pending",
      "card.mcpize_review": "MCPize · in review",
      "card.direct": "Direct MCP",
      "card.mcpize": "MCPize",
      "card.bundle_short": "bundle",
      "card.free_short": "free/day",
      "status.live_short": "Live",
      "status.scheduled_short": "Scheduled",
      "status.built_short": "Built",
      "error.load": "Could not load the tool catalog. Please reload the page.",
      "doc.title": "MCPLIX Tool Hub — Deterministic MCP Tools for AI Agents",
      "doc.desc": "Handy QA tools for AI agents — 3 free calls a day on every tool. Four tools check out live on Apify Store ($0.02 per check · $0.08 per 5-check batch); Completion Receipt QA is priced per image ($0.90 per image · $4.50 per 5-image bundle). Invoice & receipt QA, customer-reply & review safety QA, web SEO & WCAG audits, Roblox GLB spec QA, image QA, size conversion, kitchen and woodworking calculators. Official MCP Registry 10/10 active · Glama 10/10 healthy (TDQS grade A)."
    },
    ko: {
      "a11y.skip": "본문으로 건너뛰기",
      "nav.tools": "도구",
      "nav.distribution": "배포 채널",
      "nav.pricing": "요금",
      "nav.audit": "무료 진단",
      "nav.connect": "30초 연결",
      "hero.badge": "MCPLIX · AI 에이전트 툴 허브",
      "hero.h1a": "AI 에이전트를 위한",
      "hero.h1b": "결정론적 MCP 도구.",
      "hero.sub": "간결한 JSON 영수증을 돌려주는 AI 에이전트용 QA 도구. 모든 도구를 하루 3회 무료로 쓸 수 있고, Apify Store의 도구 4개는 1회 $0.02 · 5회 묶음 $0.08로 바로 결제할 수 있어요. Completion Receipt QA는 이미지당 $0.90(5장 묶음 $4.50)예요. Claude·Cursor·모든 MCP 에이전트에서 동작합니다.",
      "hero.cta1": "도구 둘러보기",
      "hero.cta2": "요금·결제 보기",
      "hero.cta3": "무료 URL 진단",
      "hero.terminal_caption": "라이브 Web SEO·WCAG 서버의 실제 응답 · 결정론적, LLM 없음",
      "hero.crew_eyebrow": "픽셀 크루",
      "hero.crew_title": "픽셀 헬퍼 구경하기",
      "hero.crew_sub": "일마다 하나씩, 수집하고 싶은 픽셀 헬퍼 11종. 하루 3회 무료, 가입·카드 없이 써요.",
      "hero.crew_note": "헬퍼를 누르거나 아래 카드를 열면 연결 설정을 바로 복사할 수 있어요.",
      "search.placeholder": "MCP 도구 검색...",
      "search.aria": "MCP 도구 검색",
      "search.clear": "검색어 지우기",
      "search.hint_short": "검색",
      "search.empty_title": "일치하는 픽셀 헬퍼가 없어요",
      "search.empty_body": "더 짧은 검색어를 쓰거나 필터를 초기화해 도구 11개를 모두 둘러보세요.",
      "search.reset": "필터 초기화",
      "card.free_tag": "무료 3/일",
      "card.free_only_sub": "하루 {n}회 무료 · 무료 전용(유료 플랜 없음)",
      "table.free_only": "무료 전용(유료 플랜 없음)",
      "drawer.free_only": "무료 전용 · 유료 플랜 없음",
      "stats.registry.name": "공식 MCP Registry",
      "stats.registry.value": "11/11 활성",
      "stats.glama.name": "Glama",
      "stats.glama.value": "10 정상 · TDQS A · 1 대기",
      "stats.mcpize.name": "MCPize",
      "stats.mcpize.value": "5 라이브 · 등록 3 · 심사 2",
      "stats.apify.name": "Apify Store",
      "stats.apify.value": "4 유료 라이브",
      "stats.schema.name": "스키마",
      "stats.schema.value": "v1.1 · 애노테이션",
      "stats.note": "라이브 MCP 엔드포인트 11개 · 모든 도구 하루 3회 무료 · 4개 도구는 Apify Store에서 바로 결제 가능(1회 $0.02 · 5회 $0.08) · Completion Receipt QA 이미지당 $0.90 · 2026년 12월 24일 HST 라이브 기록 기준 검증",
      "tools.eyebrow": "카탈로그",
      "tools.title": "도구 열한 개, 하나의 일관된 영수증 형식.",
      "tools.sub": "모든 서버는 상태 없는 Streamable HTTP MCP이며 결정론적입니다. LLM 없이 파싱할 수 있는 구조화된 JSON을 돌려줍니다.",
      "filter.all": "전체",
      "filter.mcpize": "MCPize",
      "filter.apify": "Apify Store",
      "filter.direct": "직접 MCP",
      "cat.qa-dev": "QA & 개발",
      "cat.creator": "크리에이터",
      "cat.commerce": "커머스",
      "cat.kitchen": "주방·요리",
      "cat.woodworking": "목공",
      "distribution.eyebrow": "배포 채널",
      "distribution.title": "MCPLIX 도구가 사는 곳.",
      "distribution.sub": "공식 MCP Registry·Glama·MCPize에 등록된 MCP 도구 11개. 이 중 4개는 Apify Store에서 바로 건당 결제할 수 있습니다.",
      "registry.eyebrow": "레지스트리 & 검증",
      "registry.title": "공식 MCP Registry에 게시, Glama 소유권 인증을 마쳤습니다.",
      "registry.sub": "모든 도구가 검증된 공식 MCP Registry 레코드와 도구 애노테이션·출력 스키마를 포함한 동일한 v1.1 MCP 스키마를 갖추었습니다. 이 중 10개는 소유권 인증을 마친 Glama 리스팅(Healthy · TDQS A)이 있고, 가장 최신 커넥터는 Glama 자동 수입을 기다리고 있습니다.",
      "registry.stamp": "2026-12-24 HST 검증",
      "registry.mcp.pill": "11/11 활성",
      "registry.mcp.body": "네임스페이스 io.github.imloveleejoy-code/* · 버전 1.0.0 · Streamable HTTP 원격 엔드포인트 · 게시 2026-12-22 06:21 UTC(5종) · 22:11 UTC(TastefullyJOY Kitchen) · 23:26 UTC(인보이스·영수증 QA, CS·리뷰 안전 QA) · 23:37 UTC(로블록스 UGC 정책 QA, Grain by Joy 목공) · 2026-12-24 23:14 UTC(리뷰 수집 가드).",
      "registry.glama.ownership": "소유권 인증",
      "registry.glama.pill": "10 정상 · 1 대기",
      "registry.glama.body": "등재된 10개 커넥터 모두 GitHub 소유권 인증을 마쳤습니다. 전부 Healthy · 가동률 100.0%이며, Glama TDQS 등급은 열 개 모두 A(5.0점 만점에 3.9–4.6)입니다. 새 커넥터 5개는 12월 22일 UTC에 테스트와 TDQS 채점을 마쳤습니다 — TastefullyJOY 키친 4.1 · 인보이스·영수증 QA 4.6 · CS·리뷰 안전 QA 4.6 · 로블록스 UGC 정책 QA 4.5 · Grain by Joy 목공 4.6. 12월 24일 UTC에 공식 MCP Registry에 게시된 새 커넥터 1개(리뷰 수집 가드)는 Glama 자동 수입을 기다리고 있습니다.",
      "registry.row.active": "활성 · v1.0.0",
      "registry.row.glama_badge": "Glama · 정상",
      "registry.row.tdqs": "TDQS",
      "registry.tool.completion-receipt-qa": "완료 영수증 QA",
      "registry.tool.roblox-glb-spec-qa": "로블록스 GLB 규격 QA",
      "registry.tool.web-seo-a11y": "웹 SEO·OG·WCAG 감사",
      "registry.tool.youtube-hook-analyzer": "유튜브·쇼츠 훅 분석기",
      "registry.tool.global-size-converter": "글로벌 사이즈 변환기",
      "registry.tool.tastefullyjoy-kitchen": "TastefullyJOY 키친 MCP",
      "registry.tool.invoice-receipt-qa": "인보이스·영수증 QA MCP",
      "registry.tool.cs-review-qa": "CS·리뷰 안전 QA MCP",
      "registry.tool.roblox-ugc-policy": "로블록스 UGC 정책 QA MCP",
      "registry.tool.grain-woodworking": "Grain by Joy 목공 MCP",
      "registry.tool.review-collector-guard": "리뷰 수집 가드 MCP",
      "registry.row.pending_glama": "자동 수입 대기",
      "registry.row.glama_test_pending": "소유권 인증 · 테스트 대기",
      "channel.mcpize.badge": "무료 Community Catalog",
      "channel.mcpize.body": "MCPize에서 MCP 서버 5개가 라이브입니다 — 완료 영수증 QA, 로블록스 GLB 규격 QA, 웹 SEO·OG·WCAG 감사는 마켓에 등재되어 있고, 인보이스·영수증 QA와 CS·리뷰 안전 QA는 마켓 심사 중에도 직접 링크로 동작합니다. 모두 공식 MCP Registry와 Glama에도 등재되어 있습니다.",
      "channel.mcpize.review_short": "심사 중",
      "channel.mcpize.scheduled_short": "12/22 · 15:40 HST",
      "channel.mcpize.pending_short": "대기",
      "status.live": "라이브",
      "verify.registry": "MCP Registry",
      "verify.active": "활성",
      "verify.glama": "Glama",
      "verify.healthy": "정상",
      "verify.schema": "스키마 v1.1",
      "verify.official_registry": "공식 MCP Registry",
      "verify.live": "라이브",
      "verify.scheduled": "예약",
      "verify.pending": "대기",
      "verify.review_pending": "마켓 심사 대기",
      "verify.paid_live": "유료 라이브",
      "verify.drawer_schema": "v1.1 · 스키마 & 애노테이션",
      "channel.hub.badge": "지금 이 사이트",
      "channel.hub.body": "MCPLIX의 모든 도구를 모은 홈입니다 — 쉬운 가격 안내, 라이브 상태, Claude Desktop·Cursor·모든 MCP 클라이언트용 연결 설정을 한곳에서.",
      "channel.hub.li1": "모든 도구 하루 3회 무료 — 계정 불필요",
      "channel.hub.li2": "라이브 유료 도구는 Apify Store에서 건당 결제",
      "channel.hub.li3": "EN / KO 이중 언어 카탈로그",
      "channel.apify.badge": "4개 라이브 · 건당 결제",
      "channel.apify.body": "Apify Store에서 도구 4개가 라이브 중이며, 단건 점검 $0.02 · 5회 배치 $0.08의 간단한 건당 결제입니다. 카드 결제·청구는 Apify가 처리합니다 — 도구를 눌러 바로 결제·실행하세요.",
      "channel.apify.meta": "카드 결제는 Apify가 처리 · 1회 $0.02 · 5회 묶음 $0.08.",
      "apify.tool.invoice": "인보이스·영수증 QA",
      "apify.tool.cs": "CS·리뷰 안전 QA",
      "apify.tool.web": "웹 SEO·OG·WCAG 감사",
      "apify.tool.roblox": "로블록스 GLB 규격 QA",
      "apify.pay_short": "Apify에서 결제",
      "pricing.eyebrow": "요금",
      "pricing.title": "무료로 써 보고, 더 필요하면 건당 결제.",
      "pricing.sub": "모든 도구를 하루 3회 무료로 쓸 수 있고, 가입이나 카드가 필요 없습니다. 도구 9개는 1회 $0.02 · 5회 묶음 $0.08의 동일 요금이고(이 중 4개는 Apify Store에서 바로 결제), Completion Receipt QA는 이미지 단위 요금으로 이미지당 $0.90 · 5장 묶음 $4.50입니다.",
      "table.tool": "도구",
      "table.free": "하루 무료",
      "table.single": "단건",
      "table.bundle": "묶음",
      "table.planned": "예정",
      "pricing.footnote": "표준 도구 9개는 단건 $0.02 · 5회 묶음 $0.08이며, 이 중 4개는 Apify Store에서 바로 카드 결제할 수 있습니다. Completion Receipt QA는 이미지 단위 요금(이미지당 $0.90 · 5장 묶음 $4.50)으로 MCPize에 등록되어 있습니다. 표의 가격은 단건과 묶음 기준입니다.",
      "checkout.eyebrow": "건당 결제 · 지금 라이브",
      "checkout.title": "지금 바로 결제·실행 — Apify Store",
      "checkout.sub": "Apify Store의 도구 4개는 하루 3회 무료이고 카드는 필요 없습니다. 더 필요할 때만 건당 결제하세요 — 1회 $0.02 · 5회 묶음 $0.08, 결제는 Apify가 안전하게 처리합니다.",
      "checkout.single": "1회 점검",
      "checkout.batch": "5회 묶음",
      "checkout.pick": "도구를 고르고 Apify Store에서 결제하세요:",
      "checkout.go": "Apify에서 결제",
      "checkout.tool.invoice": "인보이스·영수증 QA",
      "checkout.tool.cs": "CS·리뷰 안전 QA",
      "checkout.tool.web": "웹 SEO·OG·WCAG 감사",
      "checkout.tool.roblox": "로블록스 GLB 규격 QA",
      "checkout.note": "이 4개 도구의 카드 결제·청구는 Apify Store가 처리합니다. Completion Receipt QA는 이미지 단위 요금(이미지당 $0.90 · 5장 묶음 $4.50)으로 MCPize에 등록되어 있습니다.",
      "steps.eyebrow": "이용 방법",
      "steps.title": "3단계로 바로 시작.",
      "steps.1.title": "무료로 써 보기",
      "steps.1.body": "모든 도구 하루 3회 무료. 가입도 카드도 필요 없습니다.",
      "steps.2.title": "Apify에서 건당 결제",
      "steps.2.body": "Apify Store: 1회 $0.02 · 5회 묶음 $0.08. Completion Receipt QA: 이미지당 $0.90 · 5장 묶음 $4.50.",
      "steps.3.title": "AI 에이전트에 연결",
      "steps.3.body": "Claude Desktop·Cursor 등 어떤 MCP 클라이언트든 설정 하나만 복사하면 끝.",
      "footer.tagline": "AI 에이전트를 위한 결정론적 도구.",
      "footer.verified": "상태는 2026년 12월 22일 라이브 기록에서 확인",
      "footer.fine": "Roblox는 Roblox Corporation의 상표이며 MCPLIX는 Roblox Corporation과 제휴하거나 보증받지 않았습니다. 사용자 수·리뷰·수익을 주장하지 않습니다.",
      "footer.privacy": "개인정보",
      "footer.support": "지원",
      "footer.terms": "이용약관",
      "drawer.tools": "이 서버의 도구",
      "drawer.connect": "연결",
      "drawer.copy": "복사",
      "drawer.copied": "복사됨!",
      "drawer.endpoint": "엔드포인트",
      "drawer.pricing": "요금",
      "drawer.metrics": "검증된 수치",
      "drawer.limits": "알려진 한계",
      "drawer.close": "상세 닫기",
      "drawer.open_mcpize": "MCPize에서 열기",
      "drawer.open_glama": "Glama 커넥터",
      "drawer.open_registry": "레지스트리 레코드",
      "drawer.open_apify": "Apify에서 열기",
      "drawer.pay_apify": "Apify에서 결제",
      "drawer.health": "헬스 엔드포인트",
      "drawer.copy_endpoint": "엔드포인트 복사",
      "drawer.not_deployed_title": "아직 배포되지 않은 엔드포인트",
      "drawer.not_deployed_body": "로컬에서 검증을 마쳤고 배포가 대기 중입니다. 서버가 라이브가 되면 클라이언트 설정이 여기에 표시됩니다.",
      "drawer.free": "무료",
      "drawer.per_day": "/ 일",
      "drawer.always_free": "항상 무료",
      "drawer.single": "단건",
      "drawer.bundle": "묶음",
      "drawer.subscription": "다량 사용",
      "drawer.apify_slot": "Apify Store",
      "connect.claude.hint": "claude_desktop_config.json에 추가하고 Claude Desktop을 재시작하세요. Node.js(npx)가 필요합니다.",
      "connect.cursor.hint": ".cursor/mcp.json에 추가하세요 — Cursor는 원격 Streamable HTTP 서버를 기본 지원합니다.",
      "connect.http.hint": "Streamable HTTP(프로토콜 2025-03-26)를 지원하는 모든 MCP 클라이언트. 상태 없는 JSON-RPC 2.0이며 Render 직접 엔드포인트는 인증이 필요 없습니다.",
      "connect.apify_hint": "Apify Actor 엔드포인트 (Apify API 토큰 필요):",
      "toast.copied_config": "클라이언트 설정을 복사했습니다",
      "toast.copied_endpoint": "엔드포인트를 복사했습니다",
      "toast.copied_compat": "MCP 설정을 복사했습니다",
      "compat.eyebrow": "호환성",
      "compat.title": "어떤 AI 에이전트에서든 바로 연결",
      "compat.sub": "MCP를 지원하는 어떤 클라이언트든 URL로 서버를 추가할 수 있습니다. 클라이언트를 고르면 표준 Streamable HTTP 설정을 복사할 수 있습니다.",
      "compat.list_aria": "클라이언트 워드마크 — 표준 MCP 설정",
      "compat.panel_label": "표준 MCP 연결 설정",
      "compat.panel_note": "일반적인 mcpServers 항목입니다 — 클라이언트별 공식 인증은 아닙니다. 사용하는 클라이언트의 MCP(또는 커넥터) 설정에 붙여넣으세요.",
      "compat.copy": "설정 복사",
      "compat.copied": "복사됨 ✓",
      "compat.close": "닫기",
      "toast.lang_ko": "한국어로 전환했습니다",
      "toast.lang_en": "Switched to English",
      "result.showing": "전체 {total}개 중 {n}개 도구 표시",
      "card.connect": "무료로 써 보기",
      "card.try_free": "무료로 써 보기",
      "card.pay_apify": "Apify에서 결제",
      "card.deployment_queued": "배포 대기",
      "card.mcpize_scheduled": "MCPize · 예약",
      "card.mcpize_pending": "MCPize · 대기",
      "card.mcpize_review": "MCPize · 심사 중",
      "card.direct": "직접 MCP",
      "card.mcpize": "MCPize",
      "card.bundle_short": "묶음",
      "card.free_short": "하루 무료",
      "status.live_short": "라이브",
      "status.scheduled_short": "예약",
      "status.built_short": "빌드 완료",
      "error.load": "도구 목록을 불러오지 못했습니다. 페이지를 새로고침해 주세요.",
      "doc.title": "MCPLIX Tool Hub — AI 에이전트를 위한 결정론적 MCP 도구",
      "doc.desc": "AI 에이전트를 위한 QA 도구 — 모든 도구 하루 3회 무료. Apify Store의 도구 4개는 바로 건당 결제(1회 $0.02 · 5회 묶음 $0.08)이고, Completion Receipt QA는 이미지 단위 요금(이미지당 $0.90 · 5장 묶음 $4.50)입니다. 인보이스·영수증 QA, CS·리뷰 안전 QA, 웹 SEO·WCAG 감사, 로블록스 GLB 규격 QA, 이미지 QA, 사이즈 변환, 요리·목공 계산기. 공식 MCP Registry 10/10 활성 · Glama 10/10 정상(TDQS A등급)."
    }
  };

  function t(key) {
    var dict = I18N[state.lang] || I18N.en;
    return Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key;
  }

  function loc(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    return obj[state.lang] || obj.en || "";
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function hexToRgb(hex) {
    var h = String(hex || "").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return "196, 181, 253";
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(", ");
  }

  /* ---------- DOM refs ---------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var els = {};
  function cacheEls() {
    els.grid = $("#tool-grid");
    els.tabs = $("#filter-tabs");
    els.result = $("#filter-result");
    els.searchInput = $("#tool-search");
    els.searchClear = $("#search-clear");
    els.commandBar = $("#command-bar");
    els.crewGrid = $("#crew-grid");
    els.pricingTbody = $("#pricing-tbody");
    els.drawerRoot = $("#drawer-root");
    els.drawer = $("#drawer");
    els.drawerClose = $("#drawer-close");
    els.drawerIcon = $("#drawer-icon");
    els.drawerKicker = $("#drawer-kicker");
    els.drawerTitle = $("#drawer-title");
    els.drawerStatusRow = $("#drawer-status-row");
    els.drawerSignals = $("#drawer-signals");
    els.drawerDesc = $("#drawer-desc");
    els.drawerTools = $("#drawer-tools");
    els.connectTabs = $("#connect-tabs");
    els.codeBlock = $("#connect-code-block");
    els.connectCode = $("#connect-code");
    els.copyConfig = $("#copy-config");
    els.connectHint = $("#connect-hint");
    els.endpointRow = $("#endpoint-row");
    els.endpointUrl = $("#endpoint-url");
    els.drawerPricing = $("#drawer-pricing");
    els.drawerMetrics = $("#drawer-metrics");
    els.drawerLimits = $("#drawer-limits");
    els.drawerLinks = $("#drawer-links");
    els.toast = $("#toast");
    els.compatClients = $$("[data-compat-client]");
    els.compatPanel = $("#compat-panel");
    els.compatPanelClient = $("#compat-panel-client");
    els.compatClose = $("#compat-close");
    els.compatCopy = $("#compat-copy");
    els.compatCode = $("#compat-code");
  }

  /* ---------- Helpers ---------- */
  var toastTimer = null;
  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.remove("is-visible");
    }, 1900);
  }

  function copyText(text, onDone) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) onDone(true); else showToast("Copy failed — select and copy manually");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { onDone(true); }, fallback);
    } else {
      fallback();
    }
  }

  function categoryLabel(tool) {
    var cats = (state.meta && state.meta.categories) || [];
    for (var i = 0; i < cats.length; i++) {
      if (cats[i].id === tool.category) return loc(cats[i].label);
    }
    return tool.category || "";
  }

  function toolNumber(tool) {
    var n = String(tool.order || 0);
    return n.length < 2 ? "0" + n : n;
  }

  function statusLabel(status) {
    if (status === "live") return t("status.live_short");
    if (status === "scheduled") return t("status.scheduled_short");
    return t("status.built_short");
  }

  /* ---------- Rendering: apply static translations ---------- */
  function applyStaticText() {
    $$("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      var val = t(key);
      if (val && val !== key) el.textContent = val;
    });
    $$("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      var val = t(key);
      if (val && val !== key) el.setAttribute("aria-label", val);
    });
    $$("[data-i18n-placeholder]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-placeholder");
      var val = t(key);
      if (val && val !== key) el.setAttribute("placeholder", val);
    });
    // document title + description follow the toggle
    document.title = t("doc.title");
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute("content", t("doc.desc"));
    document.documentElement.setAttribute("lang", state.lang);
    document.documentElement.setAttribute("data-lang", state.lang);
    $$("[data-lang-btn]").forEach(function (btn) {
      var active = btn.getAttribute("data-lang-btn") === state.lang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  /* ---------- Rendering: counts + filter result ---------- */
  function filterPredicates() {
    return {
      all: function () { return true; },
      mcpize: function (x) { return (x.channels || []).indexOf("mcpize") !== -1; },
      "qa-dev": function (x) { return x.category === "qa-dev"; },
      creator: function (x) { return x.category === "creator"; },
      commerce: function (x) { return x.category === "commerce"; },
      kitchen: function (x) { return x.category === "kitchen"; },
      woodworking: function (x) { return x.category === "woodworking"; },
      apify: function (x) { return !!(x.apify && x.apify.url); },
      direct: function (x) { return (x.channels || []).indexOf("direct") !== -1; }
    };
  }

  function matchesQuery(tool, q) {
    if (!q) return true;
    var hay = [
      tool.id,
      tool.slug || "",
      loc(tool.name),
      tool.short_name || "",
      loc(tool.tagline),
      loc(tool.description),
      categoryLabel(tool),
      (tool.tools || []).map(function (fn) { return fn.name + " " + loc(fn.desc); }).join(" "),
      (tool.channels || []).join(" "),
      (tool.accent || "")
    ].join(" ").toLowerCase();
    var terms = String(q).toLowerCase().trim().split(/\s+/).filter(Boolean);
    return terms.every(function (term) { return hay.indexOf(term) !== -1; });
  }

  function visibleTools() {
    var preds = filterPredicates();
    var pred = preds[state.filter] || preds.all;
    var q = (state.query || "").trim();
    return state.tools.filter(function (tool) {
      return pred(tool) && matchesQuery(tool, q);
    });
  }

  function renderCounts() {
    var preds = filterPredicates();
    Object.keys(preds).forEach(function (key) {
      var n = state.tools.filter(preds[key]).length;
      $$('[data-count="' + key + '"]').forEach(function (el) { el.textContent = String(n); });
    });
  }

  function renderFilterResult() {
    if (!els.result) return;
    var n = visibleTools().length;
    els.result.textContent = t("result.showing").replace("{n}", n).replace("{total}", state.tools.length);
  }

  /* ---------- Rendering: cards ---------- */
  function channelBadges(tool) {
    var out = [];
    var ch = tool.channels || [];
    if (ch.indexOf("mcpize") !== -1) {
      var inReview = tool.mcpize_listing === "review_pending";
      out.push('<span class="chan-badge' + (inReview ? " chan-pending" : "") + '">' + badgeIcon(inReview ? "clock" : "store", "xs") + esc(t(inReview ? "card.mcpize_review" : "card.mcpize")) + "</span>");
    }
    if (ch.indexOf("direct") !== -1) out.push('<span class="chan-badge">' + badgeIcon("link", "xs") + esc(t("card.direct")) + "</span>");
    if (ch.indexOf("mcpize_scheduled") !== -1) out.push('<span class="chan-badge chan-scheduled">' + badgeIcon("clock", "xs") + esc(t("card.mcpize_scheduled")) + "</span>");
    if (ch.indexOf("mcpize_pending") !== -1) out.push('<span class="chan-badge chan-pending">' + badgeIcon("clock", "xs") + esc(t("card.mcpize_pending")) + "</span>");
    if (tool.apify && tool.apify.url) out.push('<span class="chan-badge chan-apify">' + badgeIcon("bag", "xs") + "<b>Apify Store</b> \u00b7 " + esc(t("verify.paid_live")) + "</span>");
    if (!ch.length && tool.apify_slot == null) out.push('<span class="chan-badge chan-pending">' + badgeIcon("clock", "xs") + esc(t("card.deployment_queued")) + "</span>");
    return out.join("");
  }

  function cardPrice(tool) {
    var p = tool.pricing || {};
    var unit = loc(p.single_unit);
    var main = "$" + p.single_usd + " " + unit;
    if (p.bundle_items === 0) {
      return { main: main, sub: t("card.free_only_sub").replace("{n}", p.free_per_day) };
    }
    var sub = state.lang === "ko"
      ? "하루 " + p.free_per_day + "회 무료 · $" + p.bundle_usd + " / " + loc(p.bundle_label)
      : p.free_per_day + " free/day · $" + p.bundle_usd + " / " + loc(p.bundle_label);
    return { main: main, sub: sub };
  }

  function tdqsLabel(glama) {
    var tdqs = (glama && glama.tdqs) || {};
    if (!tdqs.grade || tdqs.score == null) return "";
    var scale = tdqs.scale != null ? Number(tdqs.scale) : 5;
    return "TDQS " + tdqs.grade + " " + Number(tdqs.score).toFixed(1) + "/" + scale.toFixed(1);
  }

  function verificationChips(tool) {
    var v = tool.verification || {};
    var reg = v.mcp_registry || {};
    var glama = v.glama || {};
    var out = [];
    if (reg.status === "active") {
      out.push('<span class="verify-chip verify-chip-registry">' + badgeIcon("seal-blue", "xs") + esc(t("verify.registry")) + " · " + esc(t("verify.active")) + "</span>");
    }
    if (glama.status === "healthy") {
      var glamaChip = esc(t("verify.glama")) + " · " + esc(t("verify.healthy"));
      var tdqs = tdqsLabel(glama);
      if (tdqs) glamaChip += " · " + esc(tdqs);
      out.push('<span class="verify-chip verify-chip-glama"><img class="glama-mark" src="assets/brand/glama-mark.svg" width="10" height="13" alt="">' + glamaChip + "</span>");
    }
    if (v.schema) {
      out.push('<span class="verify-chip verify-chip-schema">' + badgeIcon("code", "xs") + esc(t("verify.schema")) + "</span>");
    }
    return out.join("");
  }

  function renderCards() {
    if (!els.grid) return;
    var list = visibleTools();
    if (!list.length) {
      els.grid.innerHTML =
        '<div class="empty-state">' +
          '<img class="empty-icon" src="assets/icons/cs-review-qa.png" width="64" height="64" alt="">' +
          '<p class="empty-title">' + esc(t("search.empty_title")) + "</p>" +
          '<p class="empty-body">' + esc(t("search.empty_body")) + "</p>" +
          '<button type="button" class="btn btn-ghost empty-reset" id="empty-reset">' + esc(t("search.reset")) + "</button>" +
        "</div>";
      renderFilterResult();
      return;
    }
    var html = list.map(function (tool, idx) {
      var rgb = hexToRgb(tool.accent);
      var fns = (tool.tools || []).slice(0, 3).map(function (fn) {
        return '<code class="fn-chip">' + esc(fn.name) + "</code>";
      }).join("");
      if ((tool.tools || []).length > 3) {
        fns += '<code class="fn-chip fn-chip-more">+' + ((tool.tools || []).length - 3) + "</code>";
      }
      var metric = (tool.test_metrics && tool.test_metrics[0]) || { value: "", label: "" };
      var price = cardPrice(tool);
      var index = toolNumber(tool) + " · " + categoryLabel(tool);
      var hasApify = !!(tool.apify && tool.apify.url);
      var priceTag = hasApify
        ? '<span class="price-tag price-tag-apify">APIFY $' + esc((tool.pricing || {}).single_usd || "0.02") + "</span>"
        : '<span class="price-tag price-tag-free">' + esc(t("card.free_tag")) + "</span>";
      return (
        '<article class="tool-card" style="--card-accent:' + esc(tool.accent) + ";--card-accent-rgb:" + rgb + ";--i:" + idx + '"' +
          ' tabindex="0" role="button" aria-haspopup="dialog" data-tool-id="' + esc(tool.id) + '"' +
          ' aria-label="' + esc(loc(tool.name)) + " — " + esc(t("card.connect")) + '">' +
          '<header class="card-top">' +
            '<span class="card-icon-wrap"><img class="card-icon" src="' + esc(arcadeIcon(tool)) + '" width="64" height="64" alt="" loading="lazy"></span>' +
            '<div class="card-id-text">' +
              '<div class="card-top-row">' +
                '<span class="card-index">' + esc(index) + "</span>" +
                '<div class="card-badges-top">' +
                  '<span class="status-pill status-' + esc(tool.status) + '">' + statusIcon(tool.status) + esc(statusLabel(tool.status)) + "</span>" +
                  priceTag +
                "</div>" +
              "</div>" +
              '<h3 class="card-title">' + esc(loc(tool.name)) + "</h3>" +
            "</div>" +
          "</header>" +
          '<p class="card-tagline">' + esc(loc(tool.tagline)) + "</p>" +
          '<div class="card-fns">' + fns + "</div>" +
          '<div class="card-divider" aria-hidden="true"></div>' +
          '<div class="card-meta">' +
            '<div class="card-metric">' +
              '<span class="card-metric-value">' + esc(metric.value) + "</span>" +
              '<span class="card-metric-label">' + esc(loc(metric.label)) + "</span>" +
            "</div>" +
            '<div class="card-price">' +
              '<span class="card-price-main">' + esc(price.main) + "</span>" +
              '<span class="card-price-sub">' + esc(price.sub) + "</span>" +
            "</div>" +
          "</div>" +
          '<div class="card-verify">' + verificationChips(tool) + "</div>" +
          '<footer class="card-foot">' +
            '<div class="card-badges">' + channelBadges(tool) + "</div>" +
            '<div class="card-actions">' +
              (hasApify
                ? '<a class="card-buy" href="' + esc(tool.apify.url) + '" target="_blank" rel="noopener">' +
                    esc(t("card.pay_apify")) + " ($" + esc((tool.pricing || {}).single_usd || "0.02") + ')' +
                    ' <span aria-hidden="true">\u2197</span></a>'
                : "") +
              '<span class="card-open">' + esc(t("card.try_free")) +
                ' <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
              "</span>" +
            "</div>" +
          "</footer>" +
        "</article>"
      );
    }).join("");

    els.grid.innerHTML = html;
    renderFilterResult();
  }

  /* ---------- Rendering: pricing table ---------- */
  function renderPricingTable() {
    if (!els.pricingTbody) return;
    var rows = state.tools.map(function (tool) {
      var p = tool.pricing || {};
      var unitSingle = loc(p.single_unit);
      var single = "$" + p.single_usd + " " + unitSingle.replace(/\s*\(.*\)\s*$/, "");
      var bundle = p.bundle_items === 0 ? t("table.free_only") : "$" + p.bundle_usd + " / " + loc(p.bundle_label);
      var planned = tool.status === "built" ? ' <span class="planned-tag">' + esc(t("table.planned")) + "</span>" : "";
      return (
        "<tr>" +
          "<td>" + esc(loc(tool.name)) + planned + "</td>" +
          "<td>" + esc(p.free_per_day) + "</td>" +
          "<td>" + esc(single) + "</td>" +
          "<td>" + esc(bundle) + "</td>" +
        "</tr>"
      );
    }).join("");
    els.pricingTbody.innerHTML = rows;
  }

  /* ---------- Drawer: configs ---------- */
  function buildConfigs(tool) {
    var id = tool.id;
    var endpoint = tool.mcp_endpoint;
    if (!endpoint) return null;
    var claude = {
      mcpServers: {}
    };
    claude.mcpServers[id] = { command: "npx", args: ["-y", "mcp-remote", endpoint] };
    var cursor = { mcpServers: {} };
    cursor.mcpServers[id] = { url: endpoint };
    var http = { mcpServers: {} };
    http.mcpServers[id] = {
      type: "http",
      url: endpoint,
      headers: { Accept: "application/json, text/event-stream" }
    };
    return {
      claude: { code: JSON.stringify(claude, null, 2), hint: t("connect.claude.hint") },
      cursor: { code: JSON.stringify(cursor, null, 2), hint: t("connect.cursor.hint") },
      http: { code: JSON.stringify(http, null, 2), hint: t("connect.http.hint") }
    };
  }

  function updateConnectPanel() {
    var tool = state.activeTool;
    if (!tool) return;
    $$(".connect-tab", els.connectTabs).forEach(function (tab) {
      var active = tab.getAttribute("data-connect-tab") === state.connectTab;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    var configs = buildConfigs(tool);
    if (!configs) {
      els.connectTabs.style.display = "none";
      els.codeBlock.classList.add("is-empty");
      els.copyConfig.style.display = "none";
      els.connectCode.innerHTML = "";
      els.codeBlock.querySelector(".code-pre").style.display = "none";
      var empty = els.codeBlock.querySelector(".code-empty");
      if (!empty) {
        empty = document.createElement("div");
        empty.className = "code-empty";
        els.codeBlock.appendChild(empty);
      }
      empty.innerHTML = "<b>" + esc(t("drawer.not_deployed_title")) + "</b>" + esc(t("drawer.not_deployed_body"));
      els.connectHint.textContent = "";
      els.endpointRow.hidden = true;
      return;
    }
    // deployed
    els.connectTabs.style.display = "";
    els.codeBlock.classList.remove("is-empty");
    els.copyConfig.style.display = "";
    els.codeBlock.querySelector(".code-pre").style.display = "";
    var emptyEl = els.codeBlock.querySelector(".code-empty");
    if (emptyEl) emptyEl.remove();
    var cfg = configs[state.connectTab] || configs.claude;
    els.connectCode.textContent = cfg.code;
    els.connectHint.textContent = cfg.hint;
    els.endpointUrl.textContent = tool.mcp_endpoint;
    els.endpointRow.hidden = false;
    // Apify line for tool #2
    if (tool.apify && tool.apify.endpoint) {
      els.connectHint.textContent += " " + t("connect.apify_hint") + " " + tool.apify.endpoint;
    }
  }

  /* ---------- Drawer: verification signals ---------- */
  function renderDrawerSignals(tool) {
    if (!els.drawerSignals) return;
    var v = tool.verification || {};
    var reg = v.mcp_registry || {};
    var glama = v.glama || {};
    var ch = tool.channels || [];
    var out = [];
    if (reg.status === "active") {
      out.push('<span class="verify-pill verify-pill-registry">' + badgeIcon("seal-blue", "xs") + esc(t("verify.official_registry")) + " · " + esc(t("verify.active")) + "</span>");
    }
    if (glama.status === "healthy" || glama.ownership === "verified") {
      var glamaParts = [esc(t("verify.glama"))];
      if (glama.ownership === "verified") glamaParts.push(esc(t("registry.glama.ownership")));
      if (glama.status === "healthy") glamaParts.push(esc(t("verify.healthy")));
      var glamaTdqs = tdqsLabel(glama);
      if (glamaTdqs) glamaParts.push(esc(glamaTdqs));
      out.push('<span class="verify-pill verify-pill-live"><img class="glama-mark" src="assets/brand/glama-mark.svg" width="11" height="14" alt="">' + glamaParts.join(" · ") + "</span>");
    }
    if (ch.indexOf("mcpize") !== -1) {
      var mcpizeReview = tool.mcpize_listing === "review_pending";
      out.push('<span class="verify-pill ' + (mcpizeReview ? "verify-pill-pending" : "verify-pill-live") + '">' + badgeIcon(mcpizeReview ? "clock" : "store", "xs") + "MCPize · " + esc(t(mcpizeReview ? "verify.review_pending" : "verify.live")) + "</span>");
    } else if (ch.indexOf("mcpize_scheduled") !== -1) {
      out.push('<span class="verify-pill verify-pill-scheduled">' + badgeIcon("clock", "xs") + "MCPize · " + esc(t("verify.scheduled")) + "</span>");
    } else if (ch.indexOf("mcpize_pending") !== -1) {
      out.push('<span class="verify-pill verify-pill-pending">' + badgeIcon("clock", "xs") + "MCPize · " + esc(t("verify.pending")) + "</span>");
    }
    if (tool.apify && tool.apify.url) {
      out.push('<span class="verify-pill verify-pill-live">' + badgeIcon("bag", "xs") + "Apify Store · " + esc(t("verify.paid_live")) + "</span>");
    }
    if (v.schema) {
      out.push('<span class="verify-pill verify-pill-accent">' + badgeIcon("code", "xs") + esc(t("verify.drawer_schema")) + "</span>");
    }
    els.drawerSignals.innerHTML = out.join("");
  }

  /* ---------- Drawer: full render ---------- */
  function renderDrawer() {
    var tool = state.activeTool;
    if (!tool) return;

    els.drawerIcon.src = arcadeIcon(tool);
    els.drawerIcon.alt = "";
    els.drawerKicker.textContent = toolNumber(tool) + " · " + categoryLabel(tool) + " · " + tool.slug;
    els.drawerTitle.textContent = loc(tool.name);

    // status row
    var statusHtml =
      '<span class="status-pill status-' + esc(tool.status) + '">' + statusIcon(tool.status) + esc(statusLabel(tool.status)) + "</span>" +
      '<span class="drawer-status-note">' + esc(loc(tool.status_note)) + "</span>";
    if (tool.apify && tool.apify.status_label && loc(tool.status_note).toLowerCase().indexOf("apify") === -1) {
      statusHtml += '<span class="drawer-status-note">· ' + esc(loc(tool.apify.status_label)) + "</span>";
    }
    els.drawerStatusRow.innerHTML = statusHtml;
    renderDrawerSignals(tool);

    els.drawerDesc.textContent = loc(tool.description);

    // tools list
    els.drawerTools.innerHTML = (tool.tools || []).map(function (fn) {
      return (
        "<li>" +
          '<code class="fn-name">' + esc(fn.name) + "</code>" +
          '<p class="fn-desc">' + esc(loc(fn.desc)) + "</p>" +
        "</li>"
      );
    }).join("");

    // connect
    updateConnectPanel();

    // pricing
    var p = tool.pricing || {};
    var unit = loc(p.single_unit);
    var bundleLabel = loc(p.bundle_label);
    var chips =
      '<span class="price-chip price-free"><b>' + esc(p.free_per_day) + "</b>" + esc(t("drawer.free")) + " " + esc(t("drawer.per_day")) + "</span>" +
      '<span class="price-chip">' + esc(t("drawer.single")) + " <b>$" + esc(p.single_usd) + "</b> " + esc(unit) + "</span>" +
      (p.bundle_items === 0
        ? '<span class="price-chip price-free">' + esc(t("drawer.free_only")) + "</span>"
        : '<span class="price-chip"><b>$' + esc(p.bundle_usd) + "</b> · " + esc(bundleLabel) + "</span>");
    if (p.free_utility) {
      chips += '<span class="price-chip price-free"><b>' + esc(p.free_utility) + "</b>" + esc(t("drawer.always_free")) + "</span>";
    }
    var notes = "";
    if (p.summary) notes += '<p class="price-note">' + esc(loc(p.summary)) + "</p>";
    if (p.subscription_note) notes += '<p class="price-note">' + esc(loc(p.subscription_note)) + "</p>";
    if (p.note) notes += '<p class="price-note">' + esc(loc(p.note)) + "</p>";
    els.drawerPricing.innerHTML = '<div class="price-chips">' + chips + "</div>" + notes;

    // metrics
    els.drawerMetrics.innerHTML = (tool.test_metrics || []).map(function (m) {
      return (
        '<div class="metric-tile">' +
          '<span class="metric-tile-value">' + esc(m.value) + "</span>" +
          '<span class="metric-tile-label">' + esc(loc(m.label)) + "</span>" +
        "</div>"
      );
    }).join("");

    // limits
    els.drawerLimits.innerHTML = (tool.limits || []).map(function (l) {
      return "<li>" + esc(loc(l)) + "</li>";
    }).join("");

    // links
    var links = [];
    var vf = tool.verification || {};
    var hasApifyCheckout = !!(tool.apify && tool.apify.url);
    if (hasApifyCheckout) {
      links.push('<a class="drawer-link primary drawer-link-apify" href="' + esc(tool.apify.url) + '" target="_blank" rel="noopener">' + esc(t("drawer.pay_apify")) + ' ($' + esc((tool.pricing || {}).single_usd || "0.02") + ') <span aria-hidden="true">↗</span></a>');
    }
    if (tool.mcpize_url) {
      links.push('<a class="drawer-link' + (hasApifyCheckout ? "" : " primary") + '" href="' + esc(tool.mcpize_url) + '" target="_blank" rel="noopener">' + esc(t("drawer.open_mcpize")) + ' <span aria-hidden="true">↗</span></a>');
    }
    if (vf.glama && vf.glama.url && vf.glama.status === "healthy") {
      links.push('<a class="drawer-link drawer-link-glama" href="' + esc(vf.glama.url) + '" target="_blank" rel="noopener"><img class="glama-mark" src="assets/brand/glama-mark.svg" width="9" height="12" alt="">' + esc(t("drawer.open_glama")) + ' <span aria-hidden="true">↗</span></a>');
    }
    if (vf.mcp_registry && vf.mcp_registry.url) {
      links.push('<a class="drawer-link" href="' + esc(vf.mcp_registry.url) + '" target="_blank" rel="noopener">' + esc(t("drawer.open_registry")) + ' <span aria-hidden="true">↗</span></a>');
    }
    if (tool.health_url) {
      links.push('<a class="drawer-link" href="' + esc(tool.health_url) + '" target="_blank" rel="noopener">' + esc(t("drawer.health")) + ' <span aria-hidden="true">↗</span></a>');
    }
    if (tool.mcp_endpoint) {
      links.push('<button type="button" class="drawer-link" id="copy-endpoint-btn">' + esc(t("drawer.copy_endpoint")) + "</button>");
    }
    els.drawerLinks.innerHTML = links.join("");
    var copyEndpointBtn = $("#copy-endpoint-btn");
    if (copyEndpointBtn) {
      copyEndpointBtn.addEventListener("click", function () {
        copyText(tool.mcp_endpoint, function () { showToast(t("toast.copied_endpoint")); });
      });
    }
  }

  /* ---------- Drawer: open / close ---------- */
  function getFocusable(root) {
    return $$('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])', root)
      .filter(function (el) { return el.offsetWidth > 0 || el.offsetHeight > 0 || el === document.activeElement; });
  }

  function openDrawer(toolId, opts) {
    var tool = state.tools.filter(function (x) { return x.id === toolId; })[0];
    if (!tool) return;
    state.activeTool = tool;
    state.connectTab = "claude";
    state.lastFocus = document.activeElement;
    renderDrawer();
    els.drawerRoot.hidden = false;
    document.body.style.overflow = "hidden";
    if (!opts || !opts.fromHash) {
      try { history.replaceState(null, "", "#tool=" + encodeURIComponent(tool.id)); } catch (e) {}
    }
    setTimeout(function () { els.drawerClose.focus(); }, 30);
  }

  function closeDrawer() {
    if (els.drawerRoot.hidden) return;
    els.drawerRoot.hidden = true;
    document.body.style.overflow = "";
    state.activeTool = null;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (state.lastFocus && typeof state.lastFocus.focus === "function") state.lastFocus.focus();
  }

  /* ---------- Events ---------- */
  function resetFilters() {
    state.query = "";
    state.filter = "all";
    if (els.searchInput) els.searchInput.value = "";
    if (els.searchClear) els.searchClear.hidden = true;
    if (els.tabs) {
      $$(".filter-tab", els.tabs).forEach(function (b) {
        var active = b.getAttribute("data-filter") === "all";
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }
    renderCards();
  }

  function bindEvents() {
    // filters
    els.tabs.addEventListener("click", function (ev) {
      var btn = ev.target.closest(".filter-tab");
      if (!btn) return;
      var f = btn.getAttribute("data-filter");
      if (f === state.filter) return;
      state.filter = f;
      $$(".filter-tab", els.tabs).forEach(function (b) {
        var active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      renderCards();
    });

    // live search (terminal command bar)
    if (els.searchInput) {
      els.searchInput.addEventListener("input", function () {
        state.query = els.searchInput.value;
        if (els.searchClear) els.searchClear.hidden = !state.query.length;
        renderCards();
      });
    }
    if (els.searchClear) {
      els.searchClear.addEventListener("click", function () {
        state.query = "";
        if (els.searchInput) {
          els.searchInput.value = "";
          els.searchInput.focus();
        }
        els.searchClear.hidden = true;
        renderCards();
      });
    }
    if (els.commandBar) {
      els.commandBar.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var toolsSec = document.getElementById("tools");
        if (toolsSec) toolsSec.scrollIntoView({ behavior: "smooth", block: "start" });
        renderCards();
      });
    }
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "/" || ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k")) {
        var t = ev.target;
        var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
        if (tag === "input" || tag === "textarea" || (t && t.isContentEditable)) return;
        if (!els.drawerRoot.hidden) return;
        if (els.searchInput) {
          ev.preventDefault();
          els.searchInput.focus();
          if (typeof els.searchInput.scrollIntoView === "function") {
            els.searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }
      }
    });

    // pixel crew quick-open
    if (els.crewGrid) {
      els.crewGrid.addEventListener("click", function (ev) {
        var btn = ev.target.closest("[data-crew-tool]");
        if (btn) openDrawer(btn.getAttribute("data-crew-tool"));
      });
    }

    // cards (click + keyboard) + empty-state reset
    els.grid.addEventListener("click", function (ev) {
      if (ev.target.closest("#empty-reset")) {
        resetFilters();
        return;
      }
      if (ev.target.closest("a")) return;
      var card = ev.target.closest(".tool-card");
      if (card) openDrawer(card.getAttribute("data-tool-id"));
    });
    els.grid.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      if (ev.target.closest("a")) return;
      var card = ev.target.closest(".tool-card");
      if (!card) return;
      ev.preventDefault();
      openDrawer(card.getAttribute("data-tool-id"));
    });

    // drawer close
    els.drawerClose.addEventListener("click", closeDrawer);
    els.drawerRoot.addEventListener("click", function (ev) {
      if (ev.target.hasAttribute && ev.target.hasAttribute("data-drawer-close")) closeDrawer();
    });

    // focus trap + ESC
    document.addEventListener("keydown", function (ev) {
      if (els.drawerRoot.hidden) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        closeDrawer();
        return;
      }
      if (ev.key === "Tab") {
        var focusables = getFocusable(els.drawer);
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (ev.shiftKey && document.activeElement === first) {
          ev.preventDefault();
          last.focus();
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault();
          first.focus();
        } else if (!els.drawer.contains(document.activeElement)) {
          ev.preventDefault();
          first.focus();
        }
      }
    });

    // connect tabs
    els.connectTabs.addEventListener("click", function (ev) {
      var tab = ev.target.closest(".connect-tab");
      if (!tab) return;
      state.connectTab = tab.getAttribute("data-connect-tab");
      updateConnectPanel();
    });

    // copy config
    els.copyConfig.addEventListener("click", function () {
      var text = els.connectCode.textContent;
      if (!text) return;
      copyText(text, function () {
        els.copyConfig.textContent = t("drawer.copied");
        els.copyConfig.classList.add("is-copied");
        showToast(t("toast.copied_config"));
        setTimeout(function () {
          els.copyConfig.textContent = t("drawer.copy");
          els.copyConfig.classList.remove("is-copied");
        }, 1700);
      });
    });

    // compatibility banner: client wordmark -> inline standard MCP config panel
    function closeCompat() {
      state.compatClient = null;
      if (!els.compatPanel) return;
      els.compatPanel.hidden = true;
      els.compatClients.forEach(function (b) {
        b.setAttribute("aria-expanded", "false");
        b.classList.remove("is-active");
      });
    }
    function openCompat(btn) {
      if (!els.compatPanel) return;
      state.compatClient = btn.getAttribute("data-compat-client");
      els.compatClients.forEach(function (b) {
        var on = b === btn;
        b.setAttribute("aria-expanded", on ? "true" : "false");
        b.classList.toggle("is-active", on);
      });
      if (els.compatPanelClient) els.compatPanelClient.textContent = btn.textContent.trim();
      els.compatPanel.hidden = false;
    }
    els.compatClients.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (state.compatClient === btn.getAttribute("data-compat-client")) closeCompat();
        else openCompat(btn);
      });
    });
    if (els.compatClose) els.compatClose.addEventListener("click", closeCompat);
    if (els.compatCopy) els.compatCopy.addEventListener("click", function () {
      if (!els.compatCode) return;
      var text = els.compatCode.textContent;
      if (!text) return;
      copyText(text, function () {
        els.compatCopy.textContent = t("compat.copied");
        els.compatCopy.classList.add("is-copied");
        showToast(t("toast.copied_compat"));
        setTimeout(function () {
          els.compatCopy.textContent = t("compat.copy");
          els.compatCopy.classList.remove("is-copied");
        }, 1700);
      });
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && state.compatClient) closeCompat();
    });

    // language toggle
    $$("[data-lang-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-lang-btn");
        if (next === state.lang) return;
        setLang(next);
        showToast(next === "ko" ? t("toast.lang_ko") : t("toast.lang_en"));
      });
    });

    // hash change (deep links)
    window.addEventListener("hashchange", function () {
      var id = parseToolHash();
      if (id && !state.activeTool) openDrawer(id, { fromHash: true });
    });
  }

  function parseToolHash() {
    var m = /[#&]tool=([^&]+)/.exec(location.hash || "");
    return m ? decodeURIComponent(m[1]) : null;
  }

  function setLang(lang) {
    state.lang = lang === "ko" ? "ko" : "en";
    try { localStorage.setItem(STORAGE_KEY, state.lang); } catch (e) {}
    applyStaticText();
    if (state.tools.length) {
      renderCards();
      renderPricingTable();
      if (state.activeTool) renderDrawer();
    }
  }

  /* ---------- Boot ---------- */
  function init() {
    cacheEls();
    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    state.lang = saved === "ko" ? "ko" : "en";
    applyStaticText();
    bindEvents();

    fetch(DATA_URL, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        state.meta = data.meta || {};
        state.tools = (data.tools || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
        renderCounts();
        renderCards();
        renderPricingTable();
        var id = parseToolHash();
        if (id) openDrawer(id, { fromHash: true });
      })
      .catch(function (err) {
        if (els.grid) els.grid.innerHTML = '<p class="noscript-note">' + esc(t("error.load")) + "</p>";
        if (window.console && console.error) console.error("[hub] data load failed:", err);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
