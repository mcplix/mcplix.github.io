/* ==========================================================================
   MCPLIX Tool Hub — Free 1-click SEO / Open Graph / WCAG audit widget
   - Calls the live stateless Streamable HTTP MCP server from the browser
     (POST https://web-seo-a11y-mcp.onrender.com/mcp, JSON-RPC 2.0, CORS *)
   - No login, no API key, no cookies, no storage. The URL you type is sent
     to the MCPLIX audit server on Render (US) to fetch the page.
   - Renders a shareable receipt card + canvas PNG + copyable summary.
   ========================================================================== */
(function () {
  "use strict";

  var ENDPOINT = "https://web-seo-a11y-mcp.onrender.com/mcp";
  var HEALTH_URL = "https://web-seo-a11y-mcp.onrender.com/health";
  var TIMEOUT_MS = 90000;
  var SITE = "https://mcplix.github.io/";
  var SAMPLES = [
    { label: "flopdesk", url: "https://imloveleejoy-code.github.io/flopdesk/" },
    { label: "example.com", url: "https://example.com" }
  ];

  var S = {
    en: {
      eyebrow: "FREE · NO LOGIN · NO INSTALL",
      title: "Check any URL: SEO, Open Graph & WCAG in one click.",
      sub: "Paste a public page. This page calls the live MCPLIX Web SEO & WCAG MCP server straight from your browser and returns a 0–100 receipt card — issues, fixes and what a static check cannot verify.",
      url_label: "Public page URL to audit",
      placeholder: "https://your-site.com",
      run: "Run free audit",
      running: "Auditing…",
      samples: "Try one:",
      privacy: "Your URL is sent to the MCPLIX audit server on Render (US) to fetch the page. This page stores nothing and sets no cookies.",
      cta: "Add this audit to your own AI — 30-second setup",
      status_wake: "Calling the live server. The first call after idle can take up to ~60 s while Render wakes the free instance.",
      status_done: "Received the receipt from the live server.",
      elapsed: "elapsed",
      err_invalid: "Enter a public http(s) URL, for example https://example.com.",
      err_private: "That address is private or loopback — only public http(s) URLs on ports 80/443 can be audited.",
      err_timeout: "The audit server did not answer in time. Try again in a moment.",
      err_rate: "The free server allows 60 calls a minute per network. Wait about {s} seconds and try again.",
      err_network: "Could not reach the audit server. Check your connection and try again.",
      err_http: "The page could not be fetched. {msg}",
      err_too_large: "That page is larger than the 2 MB limit.",
      err_server: "The audit engine returned an error. Try again in a moment.",
      err_generic: "Something went wrong while auditing that URL.",
      res_verdict_pass: "PASS",
      res_verdict_fix: "NEEDS FIX",
      res_verdict_unverified: "UNVERIFIED",
      res_score: "Score",
      res_outof: "/ 100",
      res_audited: "audited live",
      res_breakdown: "Breakdown",
      res_seo: "SEO",
      res_social: "Social / OG",
      res_a11y: "Accessibility",
      res_links: "Links",
      res_issues: "Issues",
      res_clean: "No issues found in the static checks.",
      res_fixes: "Fix first",
      res_unverified: "Unverified (static HTML limits)",
      res_unverified_note: "JavaScript is not executed and external stylesheets are not fetched — JS-rendered DOM and computed CSS contrast are honestly listed as unverified.",
      res_raw: "View raw JSON receipt",
      res_copy: "Copy summary",
      res_copied: "Copied",
      res_download: "Download card (PNG)",
      res_share: "Share link",
      res_again: "Audit another URL",
      res_share_title: "MCPLIX free SEO / OG / WCAG audit",
      res_toast_copied: "Summary copied to clipboard",
      res_toast_link: "Share link copied to clipboard",
      res_toast_png: "Card PNG saved",
      res_toast_png_fail: "Could not save the PNG — use Copy summary instead.",
      res_issue_more: "more issues in the raw receipt",
      res_title_fallback: "(no <title> found)",
      res_window: "No login · no API key · 3 free calls a day",
      sev_high: "HIGH",
      sev_medium: "MEDIUM",
      sev_low: "LOW",
      sev_info: "INFO"
    },
    ko: {
      eyebrow: "무료 · 로그인 0 · 설치 0",
      title: "URL 하나로 SEO·Open Graph·WCAG를 한 번에 검사.",
      sub: "공개 페이지 주소를 넣으면 이 페이지가 브라우저에서 곧바로 MCPLIX Web SEO & WCAG MCP 서버를 호출해 0–100점 영수증 카드를 돌려줍니다. 문제, 수정안, 정적 검사로 확인할 수 없는 항목까지 그대로 보여줍니다.",
      url_label: "검사할 공개 페이지 URL",
      placeholder: "https://your-site.com",
      run: "무료 검사 실행",
      running: "검사 중…",
      samples: "예시:",
      privacy: "입력한 URL은 페이지를 읽어오기 위해 Render(미국)의 MCPLIX 검사 서버로 전송됩니다. 이 페이지는 아무것도 저장하지 않고 쿠키도 쓰지 않습니다.",
      cta: "내 AI에 이 검사를 붙이기 — 30초 연결",
      status_wake: "라이브 서버를 호출하는 중입니다. 유휴 후 첫 호출은 Render 무료 인스턴스가 깨어나는 동안 최대 ~60초 걸릴 수 있습니다.",
      status_done: "라이브 서버에서 영수증을 받았습니다.",
      elapsed: "경과",
      err_invalid: "공개 http(s) URL을 입력해 주세요. 예: https://example.com",
      err_private: "사설·루프백 주소는 검사할 수 없습니다. 공개 http(s) URL(80/443 포트)만 가능합니다.",
      err_timeout: "검사 서버가 제때 응답하지 않았습니다. 잠시 후 다시 시도해 주세요.",
      err_rate: "무료 서버는 네트워크당 분당 60회까지 허용합니다. 약 {s}초 뒤에 다시 시도해 주세요.",
      err_network: "검사 서버에 연결하지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.",
      err_http: "페이지를 불러오지 못했습니다. {msg}",
      err_too_large: "페이지가 2 MB 제한을 넘습니다.",
      err_server: "검사 엔진이 오류를 반환했습니다. 잠시 후 다시 시도해 주세요.",
      err_generic: "URL을 검사하는 중 문제가 생겼습니다.",
      res_verdict_pass: "통과",
      res_verdict_fix: "수정 필요",
      res_verdict_unverified: "확인 불가",
      res_score: "점수",
      res_outof: "/ 100",
      res_audited: "라이브 감사",
      res_breakdown: "항목별 점수",
      res_seo: "SEO",
      res_social: "소셜 / OG",
      res_a11y: "접근성",
      res_links: "링크",
      res_issues: "문제",
      res_clean: "정적 검사에서 문제를 찾지 못했습니다.",
      res_fixes: "먼저 고칠 것",
      res_unverified: "확인 불가 (정적 HTML 한계)",
      res_unverified_note: "JavaScript를 실행하지 않고 외부 스타일시트도 가져오지 않습니다. JS로 렌더링된 DOM과 계산된 CSS 대비는 정직하게 '확인 불가'로 표시합니다.",
      res_raw: "원본 JSON 영수증 보기",
      res_copy: "요약 복사",
      res_copied: "복사됨",
      res_download: "카드 PNG 저장",
      res_share: "공유 링크",
      res_again: "다른 URL 검사",
      res_share_title: "MCPLIX 무료 SEO / OG / WCAG 감사",
      res_toast_copied: "요약을 클립보드에 복사했습니다",
      res_toast_link: "공유 링크를 클립보드에 복사했습니다",
      res_toast_png: "카드 PNG를 저장했습니다",
      res_toast_png_fail: "PNG를 저장하지 못했습니다 — '요약 복사'를 이용해 주세요.",
      res_issue_more: "개 문제 더 있음 (원본 영수증 참고)",
      res_title_fallback: "(<title> 없음)",
      res_window: "로그인 0 · API 키 0 · 하루 3회 무료",
      sev_high: "높음",
      sev_medium: "보통",
      sev_low: "낮음",
      sev_info: "정보"
    }
  };

  var state = { lang: "en", running: false, receipt: null, auditUrl: "", error: null, controller: null, startedAt: 0, timer: null };

  function $(id) { return document.getElementById(id); }
  function t(key) {
    var d = S[state.lang] || S.en;
    return (key in d) ? d[key] : (S.en[key] || key);
  }
  function fmt(str, vars) {
    return String(str).replace(/\{(\w+)\}/g, function (_, k) { return vars && k in vars ? vars[k] : ""; });
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function normalizeUrl(raw) {
    var v = String(raw || "").trim();
    if (!v) return "";
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) v = "https://" + v;
    return v;
  }
  function domainOf(u) {
    try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; }
  }

  function applyStrings() {
    var root = $("audit");
    if (!root) return;
    root.querySelectorAll("[data-audit-i18n]").forEach(function (el) {
      var k = el.getAttribute("data-audit-i18n");
      el.textContent = t(k);
    });
    var input = $("audit-url");
    if (input) input.setAttribute("placeholder", t("placeholder"));
    var run = $("audit-run");
    if (run && !state.running) run.textContent = t("run");
    var lbl = $("audit-url-label");
    if (lbl) lbl.textContent = t("url_label");
    if (state.receipt) renderResult();
    if (state.error) renderError(state.error);
  }

  function currentLang() {
    var l = document.documentElement.getAttribute("data-lang");
    return l === "ko" ? "ko" : "en";
  }

  function setStatus(html) {
    var el = $("audit-status");
    if (!el) return;
    if (!html) { el.hidden = true; el.innerHTML = ""; return; }
    el.hidden = false;
    el.innerHTML = html;
  }

  function startTimer() {
    state.startedAt = Date.now();
    var el = $("audit-status");
    if (state.timer) clearInterval(state.timer);
    state.timer = setInterval(function () {
      var tEl = $("audit-elapsed");
      if (!tEl || !el) return;
      var s = Math.round((Date.now() - state.startedAt) / 1000);
      tEl.textContent = s + "s";
    }, 250);
  }
  function stopTimer() {
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
  }

  function setRunning(on) {
    state.running = on;
    var run = $("audit-run");
    var input = $("audit-url");
    var again = $("audit-again");
    if (run) {
      run.disabled = on;
      run.textContent = on ? t("running") : t("run");
      run.classList.toggle("is-loading", on);
    }
    if (input) input.disabled = on;
    if (again) again.disabled = on;
  }

  function showError(code, extra) {
    state.error = { code: code, extra: extra || null };
    renderError(state.error);
  }

  function renderError(err) {
    var box = $("audit-error");
    if (!box) return;
    var msg = "";
    if (err.code === "err_rate") msg = fmt(t("err_rate"), { s: (err.extra && err.extra.retry) || 60 });
    else if (err.code === "err_http") msg = fmt(t("err_http"), { msg: (err.extra && err.extra.msg) || "" });
    else msg = t(err.code || "err_generic");
    box.hidden = false;
    box.setAttribute("role", "alert");
    box.innerHTML =
      '<span class="audit-error-ic" aria-hidden="true">!</span>' +
      '<div><p class="audit-error-title">' + esc(msg) + "</p>" +
      (err.extra && err.extra.code ? '<p class="audit-error-code">error_code: <code>' + esc(err.extra.code) + "</code></p>" : "") +
      "</div>";
  }
  function clearError() {
    state.error = null;
    var box = $("audit-error");
    if (box) { box.hidden = true; box.innerHTML = ""; }
  }

  /* ---------- Network ---------- */
  function parseSse(text) {
    // Some Streamable HTTP servers answer with text/event-stream; pull the JSON-RPC payload.
    var out = null;
    text.split(/\r?\n/).forEach(function (line) {
      if (line.indexOf("data:") === 0) {
        var chunk = line.slice(5).trim();
        if (!chunk) return;
        try { var d = JSON.parse(chunk); if (d && (d.result || d.error)) out = d; } catch (e) {}
      }
    });
    return out;
  }

  function callAudit(url, signal) {
    var body = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "audit_web_page", arguments: { url: url, check_links: true } }
    });
    return fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json, text/event-stream" },
      body: body,
      signal: signal
    }).then(function (res) {
      var ct = (res.headers.get("content-type") || "").toLowerCase();
      var retryAfter = parseInt(res.headers.get("retry-after") || "60", 10) || 60;
      return res.text().then(function (text) {
        var data = null;
        if (ct.indexOf("text/event-stream") !== -1) data = parseSse(text);
        if (!data) { try { data = JSON.parse(text); } catch (e) { data = null; } }
        if (res.status === 429) {
          var e = new Error("rate_limited");
          e.code = "err_rate";
          e.retry = (data && data.error && data.error.data && data.error.data.retry_after_seconds) || retryAfter;
          throw e;
        }
        if (!res.ok && !data) {
          var he = new Error("HTTP " + res.status);
          he.code = "err_network";
          throw he;
        }
        if (!data) {
          var pe = new Error("bad response");
          pe.code = "err_server";
          throw pe;
        }
        if (data.error) {
          var re = new Error(data.error.message || "rpc error");
          re.code = "err_server";
          re.rpc = data.error;
          throw re;
        }
        var result = data.result || {};
        var txt = (result.content && result.content[0] && result.content[0].text) || "";
        var receipt = null;
        try { receipt = JSON.parse(txt); } catch (e) {}
        if (!receipt && result.structuredContent) receipt = result.structuredContent;
        if (!receipt) {
          var ne = new Error("no receipt");
          ne.code = "err_server";
          throw ne;
        }
        return receipt;
      });
    });
  }

  function classifyReceipt(receipt) {
    if (!receipt || receipt.status === "error" || receipt.verdict == null) {
      var code = receipt && receipt.error_code;
      var map = {
        invalid_url: "err_invalid",
        blocked_private_ip: "err_private",
        timeout: "err_timeout",
        too_large: "err_too_large",
        http_error: "err_http",
        invalid_arguments: "err_invalid"
      };
      return { code: map[code] || "err_generic", extra: { code: code || null, msg: (receipt && receipt.error_message) || "" } };
    }
    return null;
  }

  /* ---------- Run ---------- */
  function runAudit(rawUrl) {
    if (state.running) return;
    clearError();
    var url = normalizeUrl(rawUrl != null ? rawUrl : ($("audit-url") && $("audit-url").value));
    if (!url) { showError("err_invalid"); return; }
    var parsed;
    try { parsed = new URL(url); } catch (e) { showError("err_invalid"); return; }
    if (!/^https?:$/.test(parsed.protocol)) { showError("err_invalid"); return; }
    if ($("audit-url")) $("audit-url").value = url;
    state.receipt = null;
    state.auditUrl = url;
    if ($("audit-result")) $("audit-result").hidden = true;
    setRunning(true);
    setStatus(
      '<span class="audit-spinner" aria-hidden="true"></span>' +
      '<span class="audit-status-text">' + esc(t("status_wake")) + "</span>" +
      '<span class="audit-elapsed-wrap">' + esc(t("elapsed")) + " <b id=\"audit-elapsed\">0s</b></span>"
    );
    startTimer();

    // Warm the page silently via history so the result is shareable as a link.
    try {
      var u = new URL(location.href);
      u.searchParams.set("audit", url);
      history.replaceState(null, "", u.pathname + u.search + "#audit");
    } catch (e) {}

    state.controller = ("AbortController" in window) ? new AbortController() : null;
    var timedOut = false;
    var to = setTimeout(function () {
      timedOut = true;
      if (state.controller) state.controller.abort();
    }, TIMEOUT_MS);

    callAudit(url, state.controller ? state.controller.signal : undefined)
      .then(function (receipt) {
        clearTimeout(to);
        stopTimer();
        var err = classifyReceipt(receipt);
        if (err) {
          state.error = err;
          renderError(err);
          setRunning(false);
          setStatus("");
          return;
        }
        state.receipt = receipt;
        state.auditUrl = receipt.url || url;
        setRunning(false);
        setStatus('<span class="audit-ok-dot" aria-hidden="true"></span><span class="audit-status-text">' + esc(t("status_done")) + "</span>");
        renderResult();
        var res = $("audit-result");
        if (res) {
          res.hidden = false;
          res.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      })
      .catch(function (e) {
        clearTimeout(to);
        stopTimer();
        setRunning(false);
        setStatus("");
        if (timedOut) { showError("err_timeout"); return; }
        if (e && e.name === "AbortError") { showError("err_timeout"); return; }
        if (e && e.code && t(e.code) !== e.code) {
          if (e.code === "err_http") showError("err_http", { msg: e.message });
          else state.error = { code: e.code, extra: { retry: e.retry || 60 } }, renderError(state.error);
          return;
        }
        showError("err_network");
      });
  }

  /* ---------- Rendering ---------- */
  function verdictKey(v) {
    if (v === "pass") return "res_verdict_pass";
    if (v === "unverified") return "res_verdict_unverified";
    return "res_verdict_fix";
  }
  function verdictClass(v) {
    if (v === "pass") return "pass";
    if (v === "unverified") return "unverified";
    return "fix";
  }
  function sevKey(s) {
    s = String(s || "").toLowerCase();
    if (s === "high" || s === "critical") return "sev_high";
    if (s === "medium") return "sev_medium";
    if (s === "low") return "sev_low";
    return "sev_info";
  }
  function bd(receipt, key) {
    var b = (receipt && receipt.breakdown) || {};
    var x = b[key] || { earned: 0, max: 0 };
    return { earned: Number(x.earned) || 0, max: Number(x.max) || 0 };
  }

  function renderResult() {
    var box = $("audit-result");
    var r = state.receipt;
    if (!box || !r) return;
    var url = state.auditUrl;
    var host = domainOf(url);
    var vk = verdictClass(r.verdict);
    var sc = (r.score == null) ? "–" : String(r.score);
    var pct = Math.max(0, Math.min(100, Number(r.score) || 0));
    var circ = 2 * Math.PI * 52;
    var dash = (pct / 100) * circ;
    var issues = (r.issues || []).slice(0, 5);
    var issuesTotal = Number(r.issues_total) || (r.issues || []).length;
    var unv = r.unverified || [];
    var title = (r.summary && r.summary.title) || t("res_title_fallback");
    var parts = [
      { k: "seo", label: t("res_seo") },
      { k: "social", label: t("res_social") },
      { k: "a11y", label: t("res_a11y") },
      { k: "links", label: t("res_links") }
    ];
    var barsHtml = parts.map(function (p) {
      var b = bd(r, p.k);
      var w = b.max ? Math.round((b.earned / b.max) * 100) : 0;
      return '<div class="audit-bar-row">' +
        '<span class="audit-bar-label">' + esc(p.label) + "</span>" +
        '<span class="audit-bar-track"><span class="audit-bar-fill audit-bar-' + p.k + '" style="width:' + w + '%"></span></span>' +
        '<span class="audit-bar-val">' + b.earned + "<em>/" + b.max + "</em></span>" +
        "</div>";
    }).join("");

    var issuesHtml = issues.length ? issues.map(function (it) {
      return '<li class="audit-issue sev-' + (it.severity || "low") + '">' +
        '<span class="audit-sev">' + esc(t(sevKey(it.severity))) + "</span>" +
        '<div class="audit-issue-body">' +
          '<p class="audit-issue-actual">' + esc(it.actual || it.rule || "") + "</p>" +
          (it.fix ? '<p class="audit-issue-fix">' + esc(it.fix) + "</p>" : "") +
        "</div>" +
        '<span class="audit-issue-cat">' + esc(it.category || "") + "</span>" +
        "</li>";
    }).join("") : '<li class="audit-clean">' + esc(t("res_clean")) + "</li>";

    var moreLine = issuesTotal > issues.length
      ? '<p class="audit-more">+' + (issuesTotal - issues.length) + " " + esc(t("res_issue_more")) + "</p>"
      : "";

    var unvHtml = "";
    if (unv.length) {
      unvHtml = '<div class="audit-unverified">' +
        '<h4>' + esc(t("res_unverified")) + ' <span class="audit-unv-count">' + unv.length + "</span></h4>" +
        '<p class="audit-unv-note">' + esc(t("res_unverified_note")) + "</p>" +
        '<ul class="audit-unv-list">' + unv.slice(0, 5).map(function (u) {
          return "<li><code>" + esc(u.item || "") + "</code> — " + esc(u.reason || "") + "</li>";
        }).join("") + "</ul>" +
        "</div>";
    }

    var rawText = JSON.stringify(r, null, 2);

    box.innerHTML =
      '<article class="audit-card audit-card-' + vk + '" aria-labelledby="audit-card-title">' +
        '<header class="audit-card-head">' +
          '<div class="audit-card-id">' +
            '<p class="audit-card-kicker"><span class="audit-live-dot" aria-hidden="true"></span> MCPLIX · ' + esc(t("res_audited")) + ' · ' + esc(new Date().toLocaleDateString(state.lang === "ko" ? "ko-KR" : "en-US", { year: "numeric", month: "short", day: "numeric" })) + "</p>" +
            '<h3 id="audit-card-title" class="audit-card-domain">' + esc(host) + "</h3>" +
            '<p class="audit-card-title">' + esc(title) + "</p>" +
          "</div>" +
          '<div class="audit-score-wrap">' +
            '<svg class="audit-ring" viewBox="0 0 120 120" aria-hidden="true">' +
              '<circle cx="60" cy="60" r="52" class="audit-ring-bg"></circle>' +
              '<circle cx="60" cy="60" r="52" class="audit-ring-fg" stroke-dasharray="' + dash.toFixed(1) + " " + circ.toFixed(1) + '" transform="rotate(-90 60 60)"></circle>' +
            "</svg>" +
            '<div class="audit-score-num"><b>' + esc(sc) + "</b><span>" + esc(t("res_outof")) + "</span></div>" +
          "</div>" +
        "</header>" +
        '<div class="audit-card-verdict-row">' +
          '<span class="audit-verdict audit-verdict-' + vk + '">' + esc(t(verdictKey(r.verdict))) + "</span>" +
          '<span class="audit-card-url">' + esc(url) + "</span>" +
          '<a class="audit-card-open" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">↗</a>' +
        "</div>" +
        '<div class="audit-card-body">' +
          '<section class="audit-breakdown" aria-label="' + esc(t("res_breakdown")) + '"><h4>' + esc(t("res_breakdown")) + "</h4>" + barsHtml + "</section>" +
          '<section class="audit-issues-sec" aria-label="' + esc(t("res_issues")) + '"><h4>' + esc(t("res_issues")) + ' <span class="audit-count">' + issuesTotal + "</span></h4>" +
            '<ul class="audit-issues">' + issuesHtml + "</ul>" + moreLine +
          "</section>" +
        "</div>" +
        unvHtml +
        '<div class="audit-card-actions">' +
          '<button type="button" class="btn btn-primary audit-act-copy" id="audit-copy">' + esc(t("res_copy")) + "</button>" +
          '<button type="button" class="btn btn-ghost audit-act-png" id="audit-png">' + esc(t("res_download")) + "</button>" +
          '<button type="button" class="btn btn-ghost audit-act-share" id="audit-share">' + esc(t("res_share")) + "</button>" +
          '<button type="button" class="btn btn-ghost audit-act-again" id="audit-again">' + esc(t("res_again")) + "</button>" +
        "</div>" +
        '<details class="audit-raw"><summary>' + esc(t("res_raw")) + "</summary><pre tabindex=\"0\"><code>" + esc(rawText) + "</code></pre></details>" +
        '<footer class="audit-card-foot">' + esc(t("res_window")) + " · mcplix.github.io</footer>" +
      "</article>";

    var copyBtn = $("audit-copy");
    if (copyBtn) copyBtn.addEventListener("click", function () { copySummary(); });
    var pngBtn = $("audit-png");
    if (pngBtn) pngBtn.addEventListener("click", function () { downloadCard(); });
    var shareBtn = $("audit-share");
    if (shareBtn) shareBtn.addEventListener("click", function () { shareLink(); });
    var againBtn = $("audit-again");
    if (againBtn) againBtn.addEventListener("click", function () {
      var input = $("audit-url");
      if (input) { input.focus(); input.select(); window.scrollTo({ top: (input.getBoundingClientRect().top + window.pageYOffset) - 140, behavior: "smooth" }); }
    });
  }

  function shareUrlFor(url) {
    return SITE + "?audit=" + encodeURIComponent(url) + "#audit";
  }

  function summaryText() {
    var r = state.receipt;
    if (!r) return "";
    var lines = [];
    lines.push("MCPLIX free SEO / OG / WCAG audit — " + state.auditUrl);
    lines.push("Score: " + r.score + "/100 · verdict: " + t(verdictKey(r.verdict)));
    lines.push("SEO " + bd(r, "seo").earned + "/40 · Social " + bd(r, "social").earned + "/20 · A11y " + bd(r, "a11y").earned + "/25 · Links " + bd(r, "links").earned + "/15");
    var issues = (r.issues || []).slice(0, 5);
    if (issues.length) {
      lines.push("Issues (" + (r.issues_total || issues.length) + "):");
      issues.forEach(function (it) { lines.push("- [" + (it.severity || "low") + "] " + (it.actual || it.rule || "")); });
    }
    if (r.fixes && r.fixes.length) {
      lines.push("Fix first:");
      r.fixes.slice(0, 3).forEach(function (f) { lines.push("- " + f); });
    }
    lines.push("Unverified (static HTML): " + (r.unverified || []).length + " items");
    lines.push("Live report: " + shareUrlFor(state.auditUrl));
    return lines.join("\n");
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function flashToast(msg) {
    var el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(flashToast._t);
    flashToast._t = setTimeout(function () { el.classList.remove("is-visible"); }, 2200);
  }

  function copySummary() {
    copyToClipboard(summaryText()).then(function (ok) {
      var btn = $("audit-copy");
      if (btn) { btn.textContent = ok ? t("res_copied") : t("res_copy"); setTimeout(function () { btn.textContent = t("res_copy"); }, 1600); }
      flashToast(ok ? t("res_toast_copied") : t("res_copy"));
    });
  }

  function shareLink() {
    var url = shareUrlFor(state.auditUrl);
    var r = state.receipt;
    var text = "MCPLIX free audit: " + (r ? r.score + "/100" : "") + " for " + domainOf(state.auditUrl);
    if (navigator.share) {
      navigator.share({ title: t("res_share_title"), text: text, url: url }).catch(function () {});
      return;
    }
    copyToClipboard(url).then(function (ok) {
      flashToast(ok ? t("res_toast_link") : url);
    });
  }

  /* ---------- Canvas share card (1200×630 PNG) ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fitText(ctx, text, maxW) {
    var s = String(text || "");
    if (ctx.measureText(s).width <= maxW) return s;
    var lo = 0, hi = s.length;
    while (lo < hi) {
      var mid = Math.ceil((lo + hi) / 2);
      if (ctx.measureText(s.slice(0, mid) + "…").width <= maxW) lo = mid; else hi = mid - 1;
    }
    return s.slice(0, lo) + "…";
  }

  function fitFont(ctx, weight, text, maxW, family, startPx, minPx) {
    var px = startPx;
    while (px > minPx) {
      ctx.font = weight + " " + px + "px " + family;
      if (ctx.measureText(String(text || "")).width <= maxW) return px;
      px -= 2;
    }
    ctx.font = weight + " " + minPx + "px " + family;
    return minPx;
  }

  function drawCard() {
    var r = state.receipt;
    var canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    var ctx = canvas.getContext("2d");
    var ko = state.lang === "ko";
    var pixel = '"Galmuri11", "Silkscreen", "JetBrains Mono", monospace';
    var body = '"Inter", "Pretendard", sans-serif';

    // background
    var g = ctx.createLinearGradient(0, 0, 1200, 630);
    g.addColorStop(0, "#141236");
    g.addColorStop(0.6, "#1C1648");
    g.addColorStop(1, "#241A5C");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1200, 630);

    // stars (deterministic)
    var seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = 0; i < 140; i++) {
      var sx = Math.floor(rnd() * 1200), sy = Math.floor(rnd() * 630);
      var sr = rnd();
      ctx.fillStyle = sr > 0.85 ? "rgba(253,224,71,0.75)" : sr > 0.5 ? "rgba(196,206,250,0.55)" : "rgba(196,206,250,0.28)";
      var sz = sr > 0.9 ? 3 : 2;
      ctx.fillRect(sx, sy, sz, sz);
    }

    // frame
    ctx.strokeStyle = "rgba(184,196,248,0.32)";
    ctx.lineWidth = 2;
    roundRect(ctx, 28, 28, 1144, 574, 26);
    ctx.stroke();

    // header
    ctx.fillStyle = "#5EEAD4";
    ctx.fillRect(62, 60, 14, 14);
    ctx.fillStyle = "#9BA6C6";
    ctx.font = "700 18px " + pixel;
    ctx.fillText("MCPLIX  ·  FREE SEO / OG / WCAG AUDIT", 90, 75);

    // verdict chip (top right)
    var vk = verdictClass(r.verdict);
    var chip = { pass: { bg: "rgba(74,222,128,0.18)", bd: "#4ADE80", fg: "#86EFAC" }, fix: { bg: "rgba(252,211,77,0.18)", bd: "#FCD34D", fg: "#FDE68A" }, unverified: { bg: "rgba(125,211,252,0.18)", bd: "#7DD3FC", fg: "#BAE6FD" } }[vk];
    ctx.font = "700 20px " + pixel;
    var vt = t(verdictKey(r.verdict));
    var vtw = ctx.measureText(vt).width;
    var chipX = 1200 - 62 - (vtw + 44);
    roundRect(ctx, chipX, 54, vtw + 44, 42, 21);
    ctx.fillStyle = chip.bg;
    ctx.fill();
    ctx.strokeStyle = chip.bd;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = chip.fg;
    ctx.fillText(vt, chipX + 22, 82);

    // domain + title (left column)
    var host = domainOf(state.auditUrl);
    var domPx = fitFont(ctx, "700", host, 640, pixel, 46, 30);
    ctx.fillStyle = "#F4F6FC";
    ctx.fillText(fitText(ctx, host, 640), 62, 152);
    ctx.fillStyle = "#C9D1E8";
    ctx.font = "500 21px " + body;
    ctx.fillText(fitText(ctx, (r.summary && r.summary.title) || t("res_title_fallback"), 640), 62, 188);

    // breakdown bars (left column)
    var parts = [
      { k: "seo", label: t("res_seo"), color: "#7DD3FC" },
      { k: "social", label: t("res_social"), color: "#A78BFA" },
      { k: "a11y", label: t("res_a11y"), color: "#5EEAD4" },
      { k: "links", label: t("res_links"), color: "#4ADE80" }
    ];
    var bx = 62, by = 228, rowH = 44;
    parts.forEach(function (p, idx) {
      var b = bd(r, p.k);
      var y = by + idx * rowH;
      ctx.font = "600 19px " + body;
      ctx.fillStyle = "#C9D1E8";
      ctx.fillText(p.label, bx, y + 14);
      ctx.fillStyle = "rgba(184,196,248,0.14)";
      roundRect(ctx, bx + 150, y, 340, 16, 8);
      ctx.fill();
      var w = b.max ? Math.max(4, Math.round((b.earned / b.max) * 340)) : 4;
      ctx.fillStyle = p.color;
      roundRect(ctx, bx + 150, y, w, 16, 8);
      ctx.fill();
      ctx.fillStyle = "#F4F6FC";
      ctx.font = "700 19px " + pixel;
      ctx.fillText(b.earned + "/" + b.max, bx + 508, y + 14);
    });

    // score ring (right column, above issues)
    var cx = 920, cy = 178, rad = 56;
    var pct = Math.max(0, Math.min(100, Number(r.score) || 0));
    ctx.lineWidth = 12;
    ctx.strokeStyle = "rgba(184,196,248,0.16)";
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = vk === "pass" ? "#4ADE80" : vk === "unverified" ? "#7DD3FC" : "#FCD34D";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + (pct / 100) * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#F4F6FC";
    ctx.font = "700 52px " + pixel;
    ctx.textAlign = "center";
    ctx.fillText(String(r.score == null ? "–" : r.score), cx, cy + 12);
    ctx.font = "500 16px " + body;
    ctx.fillStyle = "#9BA6C6";
    ctx.fillText("/ 100", cx, cy + 34);
    ctx.textAlign = "left";

    // issues (right column, below the ring)
    var issues = (r.issues || []).slice(0, 3);
    ctx.font = "700 17px " + pixel;
    ctx.fillStyle = "#9BA6C6";
    ctx.fillText(t("res_issues").toUpperCase() + " · " + (r.issues_total || issues.length), 736, 276);
    ctx.font = "500 19px " + body;
    issues.forEach(function (it, idx) {
      var y = 300 + idx * 58;
      ctx.fillStyle = "rgba(184,196,248,0.08)";
      roundRect(ctx, 726, y - 24, 412, 50, 12);
      ctx.fill();
      ctx.fillStyle = it.severity === "high" ? "#FB7185" : it.severity === "medium" ? "#FCD34D" : "#7DD3FC";
      ctx.fillRect(740, y - 8, 8, 20);
      ctx.fillStyle = "#E7EBF7";
      ctx.fillText(fitText(ctx, it.actual || it.rule || "", 374), 758, y + 8);
    });
    if (!issues.length) {
      ctx.fillStyle = "#86EFAC";
      ctx.font = "600 20px " + body;
      ctx.fillText(t("res_clean"), 736, 316);
    }

    // unverified line + footer
    ctx.fillStyle = "#9BA6C6";
    ctx.font = "500 17px " + body;
    var unv = (r.unverified || []).length;
    ctx.fillText(t("res_unverified") + ": " + unv + " · " + (ko ? "정적 HTML 한계를 그대로 표시" : "static HTML limits shown honestly"), 62, 470);

    ctx.fillStyle = "rgba(184,196,248,0.22)";
    ctx.fillRect(62, 506, 1076, 2);
    ctx.fillStyle = "#C4CEFA";
    ctx.font = "700 19px " + pixel;
    ctx.fillText("mcplix.github.io", 62, 552);
    ctx.fillStyle = "#9BA6C6";
    ctx.font = "500 17px " + body;
    ctx.textAlign = "right";
    ctx.fillText(t("res_window"), 1138, 552);
    ctx.textAlign = "left";

    return canvas;
  }

  function downloadCard() {
    try {
      var canvas = drawCard();
      canvas.toBlob(function (blob) {
        if (!blob) { flashToast(t("res_toast_png_fail")); return; }
        var a = document.createElement("a");
        var host = domainOf(state.auditUrl).replace(/[^a-z0-9.-]/gi, "");
        a.download = "mcplix-audit-" + host + ".png";
        a.href = URL.createObjectURL(blob);
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); document.body.removeChild(a); }, 600);
        flashToast(t("res_toast_png"));
      }, "image/png");
    } catch (e) {
      flashToast(t("res_toast_png_fail"));
    }
  }

  /* ---------- Boot ---------- */
  function warmUp() {
    // Wake the free Render instance when the page opens — keeps the first audit fast.
    try {
      fetch(HEALTH_URL, { mode: "cors", cache: "no-store" }).catch(function () {});
    } catch (e) {}
  }

  function init() {
    var form = $("audit-form");
    if (!form) return;
    state.lang = currentLang();
    applyStrings();

    // follow the hub EN/KO toggle (app.js sets data-lang on <html>)
    var mo = new MutationObserver(function () {
      var l = currentLang();
      if (l !== state.lang) { state.lang = l; applyStrings(); }
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      runAudit();
    });

    document.querySelectorAll("[data-audit-sample]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        runAudit(btn.getAttribute("data-audit-sample"));
      });
    });

    var input = $("audit-url");
    if (input) {
      input.addEventListener("input", function () { clearError(); });
    }

    // deep link ?audit=<url>
    var q = null;
    try { q = new URLSearchParams(location.search).get("audit"); } catch (e) {}
    if (q) {
      if (input) input.value = q;
      setTimeout(function () { runAudit(q); }, 60);
    } else {
      setTimeout(warmUp, 400);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
