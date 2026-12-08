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
    "Help me set up MINFin for my country",
    "Where do I enter generation data?",
    "What goes in the Time independent column?",
    "How do I model a single buyer with independent power producers?",
    "How do I test more concessional finance?",
    "Can MINFin be used for transport or water?",
    "What does a positive financing gap mean?",
  ];

  // Site pages the assistant refers to by name. They become links in its answers.
  var SITE_BASE = (function () {
    if (typeof document === "undefined") return "";
    var el = document.currentScript || document.querySelector('script[src*="minfin-assistant.js"]');
    var src = el && el.src ? el.src : "";
    var i = src.indexOf("/assets/");
    return i > -1 ? src.slice(0, i) : "";
  })();
  var PAGES = [
    ["Get Involved page", "/contact"],
    ["Documentation page", "/documentation/"],
    ["Python page", "/minfin-python/"],
    ["Learning page", "/learning_capacity/"],
    ["Applications page", "/applications/"],
    ["Input File Builder", "/input-builder/"],
    ["Input builder", "/input-builder/"],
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
        var links = [];
        var keep = function (url, label) {
          var tail = "";
          var m = /[.,;:!?]+$/.exec(url);
          if (m) { tail = m[0]; url = url.slice(0, -tail.length); }
          links.push('<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + (label || url) + "</a>");
          return "\u0001" + (links.length - 1) + "\u0001" + tail;
        };
        var line = lines[j]
          .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, function (_, label, url) { return keep(url, label); })
          .replace(/https?:\/\/[^\s<>()`*]+/g, function (url) { return keep(url); })
          .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, function (addr) {
            links.push('<a href="mailto:' + addr + '">' + addr + "</a>");
            return "\u0001" + (links.length - 1) + "\u0001";
          })
          .replace(/`([^`]+)`/g, "<code>$1</code>")
          .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
          .replace(/(^|[\s(])\*([^*\s][^*]*[^*\s]|[^*\s])\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
        if (SITE_BASE) {
          for (var p = 0; p < PAGES.length; p++) {
            line = line.split(PAGES[p][0]).join('<a href="' + SITE_BASE + PAGES[p][1] + '">' + PAGES[p][0] + "</a>");
          }
        }
        line = line.replace(/\u0001(\d+)\u0001/g, function (_, n) { return links[+n]; });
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

    var reset = el("button", "mfa-reset", "Start a new chat");
    reset.type = "button";
    reset.addEventListener("click", function () {
      if (busy) return;
      history = [];
      while (log.children.length > 1) log.removeChild(log.lastChild);
      log.appendChild(chips);
      input.value = "";
      input.focus();
    });

    // data-note on the page replaces this text, for example if questions are logged.
    var note = el("p", "mfa-note", root.getAttribute("data-note") ||
      "Answers come from an AI model and can be wrong. Check them against the MINFin documentation. " +
      "Do not enter confidential data.");

    var foot = el("div", "mfa-foot");
    foot.appendChild(note);
    foot.appendChild(reset);

    root.appendChild(log);
    root.appendChild(form);
    root.appendChild(foot);

    function add(kind, html) {
      var m = el("div", "mfa-msg " + kind);
      m.innerHTML = html;
      log.appendChild(m);
      log.scrollTop = log.scrollHeight;
      return m;
    }

    function addCopy(node, text) {
      if (typeof navigator === "undefined" || !navigator.clipboard) return;
      var copy = el("button", "mfa-copy", "Copy");
      copy.type = "button";
      copy.addEventListener("click", function () {
        navigator.clipboard.writeText(text).then(function () {
          copy.textContent = "Copied";
          setTimeout(function () { copy.textContent = "Copy"; }, 1500);
        }, function () {});
      });
      node.appendChild(copy);
    }

    // A link such as /assistant/?q=What+is+LoanTenor fills in the question, ready to send.
    try {
      var asked = new URLSearchParams(window.location.search).get("q");
      if (asked) input.value = asked.slice(0, 2000);
    } catch (e) {}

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
      var slow = setTimeout(function () {
        if (waiting.parentNode) waiting.innerHTML = "<p>Still working. Answers can take up to 20 seconds…</p>";
      }, 6000);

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
          clearTimeout(slow);
          waiting.remove();
          if (r.ok && typeof r.data.reply === "string") {
            history.push({ role: "assistant", content: r.data.reply });
            var answer = add("mfa-bot", format(r.data.reply));
            addCopy(answer, r.data.reply);
          } else {
            history.pop();
            var code = r.data.error ? escapeHtml(String(r.data.error)) + (r.data.status ? " " + escapeHtml(String(r.data.status)) : "") : "no response from the relay";
            add("mfa-error", "<p>" + (ERRORS[r.data.error] || ERRORS.default) + "</p><p class=\"mfa-code\">Reference: " + code + "</p>");
          }
        })
        .catch(function () {
          clearTimeout(slow);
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
