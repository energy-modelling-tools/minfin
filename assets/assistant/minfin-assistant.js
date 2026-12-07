/*
 * MINFin Assistant chat box.
 *
 * Add to a page with:
 *   <div id="minfin-assistant" data-endpoint="https://YOUR-WORKER.workers.dev"></div>
 *   <link rel="stylesheet" href="/minfin/assets/assistant/minfin-assistant.css">
 *   <script src="/minfin/assets/assistant/minfin-assistant.js" defer></script>
 *
 * Nothing is stored. The conversation is lost when the page is closed.
 */
(function () {
  "use strict";

  var SUGGESTIONS = [
    "How do I get MINFin running?",
    "Which way round is the exchange rate?",
    "How do I test more concessional finance?",
    "What does a positive financing gap mean?",
  ];

  var ERRORS = {
    daily_limit: "The assistant has reached its free daily limit. Please try again tomorrow, or contact the MINFin team through the Get Involved page.",
    slow_down: "You are sending messages quickly. Please wait a minute and try again.",
    not_configured: "The assistant is not set up yet. Please contact the MINFin team.",
    default: "Something went wrong and the assistant could not answer. Please try again.",
  };

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // Small, safe formatter: text is escaped first, then a few patterns are restored.
  function format(text) {
    var blocks = escapeHtml(text).split(/```/);
    var html = "";
    for (var i = 0; i < blocks.length; i++) {
      if (i % 2 === 1) {
        html += "<pre><code>" + blocks[i].replace(/^[a-z]*\n/, "") + "</code></pre>";
        continue;
      }
      var lines = blocks[i].split("\n");
      var list = null;
      for (var j = 0; j < lines.length; j++) {
        var line = lines[j]
          .replace(/`([^`]+)`/g, "<code>$1</code>")
          .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
        var ordered = /^\s*\d+[.)]\s+/.test(line);
        var bullet = /^\s*[-*]\s+/.test(line);
        var want = ordered ? "ol" : bullet ? "ul" : null;
        if (list && list !== want) { html += "</" + list + ">"; list = null; }
        if (want) {
          if (!list) { html += "<" + want + ">"; list = want; }
          html += "<li>" + line.replace(/^\s*(\d+[.)]|[-*])\s+/, "") + "</li>";
        } else if (line.trim()) {
          html += "<p>" + line.replace(/^#{1,6}\s+/, "") + "</p>";
        }
      }
      if (list) html += "</" + list + ">";
    }
    return html;
  }

  function mount(root) {
    var endpoint = (root.getAttribute("data-endpoint") || "").replace(/\/+$/, "");
    var history = [];
    var busy = false;

    root.classList.add("mfa");
    var log = el("div", "mfa-log");
    log.setAttribute("role", "log");
    log.setAttribute("aria-live", "polite");

    var intro = el("div", "mfa-msg mfa-bot");
    intro.innerHTML = "<p>Hello. I can help you set up MINFin, fill in the input file, build scenarios and read the results.</p>";
    log.appendChild(intro);

    var chips = el("div", "mfa-chips");
    SUGGESTIONS.forEach(function (q) {
      var b = el("button", "mfa-chip", q);
      b.type = "button";
      b.addEventListener("click", function () { send(q); });
      chips.appendChild(b);
    });
    log.appendChild(chips);

    var form = el("form", "mfa-form");
    var input = el("textarea", "mfa-input");
    input.rows = 2;
    input.maxLength = 2000;
    input.placeholder = "Ask a question about MINFin";
    input.setAttribute("aria-label", "Your question");
    var button = el("button", "mfa-send", "Send");
    button.type = "submit";
    form.appendChild(input);
    form.appendChild(button);

    var note = el("p", "mfa-note",
      "Answers come from an AI model and can be wrong. Check them against the MINFin documentation. " +
      "Do not enter confidential data.");

    root.appendChild(log);
    root.appendChild(form);
    root.appendChild(note);

    function add(kind, html) {
      var m = el("div", "mfa-msg " + kind);
      m.innerHTML = html;
      log.appendChild(m);
      log.scrollTop = log.scrollHeight;
      return m;
    }

    function setBusy(state) {
      busy = state;
      button.disabled = state;
      input.disabled = state;
    }

    function send(text) {
      text = (text || "").trim();
      if (!text || busy) return;
      if (!endpoint) { add("mfa-error", "<p>" + ERRORS.not_configured + "</p>"); return; }
      chips.remove();
      add("mfa-user", "<p>" + escapeHtml(text).replace(/\n/g, "<br>") + "</p>");
      history.push({ role: "user", content: text });
      input.value = "";
      setBusy(true);
      var waiting = add("mfa-bot mfa-waiting", "<p>Thinking…</p>");

      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-8) }),
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (r) {
          waiting.remove();
          if (r.ok && typeof r.data.reply === "string") {
            history.push({ role: "assistant", content: r.data.reply });
            add("mfa-bot", format(r.data.reply));
          } else {
            history.pop();
            var code = r.data.error ? escapeHtml(String(r.data.error)) + (r.data.status ? " " + escapeHtml(String(r.data.status)) : "") : "no response from the relay";
            add("mfa-error", "<p>" + (ERRORS[r.data.error] || ERRORS.default) + "</p><p class=\"mfa-code\">Reference: " + code + "</p>");
          }
        })
        .catch(function () {
          waiting.remove();
          history.pop();
          add("mfa-error", "<p>" + ERRORS.default + "</p><p class=\"mfa-code\">Reference: could not reach the relay</p>");
        })
        .then(function () {
          setBusy(false);
          input.focus();
        });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      send(input.value);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        send(input.value);
      }
    });
  }

  function start() {
    var root = document.getElementById("minfin-assistant");
    if (root) mount(root);
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", start);
    } else {
      start();
    }
  }

  // Exposed for tests.
  if (typeof module !== "undefined") module.exports = { format: format, escapeHtml: escapeHtml };
})();
