/* ==========================================================================
   MCPLIX — /connect/ page logic
   - Tool picker fills every endpoint placeholder + copy blocks
   - Copy buttons (clipboard API + textarea fallback)
   - "Ping from your browser" live JSON-RPC initialize test (CORS-enabled
     servers only — the other endpoints do not send browser CORS headers)
   ========================================================================== */
(function () {
  "use strict";

  var TOOLS = [
    { id: "web-seo-a11y", name: "Web SEO, OG & WCAG Audit", tool: "audit_web_page", endpoint: "https://web-seo-a11y-mcp.onrender.com/mcp", cors: true },
    { id: "invoice-receipt-qa", name: "Invoice & Receipt QA", tool: "audit_invoice_math", endpoint: "https://invoice-receipt-qa-mcp.onrender.com/mcp", cors: false },
    { id: "cs-review-qa", name: "CS & Review Safety QA", tool: "audit_cs_reply", endpoint: "https://cs-review-qa-mcp.onrender.com/mcp", cors: false },
    { id: "completion-receipt-qa", name: "Completion Receipt QA", tool: "audit_single_asset", endpoint: "https://completion-receipt-mcp.onrender.com/mcp", cors: false },
    { id: "roblox-glb-spec-qa", name: "Roblox GLB Spec QA", tool: "validate_roblox_glb", endpoint: "https://roblox-glb-qa-mcp.onrender.com/mcp", cors: true },
    { id: "roblox-ugc-policy", name: "Roblox UGC Policy QA", tool: "audit_ugc_metadata", endpoint: "https://roblox-ugc-policy-mcp.onrender.com/mcp", cors: false },
    { id: "youtube-hook-analyzer", name: "YouTube & Shorts Hook Analyzer", tool: "extract_transcript_hook", endpoint: "https://youtube-transcript-hook-mcp.onrender.com/mcp", cors: true },
    { id: "global-size-converter", name: "Global Size Converter", tool: "convert_single_size", endpoint: "https://global-size-converter-mcp.onrender.com/mcp", cors: false },
    { id: "tastefullyjoy-kitchen", name: "TastefullyJOY Kitchen", tool: "scale_recipe", endpoint: "https://tastefullyjoy-kitchen-mcp.onrender.com/mcp", cors: false },
    { id: "grain-woodworking", name: "Grain by Joy Woodworking", tool: "calc_board_feet", endpoint: "https://grain-woodworking-mcp.onrender.com/mcp", cors: false },
    { id: "review-collector-guard", name: "Review Collector Guard", tool: "check_incentive_compliance", endpoint: "https://review-collector-guard-mcp.onrender.com/mcp", cors: true }
  ];

  var state = { current: TOOLS[0], testing: false };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function universalConfig(tool) {
    var key = "mcplix-" + tool.id;
    var obj = { mcpServers: {} };
    obj.mcpServers[key] = { type: "streamable-http", url: tool.endpoint };
    return JSON.stringify(obj, null, 2);
  }

  function cursorConfig(tool) {
    var key = "mcplix-" + tool.id;
    var obj = { mcpServers: {} };
    obj.mcpServers[key] = { url: tool.endpoint };
    return JSON.stringify(obj, null, 2);
  }

  function windsurfConfig(tool) {
    var key = "mcplix-" + tool.id;
    var obj = { mcpServers: {} };
    obj.mcpServers[key] = { serverUrl: tool.endpoint };
    return JSON.stringify(obj, null, 2);
  }

  function rawCurl(tool) {
    return "curl -sS " + tool.endpoint + " \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\",\"params\":{}}'";
  }

  function applyTool(tool) {
    state.current = tool;
    document.querySelectorAll("[data-connect-endpoint]").forEach(function (el) {
      el.textContent = tool.endpoint;
    });
    document.querySelectorAll("[data-connect-name]").forEach(function (el) {
      el.textContent = tool.name;
    });
    document.querySelectorAll("[data-connect-id]").forEach(function (el) {
      el.textContent = tool.id;
    });
    var u = $("connect-universal-code");
    if (u) u.textContent = universalConfig(tool);
    var c = $("connect-cursor-code");
    if (c) c.textContent = cursorConfig(tool);
    var w = $("connect-windsurf-code");
    if (w) w.textContent = windsurfConfig(tool);
    var r = $("connect-raw-code");
    if (r) r.textContent = rawCurl(tool);
    var cli = $("connect-claude-cli-code");
    if (cli) cli.textContent = "claude mcp add --transport http mcplix-" + tool.id + " " + tool.endpoint;
    var gem = $("connect-gemini-cli-code");
    if (gem) gem.textContent = "gemini extensions install https://github.com/imloveleejoy-code/mcplix-gemini-extension";
    var out = $("connect-test-out");
    if (out) { out.textContent = ""; out.className = "connect-test-out"; }
    var hint = $("connect-test-hint");
    if (hint) {
      hint.textContent = tool.cors
        ? "Browser check available for this server (it sends CORS headers)."
        : "Browser check is off for this server: it does not send a browser CORS header, so a web page cannot read its response. It still works inside every MCP client — pick Web SEO, Roblox GLB or YouTube to see a browser ping succeed.";
    }
    var btn = $("connect-test-btn");
    if (btn) {
      btn.disabled = !tool.cors;
      btn.title = tool.cors ? "" : "No CORS header from this server — browser ping disabled";
    }
    try {
      var url = new URL(location.href);
      url.searchParams.set("tool", tool.id);
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (e) {}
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
  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }).catch(function () { done(legacyCopy(text)); });
    } else {
      done(legacyCopy(text));
    }
  }

  function testTool() {
    if (state.testing) return;
    var tool = state.current;
    if (!tool.cors) return;
    var out = $("connect-test-out");
    var btn = $("connect-test-btn");
    if (!out || !btn) return;
    state.testing = true;
    btn.disabled = true;
    out.className = "connect-test-out";
    out.textContent = "Pinging " + tool.endpoint + " … first call after idle can take up to ~60 s.";
    var t0 = Date.now();
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 75000);
    fetch(tool.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json, text/event-stream" },
      body: JSON.stringify({
        jsonrpc: "2.0", id: 1, method: "initialize",
        params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "mcplix-connect-page", version: "1.0.0" } }
      }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      return res.text().then(function (text) {
        clearTimeout(to);
        var data = null;
        try { data = JSON.parse(text); } catch (e) {
          var m = /data:\s*(\{.*\})/.exec(text);
          if (m) { try { data = JSON.parse(m[1]); } catch (e2) {} }
        }
        var info = data && data.result && data.result.serverInfo;
        var secs = ((Date.now() - t0) / 1000).toFixed(1);
        state.testing = false;
        btn.disabled = false;
        if (info) {
          out.className = "connect-test-out is-ok";
          out.textContent = "200 OK · " + info.name + " v" + info.version + " · protocol " + (data.result.protocolVersion || "?") + " · " + secs + " s";
        } else {
          out.className = "connect-test-out is-err";
          out.textContent = "HTTP " + res.status + " but no initialize result was returned (" + secs + " s).";
        }
      });
    }).catch(function (err) {
      clearTimeout(to);
      state.testing = false;
      btn.disabled = false;
      out.className = "connect-test-out is-err";
      if (!tool.cors) {
        out.textContent = "The browser could not read the response: " + tool.id + " does not send Access-Control-Allow-Origin, so a cross-origin page cannot call it directly. The server itself is live — MCP clients (Claude, Cursor, Gemini CLI…) are not affected by CORS. Switch to Web SEO, Roblox GLB or YouTube to see a browser ping succeed.";
      } else {
        out.textContent = "Could not reach " + tool.endpoint + " (" + (err && err.message ? err.message : "network error") + "). Try again in a moment.";
      }
    });
  }

  function init() {
    var sel = $("connect-tool-select");
    if (sel) {
      sel.innerHTML = TOOLS.map(function (t) {
        return '<option value="' + esc(t.id) + '">' + esc(t.name) + " — " + esc(t.id) + "</option>";
      }).join("");
      var q = null;
      try { q = new URLSearchParams(location.search).get("tool"); } catch (e) {}
      var found = TOOLS.filter(function (t) { return t.id === q; })[0];
      sel.value = (found || TOOLS[0]).id;
      sel.addEventListener("change", function () {
        var t = TOOLS.filter(function (x) { return x.id === sel.value; })[0] || TOOLS[0];
        applyTool(t);
      });
      applyTool(found || TOOLS[0]);
    }

    document.querySelectorAll("[data-copy-target]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-copy-target");
        var el = $(id);
        if (!el) return;
        copyText(el.textContent, function (ok) {
          var label = btn.getAttribute("data-label") || btn.textContent;
          btn.setAttribute("data-label", label);
          btn.classList.toggle("is-copied", ok);
          btn.textContent = ok ? "Copied ✓" : "Press Ctrl+C";
          setTimeout(function () {
            btn.classList.remove("is-copied");
            btn.textContent = label;
          }, 1600);
        });
      });
    });

    var testBtn = $("connect-test-btn");
    if (testBtn) testBtn.addEventListener("click", testTool);

    var copyUrl = $("connect-copy-url");
    if (copyUrl) {
      copyUrl.addEventListener("click", function () {
        copyText(state.current.endpoint, function (ok) {
          copyUrl.textContent = ok ? "Copied ✓" : "Press Ctrl+C";
          setTimeout(function () { copyUrl.textContent = "Copy URL"; }, 1600);
        });
      });
    }

    // client quick-nav toggle for long cards (anchor links are plain links)
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
