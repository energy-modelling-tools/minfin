// MINFin input file builder: the form on the website. The workbook itself is built by
// builder-core.js with ExcelJS, loaded from a CDN only when the user clicks Build.
(function () {
  "use strict";

  var EXCELJS_URL = "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";
  var SLOW_ROWS = 150000;   // above this, warn that building and opening will be slow
  var MAX_ROWS = 600000;    // above this, refuse: the browser is likely to run out of memory

  var HELP = {
    GROUPS: "Owners or classes of company, such as a state utility and independent producers. Results are totalled by group, and ceilings can be set by group. Can be 0.",
    TECHNOLOGIES: "Each type of plant or business with its own cashflow, such as Solar, Hydro or a distribution company.",
    CURRENCIES: "Every currency used for costs, revenue or financing. The reporting currency is the one with an exchange rate of 1.",
    FINANCIERS: "Each lender, investor or donor, such as a development bank, a commercial bank or an equity sponsor.",
    FUELS: "Each fuel bought, such as gas or diesel. Can be 0 if no technology buys fuel.",
    ASSETS: "Each existing plant or financing tranche with its own loans, capacity or life. Can be 0 for a plan with only new build.",
    CONTRACTS: "Each power purchase agreement and each market or tariff arrangement, such as retail sales. Both kinds are listed here.",
  };
  var DEFAULTS = { GROUPS: 2, TECHNOLOGIES: 5, CURRENCIES: 2, FINANCIERS: 4, FUELS: 1, ASSETS: 0, CONTRACTS: 4 };

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "className") node.className = attrs[k]; else node.setAttribute(k, attrs[k]);
    });
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      if (window.ExcelJS) return resolve();
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error("Could not load the spreadsheet library. Check your internet connection and try again.")); };
      document.head.appendChild(s);
    });
  }

  function lines(text) {
    return text.split(/[\n,;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function mount(root) {
    var B = window.MINFinBuilder;
    var form = el("form", { className: "mib", novalidate: "novalidate" });
    var fields = {};

    var setsBox = el("fieldset", { className: "mib-sets" });
    setsBox.appendChild(el("legend", null, "Size of the model"));
    B.SETS.forEach(function (s) {
      var row = el("div", { className: "mib-row" });
      var id = "mib-" + s.block.toLowerCase();
      var label = el("label", { for: id, className: "mib-label" }, s.label);
      var count = el("input", { id: id, type: "number", min: "0", max: "999", step: "1", inputmode: "numeric", className: "mib-count" });
      count.value = DEFAULTS[s.block];
      var namesId = id + "-names";
      var toggle = el("button", { type: "button", className: "mib-toggle", "aria-expanded": "false", "aria-controls": namesId }, "Type names instead");
      var names = el("textarea", { id: namesId, rows: "6", className: "mib-names", placeholder: "One name per line, for example\nSolar\nHydro", hidden: "hidden" });
      names.setAttribute("aria-label", s.label + " names");
      toggle.addEventListener("click", function () {
        var open = names.hasAttribute("hidden");
        if (open) names.removeAttribute("hidden"); else names.setAttribute("hidden", "hidden");
        toggle.setAttribute("aria-expanded", String(open));
        toggle.textContent = open ? "Use a number instead" : "Type names instead";
        if (!open) names.value = "";
        count.disabled = open && lines(names.value).length > 0;
        update();
      });
      names.addEventListener("input", function () {
        var n = lines(names.value).length;
        count.disabled = n > 0;
        if (n > 0) count.value = n;
        update();
      });
      count.addEventListener("input", update);
      var help = el("p", { className: "mib-help" }, HELP[s.block]);
      row.appendChild(label);
      row.appendChild(count);
      row.appendChild(toggle);
      row.appendChild(help);
      row.appendChild(names);
      setsBox.appendChild(row);
      fields[s.block] = { count: count, names: names };
    });
    form.appendChild(setsBox);

    var yearsBox = el("fieldset", { className: "mib-years" });
    yearsBox.appendChild(el("legend", null, "Years"));
    function yearField(id, labelText, value, help) {
      var row = el("div", { className: "mib-row" });
      var input = el("input", { id: id, type: "number", min: "1950", max: "2150", step: "1", inputmode: "numeric", className: "mib-count" });
      input.value = value;
      input.addEventListener("input", update);
      row.appendChild(el("label", { for: id, className: "mib-label" }, labelText));
      row.appendChild(input);
      row.appendChild(el("p", { className: "mib-help" }, help));
      yearsBox.appendChild(row);
      return input;
    }
    var first = yearField("mib-first", "First year column", 2010, "The first year column on every sheet except ExistingFinancing.");
    var efFirst = yearField("mib-effirst", "First year on ExistingFinancing", 1950, "Early enough for the oldest existing loan or plant.");
    var last = yearField("mib-last", "Last year column", 2070, "The last year of your plan.");
    var base = yearField("mib-base", "Base year", 2026, "The first year modelled. Discounted values are expressed in this year.");
    form.appendChild(yearsBox);

    var moreBox = el("fieldset", { className: "mib-years" });
    moreBox.appendChild(el("legend", null, "Existing plants and spare room"));
    yearsBox = moreBox;
    var positions = yearField("mib-positions", "Existing financing positions", 0, "Each existing loan or equity stake in an existing asset, in one currency. Each becomes a Volume row on ExistingFinancing, where you choose its currency, financier and asset from lists. Needs at least one existing asset.");
    var plants = yearField("mib-plants", "Plants with their own contract terms", 0, "Existing plants whose contract capacity, price limits or escalation differ from their contract's. Each gets its own rows on ContractedNetRevenue, where you choose its contract and asset. Needs at least one asset and one contract.");
    var spare = yearField("mib-spare", "Empty slots on SETS", 0, "Blank slots kept in each set on SETS, so names can be added later. The other sheets only have rows for the names you have now.");
    [positions, plants, spare].forEach(function (f) { f.min = "0"; f.max = "2000"; });
    form.appendChild(moreBox);

    var estimate = el("div", { className: "mib-estimate", role: "status", "aria-live": "polite" });
    form.appendChild(estimate);

    var build = el("button", { type: "submit", className: "btn btn-primary mib-build" }, "Build input file");
    form.appendChild(build);
    var status = el("p", { className: "mib-status", role: "status", "aria-live": "polite" });
    form.appendChild(status);
    root.appendChild(form);

    function spec() {
      var counts = {}, names = {};
      B.SETS.forEach(function (s) {
        var f = fields[s.block];
        var typed = f.names.hasAttribute("hidden") ? [] : lines(f.names.value);
        names[s.block] = typed;
        counts[s.block] = typed.length || Math.max(0, parseInt(f.count.value, 10) || 0);
      });
      return {
        counts: counts, names: names,
        firstYear: parseInt(first.value, 10), lastYear: parseInt(last.value, 10),
        existingFirstYear: parseInt(efFirst.value, 10),
        baseYear: parseInt(base.value, 10) || null, spare: parseInt(spare.value, 10) || 0,
        positions: parseInt(positions.value, 10) || 0, plants: parseInt(plants.value, 10) || 0,
      };
    }

    var current = null;
    function update() {
      estimate.textContent = "";
      build.disabled = false;
      try {
        var p = B.plan(spec());
        current = p;
        if (!p.norm.names.TECHNOLOGIES.length || !p.norm.names.CURRENCIES.length || !p.norm.names.FINANCIERS.length) {
          estimate.appendChild(el("p", { className: "mib-warn" }, "A model needs at least one technology, one currency and one financier."));
          build.disabled = true;
          return;
        }
        if (p.norm.positions && !p.norm.names.ASSETS.length) {
          estimate.appendChild(el("p", { className: "mib-warn" }, "Existing financing positions need at least one existing asset. Add assets, or set positions to 0."));
        }
        if (p.norm.plants && (!p.norm.names.ASSETS.length || !p.norm.names.CONTRACTS.length)) {
          estimate.appendChild(el("p", { className: "mib-warn" }, "Plants with their own contract terms need at least one asset and one contract."));
        }
        var base = p.norm.baseYear;
        if (base && (base < p.norm.firstYear || base > p.norm.lastYear)) {
          estimate.appendChild(el("p", { className: "mib-warn" }, "The base year must lie between the first and last year columns."));
          build.disabled = true;
          return;
        }
        estimate.appendChild(el("p", { className: "mib-total" },
          "This file will have " + p.total.toLocaleString("en-GB") + " rows across the data sheets and " + p.years + " year columns."));
        var list = el("ul", { className: "mib-sheets" });
        p.sheets.forEach(function (s) {
          list.appendChild(el("li", null, s.tab + ": " + s.rows.toLocaleString("en-GB") + " rows"));
        });
        estimate.appendChild(list);
        if (p.total > MAX_ROWS) {
          estimate.appendChild(el("p", { className: "mib-warn" },
            "This is too large to build in a browser. Rows for every technology, financier and currency together grow fastest. Reduce the number of currencies or financiers, or split the model."));
          build.disabled = true;
        } else if (p.total > SLOW_ROWS) {
          estimate.appendChild(el("p", { className: "mib-warn" },
            "This is a large file. Building it may take a minute, and Excel will be slow to open it. Rows for every technology, financier and currency together grow fastest."));
        }
      } catch (e) {
        current = null;
        estimate.appendChild(el("p", { className: "mib-warn" }, e.message));
        build.disabled = true;
      }
    }

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!current || build.disabled) return;
      build.disabled = true;
      status.textContent = "Building your input file…";
      loadScript(EXCELJS_URL).then(function () {
        // let the status message paint before the heavy work starts
        return new Promise(function (r) { setTimeout(r, 30); });
      }).then(function () {
        var guide = typeof GUIDE !== "undefined" ? GUIDE : null;
        var index = typeof PARAMETER_INDEX !== "undefined" ? PARAMETER_INDEX : null;
        return B.buildWorkbook(window.ExcelJS, spec(), guide, index);
      }).then(function (out) {
        return out.wb.xlsx.writeBuffer();
      }).then(function (buffer) {
        var blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        var url = URL.createObjectURL(blob);
        var a = el("a", { href: url, download: "MINFin Input File.xlsx" });
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
        status.textContent = "Done. Your file \"MINFin Input File.xlsx\" has downloaded. Open it in Excel, type your names on the SETS sheet, then fill in the light blue cells. White cells fill in by themselves. The Cover and Guide sheets explain each step.";
      }).catch(function (e) {
        status.textContent = "Something went wrong. " + (e && e.message ? e.message : "") ;
      }).then(function () {
        build.disabled = false;
      });
    });

    update();
  }

  function start() {
    var root = document.getElementById("minfin-input-builder");
    if (root && window.MINFinBuilder) mount(root);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
