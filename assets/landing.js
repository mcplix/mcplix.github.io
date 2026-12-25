/* MCPLIX subpages — copy buttons for every [data-codeblock] */
(function () {
  "use strict";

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

  function init() {
    document.querySelectorAll("[data-codeblock]").forEach(function (block) {
      var btn = block.querySelector("[data-copy-block]");
      if (!btn) return;
      btn.addEventListener("click", function () {
        var code = block.querySelector("pre code") || block.querySelector("code");
        if (!code) return;
        copyText(code.textContent, function (ok) {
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
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
