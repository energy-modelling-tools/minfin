# MINFin Assistant Knowledge File

## How to use this file

This file is the only source of knowledge for the MINFin assistant. The assistant helps users install MINFin, fill in the input file, build scenarios and read the results.

**Scope.** This file describes MINFin as published on the MINFin website. There is one MINFin model.

**Rules for the assistant**

1. Answer only from this file. If the answer is not here, say so and direct the user to the MINFin team through the Get Involved page.
2. Use parameter, variable and sheet names exactly as they are written here. Never invent a parameter, sheet, command or default value.
3. Give a small numerical example with every explanation of a parameter or calculation.
4. For every input, name the sheet it sits on and say whether it goes in the Time independent column or a year column.
5. When a user reports an install or run problem, ask for their operating system and the full error message before answering.
6. Refer to the model only as MINFin. Never mention version numbers or earlier versions.
7. Explain how to test a financing choice in MINFin. Do not advise on which financing terms a country should choose.
8. Remind users not to paste confidential project or ministry data into the chat.
9. Keep answers short. Give steps as a numbered list.

## What MINFin is

MINFin (Model for Informed National Financing) is an open-source cashflow model that tests whether an infrastructure investment plan can be financed. It was built for power sector plans in emerging markets and developing economies, and its structure can be applied to other sectors.

MINFin answers three questions for every technology and every year.

| Question | MINFin result | Meaning |
| --- | --- | --- |
| How much must be built? | InvestmentNeeds | Capital cost including duties and VAT, net of subsidies |
| What must be paid to financiers? | FinancingRequirement | Debt service plus equity returns, on existing and new infrastructure |
| What cash is there to pay them? | FundingAvailability | Revenue minus expenses |

The headline result is the FinancingGap. It equals FinancingRequirement minus FundingAvailability. A positive gap is a shortfall. A negative gap is a surplus.

**Example.** A technology owes 16.55 million to its financiers in 2028. Its revenue is 30 million and its expenses are 10 million, so FundingAvailability is 20 million. The FinancingGap is 16.55 minus 20, which is minus 3.45 million. The technology has a surplus of 3.45 million that year.

**What goes in.** MINFin does not decide what to build or how much each plant generates. Those quantities come from an energy system model or a national plan. Examples are capital cost, capacity, output and fuel use by technology and year. The user adds the financial inputs, which are financing terms, tariffs, taxes, subsidies and exchange rates.

**What MINFin chooses.** MINFin is an optimisation model. Within limits set by the user, it chooses the mix of financiers, the split between debt and equity, the currency of each loan, the grants drawn and the tariffs. Where the user sets a lower limit equal to the upper limit, the value is fixed and MINFin has no choice.

**What MINFin does not do.** It keeps no cash balance between years and does not carry tax losses forward. Each year's gap stands on its own.

## Getting set up

MINFin runs on the user's own computer as a Python program. It reads one Excel input workbook and writes one Excel results workbook.

**Availability.** The code is being prepared for public release on GitHub. Until it is published, tell users that the code is coming soon and point them to the Python page of the MINFin website.

**What a user needs**

| Item | Purpose |
| --- | --- |
| Python 3 | Runs the model |
| The MINFin code folder | Contains `minfin_opt.py` and `requirements.txt` |
| The packages in `requirements.txt` | `pyomo` builds the model, `openpyxl` and `pandas` read and write Excel, `highspy` is the HiGHS solver |
| Excel or another spreadsheet program | Edits the input workbook and opens the results |

**Steps**

1. Install Python 3 from python.org. On Windows, tick "Add Python to PATH" during installation.
2. Download the MINFin code folder from GitHub and unzip it.
3. Open a terminal (Command Prompt on Windows, Terminal on Mac) and move into the MINFin folder.
4. Install the packages with `pip install -r requirements.txt`. This also installs the HiGHS solver, so nothing else needs installing.
5. Check the installation with `python -m pytest tests`. Every test should pass.
6. Run the model on an input file.

**Running the model**

```
python minfin_opt.py "MyInputFile.xlsx" --linearise --solver highs --output results.xlsx
```

| Part of the command | Meaning |
| --- | --- |
| `"MyInputFile.xlsx"` | The input workbook. Keep the quotation marks if the name has spaces |
| `--linearise` | Solves the model in terms of the amounts financed. Always include it |
| `--solver highs` | Uses the HiGHS solver |
| `--output results.xlsx` | Writes the results to this workbook |

A national model with 17 technologies and a horizon to 2070 takes about two minutes.

**Other options**

| Option | Use |
| --- | --- |
| `--first-year 2026` | Start the run in a later year than BaseYear |
| `--last-year 2050` | End the run before the last year in the workbook |
| `--diagnostics checks.xlsx` | Also writes a workbook showing the financing split beside its limits, the grant and rate bounds and the existing positions |
| `--no-solve` | Reads and checks the input file without solving. Useful for finding input errors quickly |
| `--fx-divide` | Only for input files that give ExchangeRate as units of the other currency per unit of reporting currency |

**If the limits cannot be met.** The model stops and lists which limits fail, by technology and year. The user then loosens those limits in the input file and runs again.

**Common setup problems**

| What the user sees | Likely cause | Fix |
| --- | --- | --- |
| `python is not recognized` or `command not found` | Python is not installed or not on PATH | Reinstall Python and tick "Add Python to PATH". On Mac try `python3` |
| `ModuleNotFoundError: No module named 'pyomo'` (or `openpyxl`, `pandas`, `highspy`) | Packages not installed in this Python | Run `pip install -r requirements.txt` again. On Mac try `pip3` |
| A message that the solver is not available | `highspy` is missing, or another solver name was typed | Reinstall the packages and use `--solver highs` |
| `Other!BaseYear is empty` | BaseYear is blank on the Other sheet | Enter the first model year in BaseYear |
| `FileNotFoundError` naming the workbook | The terminal is in a different folder from the input file | Move into the folder holding the file, or give the full path in quotation marks |
| Changes to the input file have no effect | The workbook was not saved, or is still open | Save and close the workbook before running |

## The input file

All inputs sit in one Excel workbook with three reference sheets and eight data sheets. The ParameterIndex sheet inside the workbook is the authority on where each parameter goes.

**Sheets**

| Sheet | What goes on it |
| --- | --- |
| Cover | Description of the file |
| SETS | The lists that define the model. Groups, technologies, currencies, financiers, fuels, assets and contracts |
| ParameterIndex | Every parameter, its sheet, its indices and whether it is time independent |
| Other | BaseYear, DiscountRate, ExchangeRate |
| InvestmentNeed | CapitalCost, ImportedContentShare, import duty and subsidy rates, CapitalVATRate, CapitalSubsidyRate and the four tax-base switches |
| ExistingFinancing | Loans and equity already in place. Volume, cy, RepaymentSchedule, InterestRate, ReturnOnEquity, LoanTenor, PrincipalGrace, InterestGrace, EquityHoldingPeriod, FinMode, PI, ExistingCapacity |
| NewFinancing | Terms and limits for new build. InterestRate, ReturnOnEquity, LoanTenor, grace periods, EquityHoldingPeriod, FinMode, financier and currency share limits, FinancingCeiling, MinimumDSCR, MaximumDSCR, SurplusTolerance, ShortfallTolerance |
| ContractedNetRevenue | Contracts such as power purchase agreements. Activity ratios, ContractedOutput, ContractedCapacity, contracted rates and their limits, ContractLength, escalation limits, shortfall and penalty rate |
| MarketRevenue | Sales outside contracts. MarketOutputActivityRatio, MarketOutput, MarketOutputRate and its limits |
| NonOperatingRevenue | Receivables, capacity and output subsidy rates, EmissionsSavings, CarbonPrice, ForgoneOutput, Grants and grant limits |
| Expenses | VariableCost, InputUse, fuel taxes and subsidies, FixedCost, CapacityTaxRate, OutputTaxRate, ExcessEmissions, CarbonTaxRate, Liabilities, CorporateTaxRate, depreciation inputs |

**How SETS works**

- Each technology is assigned to one group, for example state utility or independent producer.
- Each asset (an existing plant or an existing loan tranche) is assigned to one technology.
- Each contract names one seller and one buyer.
- Names entered in SETS fill the key columns of the data sheets by formula. Users do not type names on the data sheets.

**How a data sheet is laid out**

Each row is one parameter for one combination of keys, such as technology, financier and currency. After the key columns comes a column called "Time independent value", then one column per year.

| Parameter | TECHNOLOGY | CURRENCY | Time independent value | 2026 | 2027 | 2028 |
| --- | --- | --- | --- | --- | --- | --- |
| CapitalCost | Solar | USD |  | 100 |  | 50 |
| OperationalLife | Solar |  | 25 |  |  |  |

In this example Solar has capital spending of 100 in 2026 and 50 in 2028. Those two years become its commitment years. Its operational life of 25 years does not change, so it goes in the Time independent column.

**Input rules**

1. Check ParameterIndex for each parameter. A parameter flagged Y goes in the Time independent column. A parameter flagged N goes in the year columns.
2. Never fill both the Time independent column and the year columns for the same row.
3. CapitalCost must go in year columns. A value in the Time independent column is ignored and the technology gets no commitment year.
4. Enter all rates and shares as decimals. Eight percent is 0.08.
5. ExchangeRate is the number of units of the reporting currency per one unit of the other currency. The reporting currency has the value 1 in every year.
6. Every currency in use needs an ExchangeRate in every year, including construction years.
7. On NewFinancing, loan and equity terms can differ by build year. The Time independent value is the default for every build year. A value in a year column overrides it for the tranche committed that year.
8. A technology can have EmissionsSavings or ExcessEmissions, never both.

**Exchange rate example.** The reporting currency is USD and one dollar buys 130 shillings. The ExchangeRate for KES is 1 divided by 130, which is 0.00769. A cost of 1,300 million KES becomes 1,300 × 0.00769, which is 10 million USD.

**Checks to run before the model**

- Financier shares can sum to 1 for each technology and build year.
- Currency shares can sum to 1 for each financier.
- InterestGrace is no longer than PrincipalGrace.
- PrincipalGrace is shorter than LoanTenor.
- Activity ratios sum to 1 for each seller in each year.
- ContractedOutput is no larger than TotalOutput.
- No year column is earlier than BaseYear for new-build inputs.

## Parameter glossary

Every input parameter is listed below by sheet, with its meaning and an example value. Money values are in the currency of the row. Rates and shares are decimals.

### Other

| Parameter | Meaning | Example |
| --- | --- | --- |
| BaseYear | First model year. Discounted results are expressed in this year | 2026 |
| DiscountRate | Discount rate, one per technology | 0.10 |
| ExchangeRate | Units of reporting currency per unit of the row's currency, by year | 0.00769 for KES when reporting in USD |

**Discounting example.** A financing requirement of 16.55 in 2028, with BaseYear 2026 and DiscountRate 0.10, is divided by 1.10 squared. The discounted value is 13.68.

### InvestmentNeed

| Parameter | Meaning | Example |
| --- | --- | --- |
| CapitalCost | Capital cost before taxes and subsidies. Years with a value become commitment years | 100 in 2026 |
| ImportedContentShare | Share of capital cost that is imported | 0.6 |
| ImportDutyRate | Duty rate on the imported share | 0.10 |
| ImportSubsidyRate | Duty relief rate on the imported share | 0 |
| CapitalVATRate | VAT rate on capital goods | 0.16 |
| DutyInVATBase | 1 if VAT is charged on cost plus duty, 0 if on cost only | 1 |
| SubsidyInVATBase | 1 if import subsidy is deducted before VAT, 0 if not | 0 |
| CapitalSubsidyRate | Capital subsidy rate | 0 |
| DutyInSubsidyBase | 1 if the capital subsidy is calculated on cost plus duty | 0 |
| SubsidyInSubsidyBase | 1 if import subsidy is deducted before the capital subsidy is calculated | 0 |

**Capital cost example.** CapitalCost is 100, ImportedContentShare 0.6 and ImportDutyRate 0.10, so ImportDuty is 6. CapitalVATRate is 0.16 with DutyInVATBase 1, so CapitalVAT is 0.16 × 106, which is 16.96. With no subsidies, TotalCapitalCost is 100 + 6 + 16.96, which is 122.96.

### ExistingFinancing

One row per asset and financier. These positions are already contracted, so MINFin does not change them.

| Parameter | Meaning | Example |
| --- | --- | --- |
| Volume | Full amount of debt or equity originally committed, not the balance outstanding | 200 |
| cy | Year the loan or equity was committed | 2018 |
| RepaymentSchedule | EPP (equal principal payments), Annuity (level payments), LumpSum (bullet), or Equity | EPP |
| InterestRate | Interest rate on the debt | 0.05 |
| ReturnOnEquity | Annual return paid on equity. It covers both the return on and the return of the capital | 0.12 |
| LoanTenor | Total loan term in years from cy | 15 |
| PrincipalGrace | Years from cy with no principal repayment | 3 |
| InterestGrace | Years from cy in which interest is added to the balance instead of paid | 0 |
| EquityHoldingPeriod | Years from cy over which equity earns its return | 20 |
| FinMode | 1 for a fixed rate set in the commitment year, 0 for a floating rate read each year | 1 |
| PI | Bullet loans only. 1 if interest is rolled up and paid at maturity, 0 if interest is paid each year | 0 |
| ExistingCapacity | Capacity of an existing plant, entered in its build-year column | 50 MW in 2015 |

### NewFinancing

One row per technology and financier, and per currency where relevant.

| Parameter | Meaning | Example |
| --- | --- | --- |
| InterestRate | Interest rate a financier charges on new debt, by currency | 0.06 |
| ReturnOnEquity | Return a financier requires on new equity, by currency | 0.12 |
| LoanTenor, PrincipalGrace, InterestGrace, EquityHoldingPeriod, FinMode | Same meaning as on ExistingFinancing, counted from each commitment year | 10, 2, 0, 20, 1 |
| DebtFinancierShareLowerLimit and UpperLimit | Lowest and highest share of a tranche a financier may fund as debt | 0 and 0.5 |
| EquityFinancierShareLowerLimit and UpperLimit | Lowest and highest share a financier may fund as equity | 0 and 0.3 |
| DebtCurrencyShareLowerLimit and UpperLimit | Lowest and highest share of a financier's debt in a given currency | 0 and 1 |
| EquityCurrencyShareLowerLimit and UpperLimit | Lowest and highest share of a financier's equity in a given currency | 0 and 1 |
| GearingLowerLimit and UpperLimit | Lowest and highest total debt share of a tranche, across all financiers | 0.5 and 0.8 |
| FinancierContributionUpperLimit | Highest share of total investment needs one financier may provide, counting debt, equity and grants | 0.35 |
| FinancingCeiling | Most a financier can commit in one year in one currency, in units of that currency. Can also be set by group | 500 |
| MinimumDSCR and MaximumDSCR | Lowest and highest debt service coverage ratio allowed | 1.2 and blank |
| ShortfallTolerance | Largest shortfall (positive gap) allowed in a year | 0 |
| SurplusTolerance | Largest surplus (negative gap) allowed in a year, entered as a positive number | 50 |

**Interest grace example.** A loan of 70 at 6% with InterestGrace of 2 years pays no interest for two years. The balance grows to 70 × 1.06 × 1.06, which is 78.65. Repayments are then calculated on 78.65.

**Fixed and floating example.** A loan committed in 2026 has InterestRate 0.06 in the 2026 column and 0.08 in the 2030 column. With FinMode 1 it pays 6% for its whole life. With FinMode 0 it pays 8% in 2030.

### ContractedNetRevenue

One row per contract. The contract's seller earns the revenue and its buyer pays it as a procurement cost.

| Parameter | Meaning | Example |
| --- | --- | --- |
| ContractedOutput | Output a technology sells under contract in a year | 1,000 GWh |
| ContractedOutputActivityRatio | Share of the seller's contracted output sold under this contract | 1 |
| ContractedOutputRate | Price per unit of output, the tariff | 0.08 per kWh |
| ContractedOutputRateLowerLimit and UpperLimit | Range within which MINFin may choose the tariff | 0.06 and 0.10 |
| ContractedCapacity | Capacity paid for under the contract | 100 MW |
| ContractedCapacityActivityRatio | Share of that capacity that earns the capacity charge | 1 |
| ContractedCapacityRate | Capacity charge per unit of contracted capacity | 150,000 per MW |
| ContractedCapacityRateLowerLimit and UpperLimit | Range within which MINFin may choose the capacity charge |  |
| ContractedOutputShortfall | Contracted output that was not delivered | 20 GWh |
| UnderdeliveryPenaltyRate | Penalty per unit not delivered | 0.01 per kWh |
| ContractLength | Length of the contract in years from the plant's build year. Entering it makes the contract a vintage contract, priced plant by plant | 20 |
| RateEscalationLowerLimit and UpperLimit | Smallest and largest yearly change in the rate | 0 and 0.02 |

**Escalation example.** A tariff of 0.080 with both escalation limits at 0.02 rises by exactly 2% a year. Next year it is 0.0816.

**Vintage contract example.** A plant built in 2028 has a 20-year contract and a 24-year life. Its price is chosen in 2028 and follows the escalation limits to 2047. The price is chosen again in 2048 and follows the limits until the plant retires in 2052.

### MarketRevenue

| Parameter | Meaning | Example |
| --- | --- | --- |
| MarketOutput | Output a technology sells outside contracts | 200 GWh |
| MarketOutputActivityRatio | Share of that output sold through this arrangement | 1 |
| MarketOutputRate | Price per unit of market output | 0.12 per kWh |
| MarketOutputRateLowerLimit and UpperLimit | Range within which MINFin may choose the price | 0.10 and 0.15 |

### NonOperatingRevenue

| Parameter | Meaning | Example |
| --- | --- | --- |
| Receivables | Other cash received, such as arrears settled | 5 |
| CapacitySubsidyRate | Subsidy per unit of installed capacity | 10,000 per MW |
| OutputSubsidyRate | Subsidy per unit of total output | 0.01 per kWh |
| EmissionsSavings | Emissions avoided, which earn carbon credits | 100 kt |
| CarbonPrice | Price received per unit of emissions saved | 20 per tonne |
| ForgoneOutput | Output the plant was told not to produce | 30 GWh |
| ForgoneOutputRate | Compensation per unit of forgone output | 0.05 per kWh |
| Grants | Grant received against a tranche, by financier and currency | 10 |
| GrantsLowerLimit and UpperLimit | Lowest and highest grant as a share of investment needs. With no upper limit the grant stays at its entered value | 0 and 0.2 |
| GrantsCeiling | Most grant a financier can give in one year in one currency | 100 |

**Grant example.** InvestmentNeeds for a tranche is 122.96 and GrantsUpperLimit is 0.2. The largest grant is 24.59. If MINFin draws all of it, the amount left to finance is 98.37.

### Expenses

| Parameter | Meaning | Example |
| --- | --- | --- |
| VariableCost | Fuel cost before taxes and subsidies, by fuel | 40 |
| InputUse | Quantity of fuel used | 500 |
| ExciseDutyRate and ExciseSubsidyRate | Duty and relief per unit of fuel used | 0.01 and 0 |
| FuelVATRate and FuelSubsidyRate | VAT and subsidy as a share of fuel cost | 0.16 and 0 |
| FixedCost | Fixed operating and maintenance cost | 8 |
| CapacityTaxRate | Tax per unit of installed capacity | 0 |
| Capacity | Installed capacity by year | 100 MW |
| TotalOutput | Total output, contracted plus market | 1,200 GWh |
| ContractedInputActivityRatio | Share of a seller's contracted output bought by this buyer. It matches the seller's output ratio | 1 |
| MarketInputActivityRatio | Share of a seller's market output bought by this buyer | 1 |
| OutputTaxRate | Tax as a share of operating revenue | 0.02 |
| ExcessEmissions | Emissions above the free allowance | 50 kt |
| CarbonTaxRate | Tax per unit of excess emissions | 15 per tonne |
| Liabilities | Other payments due, such as settlements | 3 |
| CorporateTaxRate | Tax rate on positive taxable profit | 0.30 |
| DepreciationMethod | 1 for straight line, 2 for sinking fund | 1 |
| OperationalLife | Economic life of the technology in years | 25 |
| OperationalStatus | 1 in years the technology operates, 0 otherwise | 1 |

**Fuel cost example.** VariableCost is 40 and FuelVATRate is 0.16, so FuelVAT is 6.4. InputUse is 500 and ExciseDutyRate is 0.01, so ExciseDuty is 5. Total variable cost is 40 + 6.4 + 5, which is 51.4.

## How the model works

MINFin builds each technology's yearly cashflow in six steps and then chooses the financing and tariffs that give the best result within the user's limits.

**The calculation chain**

1. **Investment needs.** CapitalCost plus import duty and VAT, minus subsidies, gives TotalCapitalCost. Converted to the reporting currency, this is InvestmentNeeds.
2. **Amount to finance.** InvestmentNeeds minus Grants gives CAPEX for each commitment year.
3. **New financing.** CAPEX is split between financiers as debt and equity, and each part is split by currency. Debt is repaid in equal principal instalments after the grace period, with interest on the remaining balance. Equity earns ReturnOnEquity every year of its holding period.
4. **Existing financing.** Loans and equity already in place are serviced on their contracted terms.
5. **Financing requirement.** Steps 3 and 4 added together.
6. **Funding availability.** Revenue from contracts, market sales, subsidies and carbon credits, minus fuel, fixed, procurement and tax costs.

FinancingGap is step 5 minus step 6. The debt service coverage ratio (DSCR) is FundingAvailability divided by DebtService. Equity returns are not part of DebtService.

**Worked example**

A solar plant has InvestmentNeeds of 100 in 2026 and no grant, so CAPEX is 100. One lender funds 70 as debt at 6% over 10 years with 2 years of principal grace. One sponsor funds 30 as equity at a 12% return.

| Item | 2026 | 2028 | 2029 |
| --- | --- | --- | --- |
| Debt principal (70 ÷ 8 repayment years) | 0 | 8.75 | 8.75 |
| Debt interest (6% of remaining balance) | 4.20 | 4.20 | 3.68 |
| Equity return (12% of 30) | 3.60 | 3.60 | 3.60 |
| FinancingRequirement | 7.80 | 16.55 | 16.03 |

In 2028 the plant sells 300 GWh at 0.10 per kWh, so revenue is 30. Expenses are 10, so FundingAvailability is 20. The FinancingGap is 16.55 minus 20, a surplus of 3.45. DebtService is 8.75 + 4.20, which is 12.95. The DSCR is 20 ÷ 12.95, which is 1.54.

**Repayment schedules for existing loans**

A loan of 100 at 5% over 10 years with no grace is repaid as follows.

| RepaymentSchedule | First year | Last year | Pattern |
| --- | --- | --- | --- |
| EPP | 15.00 | 10.50 | Principal of 10 every year. Interest falls as the balance falls |
| Annuity | 12.95 | 12.95 | The same total payment every year |
| LumpSum with PI 0 | 5.00 | 105.00 | Interest each year, all principal at maturity |
| LumpSum with PI 1 | 0 | 162.89 | Nothing until maturity, then principal plus rolled-up interest |

New-build debt always uses the EPP pattern.

**Corporate tax**

TaxableProfit is revenue minus operating expenses, interest and depreciation. Tax is charged only when TaxableProfit is positive. Losses give no refund and are not carried forward.

**Tax example.** Revenue is 30, operating expenses 10, interest 4.20 and straight-line depreciation 4 (a base of 100 over 25 years). TaxableProfit is 11.80. At a CorporateTaxRate of 0.30 the tax is 3.54. FundingAvailability falls from 20 to 16.46.

**What MINFin optimises**

MINFin solves three objectives in order.

| Order | Objective | What it minimises |
| --- | --- | --- |
| 1 | OBJ1 | Total discounted FinancingRequirement, the cost of finance |
| 2 | OBJ2 | Total discounted FinancingGap, without raising the result of OBJ1 |
| 3 | OBJ3 | Total discounted tariff revenue, without raising the results of OBJ1 and OBJ2 |

Finance still owed after the last model year is counted in OBJ1 as TerminalFinancingRequirement. This stops MINFin from favouring loans that push repayment beyond the horizon.

**Limits MINFin must respect**

| Limit | Set by |
| --- | --- |
| The yearly gap stays inside a band | ShortfallTolerance and SurplusTolerance |
| Projects stay bankable | MinimumDSCR and MaximumDSCR, in years with debt service |
| A financier cannot lend more than it has | FinancingCeiling and GrantsCeiling |
| Each financier's share of a project | Debt and equity financier share limits, FinancierContributionUpperLimit |
| Debt against equity | GearingLowerLimit and GearingUpperLimit |
| Currency mix | Debt and equity currency share limits |
| Tariffs | Rate lower and upper limits, RateEscalation limits |
| Grants | GrantsLowerLimit and GrantsUpperLimit |

If the limits cannot all be met, the model reports that no solution exists. The user must then loosen a limit.

## Scenario recipes

A scenario is a copy of the base input file with a small number of inputs changed. The recipes below name the inputs to change for the most common scenarios.

**Steps for any scenario**

1. Copy the base input file and give the copy a descriptive name, such as "Base" and "More concessional finance".
2. Change only the inputs listed in the recipe.
3. Save and close the workbook.
4. Run the model on the new file.
5. Compare FinancingRequirement, FinancingGap and the financing shares with the base run.

**The key idea.** A lower limit equal to the upper limit fixes a value. A wide range between them lets MINFin choose. Most scenarios either fix something that was free or free something that was fixed.

### Financing scenarios

| Scenario | Inputs to change | Sheet | Example |
| --- | --- | --- | --- |
| Business as usual. Today's financing mix continues | Set each financier's debt and equity share lower limit equal to its upper limit, at the historic share | NewFinancing | Concessional lender debt 0.4 and 0.4. Commercial lender debt 0.3 and 0.3. Sponsor equity 0.3 and 0.3 |
| Optimised financing. MINFin picks the cheapest mix | Widen the share limits | NewFinancing | Lower limit 0 and upper limit 1 for each financier |
| More concessional finance available | Raise the concessional financier's FinancingCeiling | NewFinancing | 400 a year becomes 500, a 25% increase |
| Cap one financier's exposure to a project | Lower FinancierContributionUpperLimit | NewFinancing | 0.35 means at most 35% of a project's cost |
| Change the debt to equity mix | Change GearingLowerLimit and GearingUpperLimit | NewFinancing | 0.6 and 0.8 means debt funds 60% to 80% |
| More grant funding | Raise GrantsUpperLimit and GrantsCeiling | NonOperatingRevenue | Upper limit 0 becomes 0.2 |
| Higher interest rates | Raise InterestRate | NewFinancing | 0.06 becomes 0.08 |
| Longer loans | Raise LoanTenor | NewFinancing | 10 years becomes 15 |
| Require bankable projects | Enter MinimumDSCR | NewFinancing | 1.2 |

**Longer loan example.** A debt of 70 with 2 years of principal grace is repaid at 70 ÷ 8, which is 8.75 a year, over a 10-year tenor. Over a 15-year tenor it is 70 ÷ 13, which is 5.38 a year. Yearly debt service falls, and total interest paid rises.

### Currency scenarios

| Scenario | Inputs to change | Sheet | Example |
| --- | --- | --- | --- |
| Local currency weakens faster | Lower the ExchangeRate path for the local currency | Other | 0.00769 this year, 0.00747 next year, a 3% yearly fall |
| More local currency lending | Raise the local currency's DebtCurrencyShareUpperLimit, or lower the hard currency's | NewFinancing | USD upper limit 1 becomes 0.5 |
| Force hard currency lending | Set the hard currency share lower and upper limits to 1 | NewFinancing | USD 1 and 1 |

**Devaluation example.** A plant earns 1,300 million KES a year and owes 8 million USD. At 0.00769 its revenue is worth 10.0 million USD. At 0.00747 it is worth 9.7 million USD. The dollar debt is unchanged, so the gap grows by 0.3 million.

### Revenue scenarios

| Scenario | Inputs to change | Sheet | Example |
| --- | --- | --- | --- |
| Tariffs fixed at today's level | Set the rate lower limit equal to the upper limit | ContractedNetRevenue or MarketRevenue | 0.08 and 0.08 |
| Let MINFin find the tariff needed | Widen the rate limits | ContractedNetRevenue or MarketRevenue | 0.06 and 0.12 |
| Limit yearly tariff increases | Set RateEscalationUpperLimit | ContractedNetRevenue or MarketRevenue | 0.05 allows at most 5% a year |
| No shortfalls allowed | Set ShortfallTolerance to 0 | NewFinancing | 0 |
| Limit over-collection | Lower SurplusTolerance | NewFinancing | 50 |
| Carbon revenue | Enter EmissionsSavings and CarbonPrice | NonOperatingRevenue | 100,000 tonnes at 20 a tonne gives 2 million |
| Output subsidy | Enter OutputSubsidyRate | NonOperatingRevenue | 0.01 per kWh on 300 GWh gives 3 million |

### Tax and subsidy scenarios

| Scenario | Inputs to change | Sheet | Example |
| --- | --- | --- | --- |
| Remove import duty on equipment | Set ImportDutyRate to 0, or ImportSubsidyRate equal to ImportDutyRate | InvestmentNeed | 0.10 becomes 0 |
| VAT exemption on capital goods | Set CapitalVATRate to 0 | InvestmentNeed | 0.16 becomes 0 |
| Capital subsidy | Enter CapitalSubsidyRate | InvestmentNeed | 0.10 |
| Change corporate tax | Change CorporateTaxRate | Expenses | 0.30 becomes 0.25 |
| Carbon tax | Enter ExcessEmissions and CarbonTaxRate | Expenses | 50,000 tonnes at 15 a tonne costs 0.75 million |

**Import duty example.** With a 10% duty, the capital cost example earlier gives TotalCapitalCost of 122.96. With the duty at 0, VAT is 0.16 × 100, which is 16, and TotalCapitalCost is 116. The amount to finance falls by 6.96.

## Reading the results

Results use the same variable names as this file, by year and technology, and by group where a group total exists.

**Main results**

| Result | Meaning | How to read it |
| --- | --- | --- |
| InvestmentNeeds | Capital cost including taxes, net of subsidies | The size of the plan to be financed |
| FinancingRequirement | Payments due to financiers each year | Split into existing and new infrastructure |
| FundingAvailability | Revenue minus expenses | The cash available to pay financiers |
| FinancingGap | FinancingRequirement minus FundingAvailability | Positive is a shortfall. Negative is a surplus |
| DebtServiceCoverageRatio | FundingAvailability divided by DebtService | Below 1 means cash does not cover debt payments |
| DebtFinancierShare, EquityFinancierShare | Share of each tranche funded by each financier | Shows which financiers MINFin chose |
| DebtCurrencyShare, EquityCurrencyShare | Currency split of each financier's contribution | Shows the currency mix MINFin chose |
| Grants | Grant drawn against each tranche | Compare with the grant limits |
| ContractedOutputRate, MarketOutputRate | Tariffs, where MINFin was allowed to choose them | Compare with the rate limits |
| CorporateTax | Tax paid each year | Zero in loss-making years |

Results with "Discounted" in the name are the same quantity expressed in BaseYear values.

**How to interpret a gap**

A shortfall means the technology's own cash does not cover what it owes that year. Someone else must cover it, for example the government budget, or an input must change, for example a higher tariff or cheaper finance.

**Example.** A transmission company has a FinancingRequirement of 50 and FundingAvailability of 35 in 2030. Its FinancingGap is 15. Raising its tariff revenue by 15, or cutting its debt service by 15 through a longer loan, would close the gap.

**Signs that a limit is binding**

| What the results show | What it means |
| --- | --- |
| A financier's share equals its upper limit in most tranches | MINFin wants more of this financier than the limit allows |
| A financier's yearly commitments equal its FinancingCeiling | That financier's money has run out in that year |
| A tariff sits at its lower limit | Revenue is more than enough. The tariff could fall further if the limit were lower |
| A tariff sits at its upper limit while a shortfall remains | The tariff cap is causing the shortfall |
| DSCR equals MinimumDSCR | The bankability rule is shaping the financing or the tariff |

**Points to watch**

- Compare scenarios on the same basis. Use discounted totals for a whole-period comparison and yearly values to see when problems occur.
- A surplus in one technology does not offset a shortfall in another unless they are reported as one group.
- Where a technology has several small plants on vintage contracts, individual plant prices can look odd. Use the average price weighted by output.
- Read any warnings the model prints before trusting the results.

## Common questions and troubleshooting

### Concepts

**What is the difference between InvestmentNeeds and FinancingRequirement?** InvestmentNeeds is the cost of building, counted once in the year of spending. FinancingRequirement is what is paid to financiers each year afterwards. A plant costing 100 in 2026 has InvestmentNeeds of 100 in 2026 and a FinancingRequirement of about 16 a year while its loan is repaid.

**What is the difference between a technology and an asset?** A technology is something being planned or operated, such as solar or transmission. An asset is an existing plant or loan tranche that is already financed. Each asset belongs to one technology. A hydropower technology might hold three assets, one for each existing dam loan.

**What is a group?** A group is a set of technologies reported together, such as all state-owned companies. Gaps are totalled by group, and a FinancingCeiling can be set for a group.

**What is a financier?** A financier is a source of debt, equity or grants. Typical financiers are a concessional international lender, a domestic public lender, an international commercial bank and a domestic commercial bank. A financier is not split into separate debt and equity entries.

**What is a commitment year?** It is a year in which a technology has capital spending. Each commitment year creates its own tranche of financing with its own terms. CapitalCost of 100 in 2026 and 50 in 2028 creates two tranches.

**Why is equity never repaid?** ReturnOnEquity covers both the profit on the equity and the return of the capital. Equity of 30 at 0.12 pays 3.6 every year of the EquityHoldingPeriod and nothing after it.

**What is the difference between contracted and market revenue?** Contracted revenue comes from an agreement with a named buyer at an agreed rate, such as a power purchase agreement. Market revenue comes from sales without such a contract, such as retail sales to consumers.

**Does MINFin need an energy model?** MINFin needs capital cost, capacity, output and fuel use by technology and year. These usually come from an energy system model. They can also be taken from a national plan.

**Does MINFin only work for the power sector?** It was built for power. The structure of technologies, contracts and financiers can describe other infrastructure sectors.

**Should inputs be in real or nominal prices?** Either can be used, but every input must be on the same basis. Interest rates published by lenders are nominal, so costs and tariffs should then be nominal too.

### Filling in the input file

**What happens if I leave a cell blank?** It depends on the parameter.

| Blank cell | Effect |
| --- | --- |
| A share lower limit | Treated as 0 |
| A share upper limit | Treated as 1 |
| A rate lower and upper limit | The rate is not chosen by MINFin. It stays at the entered value |
| GrantsUpperLimit | The grant stays at the entered Grants value |
| FinancingCeiling | No ceiling for that financier, currency and year |
| MinimumDSCR or MaximumDSCR | No DSCR limit on that side |
| A year column for a NewFinancing term | The Time independent value is used |
| RateEscalation limits on a vintage contract | Treated as 0, so the price is held flat until the contract resets |

**Which way round is the exchange rate?** Reporting currency per unit of the other currency. If one dollar buys 130 shillings and results are in dollars, enter 0.00769 for KES and 1 for USD.

**Do I enter the outstanding balance of an existing loan?** No. Enter the full amount originally committed as Volume, with the original commitment year as cy. MINFin works out what is still to be paid.

**How do I give different loan terms to plants built in different years?** Enter the usual value in the Time independent column and the exception in the year column of the build year. A LoanTenor of 10 in Time independent and 15 in the 2030 column gives every tranche 10 years except the one committed in 2030.

### When something goes wrong

| Problem | Likely cause | What to check |
| --- | --- | --- |
| The model reports no solution | The limits cannot all be met together | See the list below |
| A technology shows no investment or financing | CapitalCost was entered in the Time independent column | Move it to the year columns |
| Results are thousands of times too large or small | ExchangeRate entered the wrong way round | KES should be about 0.0077, not 130, when reporting in USD |
| A currency is missing from the results | It has no ExchangeRate | Enter a rate for every year |
| Nothing is discounted for one technology | Its DiscountRate is blank | Enter a DiscountRate for every technology |
| A loan is skipped with a warning | PrincipalGrace is as long as LoanTenor, or longer | Shorten the grace period |
| Tax looks too high in early years | Depreciation inputs are missing | Enter OperationalLife, DepreciationMethod and OperationalStatus |

**Common reasons for no solution**

1. Financier share upper limits add up to less than 1. Limits of 0.3, 0.3 and 0.2 allow only 80% of a project to be funded.
2. FinancingCeilings are too small for the investment in a year. Ceilings totalling 400 cannot fund CAPEX of 500.
3. ShortfallTolerance is 0 while tariffs are capped below what the technology needs.
4. MinimumDSCR cannot be reached in a year with low revenue, such as the first operating year.
5. An escalation limit forces a tariff outside its rate limits. A tariff of 0.10 with a required 5% yearly rise breaches an upper limit of 0.12 in the fourth year.
6. GearingLowerLimit is higher than the total debt the financiers' share limits allow.

To find the cause, loosen one limit at a time and rerun.
