// MINFin input file builder.
// Builds an empty input workbook (a "shell") of the size the user chooses. The SETS sheet
// holds the names; every key cell on the data sheets is a formula that reads those names,
// so renaming a technology on SETS renames every row that uses it.
// Runs in the browser (window.MINFinBuilder) and in Node (module.exports), with ExcelJS.

// The sets, in the order they appear on SETS, with the named range and key column of each.
const SETS = [
  { block: "GROUPS", list: "GroupList", key: "GROUP", label: "Groups", prefix: "GROUP" },
  { block: "TECHNOLOGIES", list: "TechList", key: "TECHNOLOGY", label: "Technologies", prefix: "TECH" },
  { block: "CURRENCIES", list: "CurrencyList", key: "CURRENCY", label: "Currencies", prefix: "CCY" },
  { block: "FINANCIERS", list: "FinancierList", key: "FINANCIER", label: "Financiers", prefix: "FIN" },
  { block: "FUELS", list: "FuelList", key: "FUEL", label: "Fuels", prefix: "FUEL" },
  { block: "ASSETS", list: "AssetList", key: "ASSET", label: "Existing assets", prefix: "ASSET" },
  { block: "CONTRACTS", list: "ContractList", key: "CONTRACT", label: "Contracts and market arrangements", prefix: "CON" },
];
const BY_KEY = Object.fromEntries(SETS.map((s) => [s.key, s]));

// Row nesting, outermost first. A parameter's rows run through its keys in this order.
const NEST = ["TECHNOLOGY", "ASSET", "CONTRACT", "GROUP", "FINANCIER", "FUEL", "CURRENCY"];

// Every input the model reads, by sheet, in the order they are laid out, with their keys.
// T technology, A asset, K contract, G group, C financier, F fuel, X currency.
const T = "TECHNOLOGY", A = "ASSET", K = "CONTRACT", G = "GROUP", C = "FINANCIER", F = "FUEL", X = "CURRENCY";
const TABS = [
  ["Other", [
    ["BaseYear", []], ["DiscountRate", [T]], ["ExchangeRate", [X]],
  ]],
  ["InvestmentNeed", [
    ["CapitalCost", [T, X]], ["NewCapacity", [T]], ["ImportedContentShare", [T]], ["ImportDutyRate", [T]],
    ["ImportSubsidyRate", [T]], ["CapitalVATRate", [T]], ["CapitalSubsidyRate", [T]], ["DutyInVATBase", [T]],
    ["SubsidyInVATBase", [T]], ["DutyInSubsidyBase", [T]], ["SubsidyInSubsidyBase", [T]],
  ]],
  ["ExistingFinancing", [
    ["Volume", [A, C, X]], ["RepaymentSchedule", [A, C]], ["cy", [A, C]], ["LoanTenor", [A, C]],
    ["PrincipalGrace", [A, C]], ["InterestGrace", [A, C]], ["EquityHoldingPeriod", [A, C]], ["PI", [A, C]],
    ["FinMode", [A, C]], ["InterestRate", [A, C, X]], ["ReturnOnEquity", [A, C, X]], ["ExistingCapacity", [A]],
  ]],
  ["NewFinancing", [
    ["LoanTenor", [T, C]], ["PrincipalGrace", [T, C]], ["InterestGrace", [T, C]], ["EquityHoldingPeriod", [T, C]],
    ["FinMode", [T, C]], ["InterestRate", [T, C, X]], ["ReturnOnEquity", [T, C, X]],
    ["DebtFinancierShareLowerLimit", [T, C]], ["DebtFinancierShareUpperLimit", [T, C]],
    ["EquityFinancierShareLowerLimit", [T, C]], ["EquityFinancierShareUpperLimit", [T, C]],
    ["DebtCurrencyShareLowerLimit", [T, C, X]], ["DebtCurrencyShareUpperLimit", [T, C, X]],
    ["EquityCurrencyShareLowerLimit", [T, C, X]], ["EquityCurrencyShareUpperLimit", [T, C, X]],
    ["GearingLowerLimit", [T]], ["GearingUpperLimit", [T]], ["FinancierContributionUpperLimit", [T, C]],
    ["MinimumDSCR", [T]], ["MaximumDSCR", [T]], ["SurplusTolerance", [T]], ["ShortfallTolerance", [T]],
    ["FinancingCeiling", [C, X]], ["FinancingCeilingGroup", [G, C, X]],
  ]],
  ["ContractedNetRevenue", [
    ["ContractedOutput", [T]], ["ContractedOutputActivityRatio", [K]], ["ContractedCapacityActivityRatio", [K]],
    ["ContractedCapacity", [K]], ["ContractedOutputShortfall", [K]], ["ContractLength", [K]],
    ["ContractedOutputRate", [K, X]], ["ContractedCapacityRate", [K, X]], ["UnderdeliveryPenaltyRate", [K, X]],
    ["ContractedOutputRateLowerLimit", [K, X]], ["ContractedOutputRateUpperLimit", [K, X]],
    ["ContractedCapacityRateLowerLimit", [K, X]], ["ContractedCapacityRateUpperLimit", [K, X]],
    ["RateEscalationLowerLimit", [K, X]], ["RateEscalationUpperLimit", [K, X]],
  ]],
  ["MarketRevenue", [
    ["MarketOutput", [T]], ["MarketOutputActivityRatio", [K]], ["MarketOutputRate", [K, X]],
    ["MarketOutputRateLowerLimit", [K, X]], ["MarketOutputRateUpperLimit", [K, X]],
    ["RateEscalationLowerLimit", [K, X]], ["RateEscalationUpperLimit", [K, X]],
  ]],
  ["NonOperatingRevenue", [
    ["Capacity", [T]], ["TotalOutput", [T]], ["ForgoneOutput", [T]], ["EmissionsSavings", [T]],
    ["Receivables", [T, X]], ["ForgoneOutputRate", [T, X]], ["CapacitySubsidyRate", [T, X]],
    ["OutputSubsidyRate", [T, X]], ["CarbonPrice", [T, X]], ["GrantsLowerLimit", [T, C, X]],
    ["GrantsUpperLimit", [T, C, X]], ["GrantsCeiling", [C, X]], ["GrantsCeilingGroup", [G, C, X]],
  ]],
  ["Expenses", [
    ["OperationalLife", [T]], ["OperationalLife", [A]], ["DepreciationMethod", [T]], ["OperationalStatus", [T]], ["InputUse", [T, F]],
    ["ExcessEmissions", [T]], ["FixedCost", [T, X]], ["VariableCost", [T, F, X]], ["FuelVATRate", [T, F]],
    ["FuelSubsidyRate", [T, F]], ["ExciseDutyRate", [T, F, X]], ["ExciseSubsidyRate", [T, F, X]],
    ["CapacityTaxRate", [T, X]], ["CarbonTaxRate", [T, X]], ["OutputTaxRate", [T]], ["CorporateTaxRate", [T]],
    ["Liabilities", [T, X]], ["ContractedInputActivityRatio", [K]], ["MarketInputActivityRatio", [K]],
  ]],
];
// Sheets where a plant's own row can be added by hand, so they carry an ASSET column.
const PLANT_ROW_TABS = ["ContractedNetRevenue", "MarketRevenue", "Expenses"];
// Sheets that show each contract's seller and buyer beside its rows.
const SELLER_BUYER_TABS = ["ContractedNetRevenue", "MarketRevenue", "Expenses"];

const COLOURS = { header: "FF1F4E79", headerText: "FFFFFFFF", key: "FFEDEDED", set: "FFDDEBF7", note: "FF595959" };

function colLetter(n) {
  let s = "";
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function cleanNames(list) {
  return (list || []).map((s) => String(s).trim()).filter(Boolean);
}

// Normalise the user's choices: names for every set (placeholders where only a count is given).
function normalise(spec) {
  const names = {};
  for (const s of SETS) {
    const given = cleanNames((spec.names || {})[s.block]);
    const count = given.length || Math.max(0, Math.floor(Number((spec.counts || {})[s.block]) || 0));
    const out = [];
    for (let i = 0; i < count; i++) out.push(given[i] || `${s.prefix}_${String(i + 1).padStart(2, "0")}`);
    names[s.block] = out;
  }
  const spare = Math.max(0, Math.floor(Number(spec.spare) || 0));
  const firstYear = Math.floor(Number(spec.firstYear) || 2000);
  const lastYear = Math.floor(Number(spec.lastYear) || 2060);
  if (lastYear < firstYear) throw new Error("The last year must be after the first year.");
  if (lastYear - firstYear > 120) throw new Error("Please choose a range of at most 120 years.");
  for (const s of SETS) {
    const seen = new Set();
    for (const n of names[s.block]) {
      if (seen.has(n)) throw new Error(`${s.label}: the name "${n}" appears twice.`);
      seen.add(n);
    }
  }
  return { names, spare, firstYear, lastYear, baseYear: spec.baseYear ? Math.floor(Number(spec.baseYear)) : null };
}

// Slots per set: the named members plus any spare blank slots.
function slots(norm, block) {
  const n = norm.names[block].length;
  return n === 0 ? 0 : n + norm.spare;
}

// Count the rows each sheet will have, without building anything.
function plan(spec) {
  const norm = normalise(spec);
  const sheets = [];
  let total = 0;
  for (const [tab, params] of TABS) {
    let rows = 0;
    const skipped = [];
    for (const [name, keys] of params) {
      const n = keys.reduce((p, k) => p * slots(norm, BY_KEY[k].block), 1);
      if (keys.length && n === 0) { skipped.push(name); continue; }
      rows += keys.length ? n : 1;
    }
    sheets.push({ tab, rows, skipped });
    total += rows;
  }
  const years = norm.lastYear - norm.firstYear + 1;
  return { norm, sheets, total, years };
}

function styleHeader(row) {
  row.font = { bold: true, color: { argb: COLOURS.headerText } };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOURS.header } };
  row.alignment = { vertical: "middle" };
}

function buildSets(wb, norm) {
  const ws = wb.addWorksheet("SETS", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "SET", key: "set", width: 16 }, { header: "Name", key: "name", width: 22 },
    { header: "Description", key: "desc", width: 36 }, { header: "Group", key: "group", width: 16 },
    { header: "Technology", key: "tech", width: 16 }, { header: "Seller", key: "seller", width: 16 },
    { header: "Buyer", key: "buyer", width: 16 },
  ];
  styleHeader(ws.getRow(1));
  const ranges = {};
  let r = 2;
  for (const s of SETS) {
    const n = slots(norm, s.block);
    if (n === 0) continue;
    const start = r;
    for (let i = 0; i < n; i++, r++) {
      const name = norm.names[s.block][i];
      const row = ws.getRow(r);
      row.getCell(1).value = s.block;
      if (name !== undefined) row.getCell(2).value = name;
      row.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOURS.set } };
      if (s.block === "TECHNOLOGIES" && norm.names.GROUPS.length)
        row.getCell(4).dataValidation = { type: "list", allowBlank: true, formulae: ["GroupList"] };
      if (s.block === "ASSETS")
        row.getCell(5).dataValidation = { type: "list", allowBlank: true, formulae: ["TechList"] };
      if (s.block === "CONTRACTS") {
        row.getCell(6).dataValidation = { type: "list", allowBlank: true, formulae: ["TechList"] };
        row.getCell(7).dataValidation = { type: "list", allowBlank: true, formulae: ["TechList"] };
      }
    }
    ranges[s.list] = { first: start, last: r - 1, count: n };
    wb.definedNames.add(`SETS!$B$${start}:$B$${r - 1}`, s.list);
    if (s.block === "CONTRACTS") {
      wb.definedNames.add(`SETS!$F$${start}:$F$${r - 1}`, "SellerList");
      wb.definedNames.add(`SETS!$G$${start}:$G$${r - 1}`, "BuyerList");
    }
  }
  const notes = [
    "Type the real names in the Name column. Every row on the other sheets follows, because their key cells are formulas that read this sheet.",
    "Give each technology its Group, each existing asset its Technology, and each contract its Seller and, if it has one, its Buyer. Drop-down lists offer the names above.",
    "A contract or market arrangement with no Buyer sells to someone outside the model, such as consumers.",
    "To add more members later, build a new file with the larger size, or add rows here and copy a block of rows on each sheet.",
  ];
  r += 1;
  for (const text of notes) {
    const cell = ws.getRow(r++).getCell(1);
    cell.value = text;
    cell.font = { italic: true, color: { argb: COLOURS.note } };
  }
  return ranges;
}

function buildDataTab(wb, norm, tab, params) {
  const used = new Set();
  for (const [, keys] of params) keys.forEach((k) => used.add(k));
  if (PLANT_ROW_TABS.includes(tab) && norm.names.ASSETS.length) used.add(A);
  const keyCols = NEST.filter((k) => used.has(k));
  const showSellerBuyer = SELLER_BUYER_TABS.includes(tab) && used.has(K) && norm.names.CONTRACTS.length > 0;
  const header = ["Parameter", ...keyCols];
  if (showSellerBuyer) header.push("Seller (from SETS)", "Buyer (from SETS)");
  header.push("Time independent value");
  const firstYearCol = header.length + 1;
  for (let y = norm.firstYear; y <= norm.lastYear; y++) header.push(y);

  const ws = wb.addWorksheet(tab, { views: [{ state: "frozen", xSplit: firstYearCol - 2, ySplit: 1 }] });
  ws.getRow(1).values = header;
  styleHeader(ws.getRow(1));
  ws.getColumn(1).width = 34;
  keyCols.forEach((k, i) => {
    const col = ws.getColumn(i + 2);
    col.width = 16;
    col.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOURS.key } };
  });
  if (showSellerBuyer) {
    ws.getColumn(keyCols.length + 2).width = 16;
    ws.getColumn(keyCols.length + 3).width = 16;
  }
  ws.getColumn(firstYearCol - 1).width = 14;
  const colOf = Object.fromEntries(keyCols.map((k, i) => [k, colLetter(i + 2)]));

  let r = 2;
  const skipped = [];
  for (const [name, keys] of params) {
    const sizes = keys.map((k) => slots(norm, BY_KEY[k].block));
    const n = sizes.reduce((p, s) => p * s, 1);
    if (keys.length && n === 0) { skipped.push(name); continue; }
    if (!keys.length) {
      ws.getRow(r).getCell(1).value = name;
      if (name === "BaseYear" && norm.baseYear) ws.getRow(r).getCell(firstYearCol - 1).value = norm.baseYear;
      r++;
      continue;
    }
    const ordered = NEST.filter((k) => keys.includes(k));
    const size = Object.fromEntries(ordered.map((k) => [k, slots(norm, BY_KEY[k].block)]));
    const stride = {};
    let acc = 1;
    for (let i = ordered.length - 1; i >= 0; i--) { stride[ordered[i]] = acc; acc *= size[ordered[i]]; }
    const start = r;
    const blankTest = ordered.map((k) => `$${colOf[k]}${"{r}"}=""`).join(",");
    for (let i = 0; i < n; i++, r++) {
      const row = ws.getRow(r);
      let allNamed = true;
      for (const k of ordered) {
        const s = BY_KEY[k];
        const idx = Math.floor(i / stride[k]) % size[k];
        const member = norm.names[s.block][idx];
        if (member === undefined) allNamed = false;
        const pick = `INDEX(${s.list},MOD(INT((ROW()-${start})/${stride[k]}),${size[k]})+1)`;
        row.getCell(keyCols.indexOf(k) + 2).value = {
          formula: `IFERROR(IF(${pick}="","",${pick}),"")`, result: member === undefined ? "" : member,
        };
      }
      row.getCell(1).value = {
        formula: `IF(OR(${blankTest.split("{r}").join(String(r))}),"","${name}")`, result: allNamed ? name : "",
      };
      if (showSellerBuyer && ordered.includes(K)) {
        const kc = `$${colOf[K]}${r}`;
        const base = keyCols.length + 2;
        row.getCell(base).value = { formula: `IFERROR(INDEX(SellerList,MATCH(${kc},ContractList,0))&"","")`, result: "" };
        row.getCell(base + 1).value = { formula: `IFERROR(INDEX(BuyerList,MATCH(${kc},ContractList,0))&"","")`, result: "" };
      }
    }
  }
  return { rows: r - 2, skipped };
}

function buildCover(wb, norm, summary) {
  const ws = wb.addWorksheet("Cover");
  ws.getColumn(1).width = 4;
  ws.getColumn(2).width = 30;
  ws.getColumn(3).width = 90;
  const lines = [
    ["MINFin input file", null, { bold: true, size: 18 }],
    ["Built with the MINFin input file builder", null, { italic: true, color: { argb: COLOURS.note } }],
    [null],
    ["Size of this file", null, { bold: true, size: 13 }],
    ...SETS.map((s) => [s.label, String(norm.names[s.block].length) + (norm.spare && norm.names[s.block].length ? ` (plus ${norm.spare} spare)` : "")]),
    ["Years", `${norm.firstYear} to ${norm.lastYear}`],
    ["Rows on the data sheets", summary.map((s) => `${s.tab} ${s.rows}`).join(", ")],
    [null],
    ["How to fill it in", null, { bold: true, size: 13 }],
    ["1. SETS", "Type your names in the Name column, then give each technology a Group, each asset its Technology and each contract its Seller and Buyer."],
    ["2. Data sheets", "The grey key columns fill in by themselves from SETS. Do not type in them. Type values only in the Time independent column and the year columns."],
    ["3. Which column", "The Guide sheet says, for every parameter, what goes in the Time independent column and what goes in the year columns."],
    ["4. Leave blanks", "Leave a row blank if it does not apply. Blank tolerances mean the financing gap must be exactly zero, so enter SurplusTolerance and ShortfallTolerance."],
    ["5. Save in Excel", "Open and save this file in Excel or LibreOffice before running MINFin, so the formulas have saved values."],
    ["6. Check it", "Run  python minfin_opt.py \"YourFile.xlsx\" --no-solve  to check the file in a few seconds before a full run."],
    [null],
    ["Help", "Ask the MINFin Assistant on the MINFin website: https://energy-modelling-tools.github.io/minfin/assistant/"],
  ];
  let r = 2;
  for (const [a, b, font] of lines) {
    const row = ws.getRow(r++);
    if (a !== null && a !== undefined) row.getCell(2).value = a;
    if (b !== null && b !== undefined) { row.getCell(3).value = b; row.getCell(3).alignment = { wrapText: true, vertical: "top" }; }
    if (font) row.getCell(2).font = font;
    else if (a) row.getCell(2).font = { bold: true };
  }
}

function buildGuide(wb, guide) {
  const ws = wb.addWorksheet("Guide", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Parameter", width: 32 }, { header: "Sheet", width: 22 }, { header: "Meaning", width: 70 },
    { header: "Rows", width: 30 }, { header: "Format", width: 24 },
    { header: "Time independent column", width: 40 }, { header: "Year columns", width: 50 },
  ];
  styleHeader(ws.getRow(1));
  const order = [];
  for (const [tab, params] of TABS) for (const [name] of params) order.push([name, tab]);
  let r = 2;
  for (const [name, tab] of order) {
    const g = guide.find((e) => e.name === name && e.sheet.includes(tab)) || guide.find((e) => e.name === name);
    if (!g) continue;
    const row = ws.getRow(r++);
    row.values = [name, tab, g.meaning, g.rows, g.format, g.ti, g.years];
    row.alignment = { wrapText: true, vertical: "top" };
  }
}

async function buildWorkbook(ExcelJS, spec, guide) {
  const info = plan(spec);
  const norm = info.norm;
  const wb = new ExcelJS.Workbook();
  wb.creator = "MINFin input file builder";
  wb.calcProperties.fullCalcOnLoad = true;
  // Cover first, then SETS, then the data sheets, then the guide.
  const summary = info.sheets;
  buildCover(wb, norm, summary);
  buildSets(wb, norm);
  for (const [tab, params] of TABS) buildDataTab(wb, norm, tab, params);
  if (guide) buildGuide(wb, guide);
  return { wb, info };
}

const api = { SETS, TABS, plan, buildWorkbook, normalise };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.MINFinBuilder = api;
