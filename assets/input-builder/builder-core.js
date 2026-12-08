// MINFin input file builder.
// Builds an empty input workbook (a "shell") of the size the user chooses, laid out like the
// MINFin master input file: the same sheets, columns, parameter order, formulas and styling.
// The SETS sheet holds the names. Key cells on the data sheets are formulas that read SETS,
// so renaming a technology on SETS renames every row that uses it.
// Runs in the browser (window.MINFinBuilder) and in Node (module.exports), with ExcelJS.

// The sets on SETS, in order, with their named range.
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

// Fixed lists kept at the foot of SETS, as in the master file.
const CLASS_LISTS = [
  ["FINANCETYPE", "FinanceTypeList", ["Loan", "Equity"]],
  ["FINANCINGSECTOR", "FinancingSectorList", ["Public", "Private"]],
  ["INSTITUTIONTYPE", "InstitutionTypeList", ["Multilateral Agency", "Bilateral Agency", "Climate Funds", "National Government", "Foreign Government", "Commercial Bank", "Private Equity Fund"]],
  ["ORIGIN", "OriginList", ["Domestic", "International OECD", "International Other", "International China"]],
  ["SCHEDULE", "ScheduleList", ["EPP", "Annuity", "LumpSum", "Equity"]],
];

const T = "TECHNOLOGY", A = "ASSET", K = "CONTRACT", G = "GROUP", C = "FINANCIER", F = "FUEL", X = "CURRENCY";
// Row nesting, outermost first.
const NEST = [T, A, K, G, C, F, X];

// Every sheet: its key columns in order, whether it shows Seller and Buyer, and its blocks.
// A block is [name, keys] for rows built from SETS, or [name, keys, mode] where mode is
//   "positions"  one typed row per existing financing position (Volume)
//   "position"   one row per position, keys read from the Volume rows
//   "plants"     one typed row per plant with its own contract terms
//   "plant"      one row per plant (and currency), keys read from the first plant rows
const TABS = [
  ["Other", [T, X], false, [
    ["BaseYear", []], ["ExchangeRate", [X]], ["DiscountRate", [T]],
  ]],
  ["InvestmentNeed", [T, X], false, [
    ["CapitalCost", [T, X]], ["ImportedContentShare", [T]], ["ImportDutyRate", [T]], ["ImportSubsidyRate", [T]],
    ["CapitalVATRate", [T]], ["CapitalSubsidyRate", [T]], ["DutyInVATBase", [T]], ["SubsidyInVATBase", [T]],
    ["DutyInSubsidyBase", [T]], ["SubsidyInSubsidyBase", [T]], ["NewCapacity", [T]],
  ]],
  ["ExistingFinancing", [X, C, A], false, [
    ["Volume", [X, C, A], "positions"], ["cy", [C, A], "position"], ["LoanTenor", [C, A], "position"],
    ["PrincipalGrace", [C, A], "position"], ["InterestGrace", [C, A], "position"],
    ["EquityHoldingPeriod", [C, A], "position"], ["PI", [C, A], "position"], ["FinMode", [C, A], "position"],
    ["InterestRate", [X, C, A], "position"], ["ReturnOnEquity", [X, C, A], "position"],
    ["RepaymentSchedule", [C, A], "position"], ["ExistingCapacity", [A]],
  ]],
  ["NewFinancing", [T, X, C, G], false, [
    ["LoanTenor", [T, C]], ["PrincipalGrace", [T, C]], ["InterestGrace", [T, C]], ["EquityHoldingPeriod", [T, C]],
    ["FinMode", [T, C]], ["MinimumDSCR", [T]], ["MaximumDSCR", [T]], ["FinancingCeiling", [C, X]],
    ["FinancingCeilingGroup", [G, C, X]], ["EquityFinancierShareLowerLimit", [T, C]],
    ["EquityFinancierShareUpperLimit", [T, C]], ["DebtFinancierShareLowerLimit", [T, C]],
    ["DebtFinancierShareUpperLimit", [T, C]], ["EquityCurrencyShareLowerLimit", [T, C, X]],
    ["EquityCurrencyShareUpperLimit", [T, C, X]], ["DebtCurrencyShareLowerLimit", [T, C, X]],
    ["DebtCurrencyShareUpperLimit", [T, C, X]], ["SurplusTolerance", [T]], ["ShortfallTolerance", [T]],
    ["InterestRate", [T, C, X]], ["ReturnOnEquity", [T, C, X]], ["GearingLowerLimit", [T]],
    ["GearingUpperLimit", [T]], ["FinancierContributionUpperLimit", [T, C]],
  ]],
  ["ContractedNetRevenue", [T, K, A, X], true, [
    ["ContractedOutput", [T]], ["ContractedOutputActivityRatio", [K]], ["ContractedCapacityActivityRatio", [K]],
    ["ContractedCapacityActivityRatio", [K, A], "plants"], ["ContractedCapacity", [K]],
    ["ContractedOutputShortfall", [K]], ["UnderdeliveryPenaltyRate", [K, X]],
    ["ContractedOutputRateLowerLimit", [K, X]], ["ContractedOutputRateLowerLimit", [K, A, X], "plant"],
    ["ContractedOutputRateUpperLimit", [K, X]], ["ContractedOutputRateUpperLimit", [K, A, X], "plant"],
    ["ContractedCapacityRateLowerLimit", [K, X]], ["ContractedCapacityRateLowerLimit", [K, A, X], "plant"],
    ["ContractedCapacityRateUpperLimit", [K, X]], ["ContractedCapacityRateUpperLimit", [K, A, X], "plant"],
    ["ContractLength", [K]], ["RateEscalationLowerLimit", [K, X]], ["RateEscalationLowerLimit", [K, A, X], "plant"],
    ["RateEscalationUpperLimit", [K, X]], ["RateEscalationUpperLimit", [K, A, X], "plant"],
    ["ContractedCapacity", [K, A], "plant"],
  ]],
  ["MarketRevenue", [T, K, A, X], true, [
    ["MarketOutput", [T]], ["MarketOutputActivityRatio", [K]], ["MarketOutputRateLowerLimit", [K, X]],
    ["MarketOutputRateUpperLimit", [K, X]], ["RateEscalationLowerLimit", [K, X]], ["RateEscalationUpperLimit", [K, X]],
  ]],
  ["NonOperatingRevenue", [T, X, C, G], false, [
    ["Capacity", [T]], ["TotalOutput", [T]], ["ForgoneOutput", [T]], ["EmissionsSavings", [T]],
    ["Receivables", [T, X]], ["ForgoneOutputRate", [T, X]], ["CapacitySubsidyRate", [T, X]],
    ["OutputSubsidyRate", [T, X]], ["CarbonPrice", [T, X]], ["GrantsLowerLimit", [T, C, X]],
    ["GrantsUpperLimit", [T, C, X]], ["GrantsCeiling", [C, X]], ["GrantsCeilingGroup", [G, C, X]],
  ]],
  ["Expenses", [T, K, A, F, X], true, [
    ["OperationalLife", [T]], ["OperationalLife", [A]], ["DepreciationMethod", [T]], ["OperationalStatus", [T]],
    ["InputUse", [T, F]], ["ExcessEmissions", [T]], ["FixedCost", [T, X]], ["VariableCost", [T, F, X]],
    ["FuelVATRate", [T, F]], ["FuelSubsidyRate", [T, F]], ["ExciseDutyRate", [T, F, X]],
    ["ExciseSubsidyRate", [T, F, X]], ["CapacityTaxRate", [T, X]], ["CarbonTaxRate", [T, X]],
    ["OutputTaxRate", [T]], ["CorporateTaxRate", [T]], ["Liabilities", [T, X]],
    ["ContractedInputActivityRatio", [K]], ["MarketInputActivityRatio", [K]],
  ]],
];

const HEADER_FONT = { bold: true, color: { argb: "FFFFFFFF" } };
const HEADER_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FF051C2C" } };
// Cells the user types in are light blue, as in the master file (theme accent 1, 80% lighter).
// Cells filled by formula have no fill.
const INPUT_ARGB = "FFDCE6F2";
const INPUT_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: INPUT_ARGB } };

function colLetter(n) {
  let s = "";
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function cleanNames(list) {
  return (list || []).map((s) => String(s).trim()).filter(Boolean);
}

function int(v, fallback) {
  const n = Math.floor(Number(v));
  return v !== "" && v !== null && v !== undefined && Number.isFinite(n) ? n : fallback;
}

// Normalise the user's choices.
function normalise(spec) {
  const names = {};
  for (const s of SETS) {
    const given = cleanNames((spec.names || {})[s.block]);
    const count = given.length || Math.max(0, int((spec.counts || {})[s.block], 0));
    const out = [];
    for (let i = 0; i < count; i++) out.push(given[i] || `${s.prefix}_${String(i + 1).padStart(2, "0")}`);
    names[s.block] = out;
  }
  for (const s of SETS) {
    const seen = new Set();
    for (const n of names[s.block]) {
      if (seen.has(n)) throw new Error(`${s.label}: the name "${n}" appears twice.`);
      seen.add(n);
    }
  }
  const firstYear = int(spec.firstYear, 2010);
  const lastYear = int(spec.lastYear, 2070);
  const existingFirstYear = int(spec.existingFirstYear, Math.min(1950, firstYear));
  if (lastYear < firstYear) throw new Error("The last year must be after the first year.");
  if (existingFirstYear > firstYear) throw new Error("The first year on ExistingFinancing must not be after the first year of the other sheets.");
  if (lastYear - existingFirstYear > 150) throw new Error("Please choose a range of at most 150 years.");
  return {
    names, firstYear, lastYear, existingFirstYear,
    baseYear: int(spec.baseYear, null),
    spare: Math.max(0, int(spec.spare, 0)),
    positions: Math.max(0, int(spec.positions, 0)),
    plants: Math.max(0, int(spec.plants, 0)),
  };
}

function count(norm, key) { return norm.names[BY_KEY[key].block].length; }

function blockRows(norm, keys, mode) {
  if (mode === "positions" || mode === "position") return count(norm, A) ? norm.positions : 0;
  if (mode === "plants") return count(norm, A) && count(norm, K) ? norm.plants : 0;
  if (mode === "plant") {
    if (!count(norm, A) || !count(norm, K)) return 0;
    return keys.includes(X) ? norm.plants * count(norm, X) : norm.plants;
  }
  if (!keys.length) return 1;
  return keys.reduce((p, k) => p * count(norm, k), 1);
}

// Count the rows each sheet will have, without building anything.
function plan(spec) {
  const norm = normalise(spec);
  const sheets = [];
  const rowsOf = {};
  let total = 0;
  for (const [tab, , , blocks] of TABS) {
    let rows = 0;
    for (const [name, keys, mode] of blocks) {
      const n = blockRows(norm, keys, mode);
      rows += n;
      rowsOf[`${name}|${tab}`] = (rowsOf[`${name}|${tab}`] || 0) + n;
    }
    sheets.push({ tab, rows });
    total += rows;
  }
  return { norm, sheets, total, rowsOf, years: norm.lastYear - norm.firstYear + 1 };
}

function styleHeader(row) {
  row.eachCell((cell) => { cell.font = HEADER_FONT; cell.fill = HEADER_FILL; });
}

function buildSets(wb, norm) {
  const ws = wb.addWorksheet("SETS", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.getRow(1).values = ["SET", "Name", "Description", "Group", "Technology", "Seller", "Buyer"];
  styleHeader(ws.getRow(1));
  [21, 36, 67, 16, 16, 16, 16].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  let r = 2;
  for (const s of SETS) {
    const named = norm.names[s.block];
    const slots = Math.max(1, named.length + norm.spare);
    const start = r;
    for (let i = 0; i < slots; i++, r++) {
      const row = ws.getRow(r);
      row.getCell(1).value = s.block;
      row.getCell(1).font = { bold: true };
      if (named[i] !== undefined) row.getCell(2).value = named[i];
      row.getCell(2).fill = INPUT_FILL;
      row.getCell(3).fill = INPUT_FILL;
      if (s.block === "TECHNOLOGIES") row.getCell(4).fill = INPUT_FILL;
      if (s.block === "ASSETS") row.getCell(5).fill = INPUT_FILL;
      if (s.block === "CONTRACTS") { row.getCell(6).fill = INPUT_FILL; row.getCell(7).fill = INPUT_FILL; }
      if (s.block === "TECHNOLOGIES") row.getCell(4).dataValidation = { type: "list", allowBlank: true, formulae: ["GroupList"] };
      if (s.block === "ASSETS") row.getCell(5).dataValidation = { type: "list", allowBlank: true, formulae: ["TechList"] };
      if (s.block === "CONTRACTS") {
        row.getCell(6).dataValidation = { type: "list", allowBlank: true, formulae: ["TechList"] };
        row.getCell(7).dataValidation = { type: "list", allowBlank: true, formulae: ["TechList"] };
      }
    }
    wb.definedNames.add(`SETS!$B$${start}:$B$${r - 1}`, s.list);
  }
  for (const [block, list, members] of CLASS_LISTS) {
    const head = ws.getRow(r++).getCell(1);
    head.value = `-- ${block} --`;
    head.font = { bold: true };
    const start = r;
    for (const m of members) {
      const row = ws.getRow(r++);
      row.getCell(1).value = block;
      row.getCell(1).font = { bold: true };
      row.getCell(2).value = m;
    }
    wb.definedNames.add(`SETS!$B$${start}:$B$${r - 1}`, list);
  }
}

// =IF(INDEX(TechList,3)="","",INDEX(TechList,3)), with its saved value.
function pick(norm, key, i) {
  const s = BY_KEY[key];
  const member = norm.names[s.block][i];
  const idx = `INDEX(${s.list},${i + 1})`;
  return { formula: `IF(${idx}="","",${idx})`, result: member === undefined ? "" : member };
}

// =IF($C$5="","",$C$5): a key read from another row.
function link(col, row) {
  return { formula: `IF($${col}$${row}="","",$${col}$${row})`, result: "" };
}

function buildDataTab(wb, norm, tab, keyCols, sellerBuyer, blocks, state) {
  const header = ["Parameter", ...keyCols];
  if (sellerBuyer) header.push("Seller (from SETS)", "Buyer (from SETS)");
  header.push("Time independent value");
  const tiCol = header.length;
  const first = tab === "ExistingFinancing" ? norm.existingFirstYear : norm.firstYear;
  for (let y = first; y <= norm.lastYear; y++) header.push(y);

  const ws = wb.addWorksheet(tab, { views: [{ state: "frozen", xSplit: tiCol, ySplit: 1 }] });
  ws.getRow(1).values = header;
  styleHeader(ws.getRow(1));
  ws.getColumn(1).width = 32;
  for (let j = 2; j < tiCol; j++) ws.getColumn(j).width = 17;
  ws.getColumn(tiCol).width = 18;
  for (let j = tiCol + 1; j <= header.length; j++) ws.getColumn(j).width = 10.5;

  const colOf = Object.fromEntries(keyCols.map((k, i) => [k, colLetter(i + 2)]));
  const cellOf = (row, key) => row.getCell(keyCols.indexOf(key) + 2);
  const paramCell = (row, r, name, keys, filled) => {
    const test = keys.map((k) => `$${colOf[k]}${r}=""`).join(",");
    row.getCell(1).value = { formula: `IF(OR(${test}),"","${name}")`, result: filled ? name : "" };
  };
  const sellerBuyerCells = (row, r) => {
    const base = keyCols.length + 2;
    row.getCell(base).value = { formula: `IFERROR(INDEX(SETS!$F:$F,MATCH(${colOf[K]}${r},SETS!$B:$B,0)),"")`, result: "" };
    row.getCell(base + 1).value = { formula: `IFERROR(INDEX(SETS!$G:$G,MATCH(${colOf[K]}${r},SETS!$B:$B,0)),"")`, result: "" };
  };

  let r = 2;
  for (const [name, keys, mode] of blocks) {
    const n = blockRows(norm, keys, mode);
    if (!keys.length) {
      const row = ws.getRow(r++);
      row.getCell(1).value = name;
      if (name === "BaseYear" && norm.baseYear) row.getCell(tiCol).value = norm.baseYear;
      continue;
    }
    if (!n) continue;

    if (mode === "positions") {
      // One typed row per existing loan or equity position, with drop-down lists.
      state.positionsStart = r;
      const lists = { [X]: "CurrencyList", [C]: "FinancierList", [A]: "AssetList" };
      for (let i = 0; i < n; i++, r++) {
        const row = ws.getRow(r);
        row.getCell(1).value = name;
        for (const k of keys) {
          cellOf(row, k).dataValidation = { type: "list", allowBlank: true, formulae: [lists[k]] };
          cellOf(row, k).fill = INPUT_FILL;
        }
      }
      continue;
    }
    if (mode === "position") {
      for (let i = 0; i < n; i++, r++) {
        const row = ws.getRow(r);
        for (const k of keys) cellOf(row, k).value = link(colOf[k], state.positionsStart + i);
        paramCell(row, r, name, keys, false);
      }
      continue;
    }
    if (mode === "plants") {
      // One typed row per plant: its contract and asset are chosen from drop-down lists.
      state.plantsStart = r;
      for (let i = 0; i < n; i++, r++) {
        const row = ws.getRow(r);
        cellOf(row, K).dataValidation = { type: "list", allowBlank: true, formulae: ["ContractList"] };
        cellOf(row, A).dataValidation = { type: "list", allowBlank: true, formulae: ["AssetList"] };
        cellOf(row, K).fill = INPUT_FILL;
        cellOf(row, A).fill = INPUT_FILL;
        paramCell(row, r, name, keys, false);
        if (sellerBuyer) sellerBuyerCells(row, r);
      }
      continue;
    }
    if (mode === "plant") {
      const perPlant = keys.includes(X) ? count(norm, X) : 1;
      for (let i = 0; i < n; i++, r++) {
        const row = ws.getRow(r);
        const src = state.plantsStart + Math.floor(i / perPlant);
        cellOf(row, K).value = link(colOf[K], src);
        cellOf(row, A).value = link(colOf[A], src);
        if (keys.includes(X)) cellOf(row, X).value = pick(norm, X, i % perPlant);
        paramCell(row, r, name, keys, false);
        if (sellerBuyer) sellerBuyerCells(row, r);
      }
      continue;
    }

    // Rows built from SETS: every combination of the named members.
    const ordered = NEST.filter((k) => keys.includes(k));
    const size = Object.fromEntries(ordered.map((k) => [k, count(norm, k)]));
    const stride = {};
    let acc = 1;
    for (let i = ordered.length - 1; i >= 0; i--) { stride[ordered[i]] = acc; acc *= size[ordered[i]]; }
    for (let i = 0; i < n; i++, r++) {
      const row = ws.getRow(r);
      for (const k of ordered) cellOf(row, k).value = pick(norm, k, Math.floor(i / stride[k]) % size[k]);
      paramCell(row, r, name, keys, true);
      if (sellerBuyer && keys.includes(K)) sellerBuyerCells(row, r);
    }
  }
  // Value cells of every parameter row are input cells: a rule colours them once the row
  // has a parameter name, so rows that fill in later (positions, plants) light up too.
  if (r > 2) {
    const ref = `${colLetter(tiCol)}2:${colLetter(header.length)}${r - 1}`;
    ws.addConditionalFormatting({
      ref,
      rules: [{ type: "expression", priority: 1, formulae: ['$A2<>""'],
        style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: INPUT_ARGB } } } }],
    });
  }
}

function buildCover(wb, norm) {
  const ws = wb.addWorksheet("Cover");
  [3, 26, 96, 3].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  const put = (r, b, c, bold = true, size = 11) => {
    const row = ws.getRow(r);
    if (b !== null) { row.getCell(2).value = b; row.getCell(2).font = { bold, size }; }
    if (c !== null) { row.getCell(3).value = c; row.getCell(3).alignment = { wrapText: true, vertical: "top" }; }
  };
  put(4, "MINFin", null, true, 26);
  put(6, "INPUT WORKBOOK", null);
  put(8, "DOCUMENT", null);
  put(9, "Author", "");
  put(10, "Version", "");
  put(11, "Released", "");
  put(12, "Licence", "MIT Copyright (c) 2026");
  put(13, "Citation", "Luscombe et al., (2027) MINFin: The Model for Informed National Financing\nAn introduction to its rationale, structure and development.");

  let r = 16;
  put(r++, "SIZE OF THIS FILE", null);
  for (const s of SETS) put(r++, s.label, String(norm.names[s.block].length), false);
  put(r++, "Existing financing positions", String(norm.names.ASSETS.length ? norm.positions : 0), false);
  put(r++, "Plants with own contract rows", String(norm.names.ASSETS.length && norm.names.CONTRACTS.length ? norm.plants : 0), false);
  put(r++, "Years", `${norm.firstYear} to ${norm.lastYear}, and from ${norm.existingFirstYear} on ExistingFinancing`, false);
  r++;
  put(r++, "COLOURS", null);
  {
    const row = ws.getRow(r++);
    row.getCell(2).value = "Light blue";
    row.getCell(2).fill = INPUT_FILL;
    row.getCell(2).font = { bold: true, size: 11 };
    row.getCell(3).value = "Enter data here. On the data sheets a row turns light blue once it has a parameter name.";
    const row2 = ws.getRow(r++);
    row2.getCell(2).value = "White";
    row2.getCell(2).font = { bold: true, size: 11 };
    row2.getCell(2).border = { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } };
    row2.getCell(3).value = "Filled in by formula from SETS. Do not type here.";
    const row3 = ws.getRow(r++);
    row3.getCell(2).value = "Dark blue";
    row3.getCell(2).fill = HEADER_FILL;
    row3.getCell(2).font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
    row3.getCell(3).value = "Column headings.";
  }
  r++;
  put(r++, "HOW TO FILL IT IN", null);
  const steps = [
    ["SETS", "Type your names in the Name column. Give each technology its Group, each asset its Technology, and each contract its Seller and, if it has one, its Buyer. The other sheets follow, because their key cells are formulas that read SETS."],
    ["ExistingFinancing", "Each Volume row is one existing loan or equity position. Choose its currency, financier and asset from the drop-down lists. Its rows for cy, LoanTenor and the other terms fill in by themselves."],
    ["Plant rows", "On ContractedNetRevenue, the ContractedCapacityActivityRatio rows with an ASSET column are plants with their own contract terms. Choose each plant's contract and asset there. Its other plant rows fill in by themselves."],
    ["Values", "Type values only in the Time independent column and the year columns. The ParameterIndex and Guide sheets say which column each parameter uses."],
    ["Prices", "Contract and market prices are chosen by MINFin within their lower and upper limits. To fix a price, enter the same value as both limits."],
    ["Blanks", "Leave a row blank if it does not apply. Blank SurplusTolerance and ShortfallTolerance mean the financing gap must be exactly zero."],
    ["Check", "Save the file in Excel, then run  python minfin_opt.py \"YourFile.xlsx\" --no-solve  to check it in a few seconds."],
  ];
  for (const [a, b] of steps) put(r++, a, b);
}

function buildParameterIndex(wb, index, info) {
  const ws = wb.addWorksheet("ParameterIndex", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.getRow(1).values = ["Kind", "Name", "Index", "Tab", "Enumerated", "Rows", "Unit", "Eq", "TimeIndependent", "Description"];
  styleHeader(ws.getRow(1));
  [11, 34, 22, 22, 11, 8, 16, 26, 16, 100].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  let r = 2;
  for (const p of index.params) {
    const rows = info.rowsOf[`${p.name}|${p.tab}`];
    ws.getRow(r++).values = [p.kind, p.name, p.index, p.tab, "yes", rows === undefined ? 0 : rows, p.unit, p.eq, p.ti, p.desc];
  }
  r += 2;
  for (const e of index.extra) {
    if (e.heading) {
      r++;
      const cell = ws.getRow(r++).getCell(1);
      cell.value = e.heading;
      cell.font = { bold: true };
    } else {
      const row = ws.getRow(r++);
      row.getCell(1).value = e.term;
      row.getCell(2).value = e.text;
    }
  }
}

function buildGuide(wb, guide) {
  const ws = wb.addWorksheet("Guide", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.getRow(1).values = ["Parameter", "Sheet", "Meaning", "Rows", "Format", "Time independent column", "Year columns"];
  styleHeader(ws.getRow(1));
  [32, 22, 70, 30, 24, 40, 50].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  const seen = new Set();
  let r = 2;
  for (const [tab, , , blocks] of TABS) {
    for (const [name] of blocks) {
      if (seen.has(name + "|" + tab)) continue;
      seen.add(name + "|" + tab);
      const g = guide.find((e) => e.name === name && e.sheet.includes(tab)) || guide.find((e) => e.name === name);
      if (!g) continue;
      const row = ws.getRow(r++);
      row.values = [name, tab, g.meaning, g.rows, g.format, g.ti, g.years];
      row.alignment = { wrapText: true, vertical: "top" };
    }
  }
}

async function buildWorkbook(ExcelJS, spec, guide, index) {
  const info = plan(spec);
  const norm = info.norm;
  const wb = new ExcelJS.Workbook();
  wb.creator = "MINFin input file builder";
  wb.calcProperties.fullCalcOnLoad = true;
  buildCover(wb, norm);
  buildSets(wb, norm);
  const state = {};
  for (const [tab, keyCols, sellerBuyer, blocks] of TABS) buildDataTab(wb, norm, tab, keyCols, sellerBuyer, blocks, state);
  if (index) buildParameterIndex(wb, index, info);
  if (guide) buildGuide(wb, guide);
  return { wb, info };
}

const api = { SETS, TABS, plan, buildWorkbook, normalise };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.MINFinBuilder = api;
