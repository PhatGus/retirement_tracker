# Retirement Tracker — Project Context

> Drop this file in the root of the `retirement-tracker/` project folder.
> Claude Code reads it at the start of every session.

---

## What this is

A personal retirement and financial dashboard for Scott MacIntyre.
Pulls live data from a Google Sheet and visualizes progress toward
retirement at age 50 (2039). Built with React + Vite.

---

## Owner context

| Field | Value |
|---|---|
| Owner | Scott MacIntyre |
| Date of birth | **January 10, 1989** |
| Current age | 37 |
| Target retirement age | 50 (year 2039) |
| Years to retirement | ~13 |
| Spouse | Jen MacIntyre (DOB **May 27, 1989**) |
| Children | Vivian (b. Sep 27, 2020), Isla (b. May 30, 2023) |

---

## Retirement targets

| Metric | Value |
|---|---|
| Retirement minimum | $3,023,169 (25x annual spend) |
| Safe withdrawal rate | **4%** (Trinity Study / Bengen standard) |
| Current annual spend | $120,926.76 |
| 4% withdrawal @ 50 | ~$186,040/yr (based on $4.65M projected) |
| Retirement spending yr 1 | $212,280.76 (age 50, 2039) |

> **Note on SWR horizon:** The 4% rule was calibrated for a 30-year retirement.
> Scott's retirement at 50 implies a ~45-year horizon. Historical data still
> supports 4% survivability but with greater sequence-of-returns risk. Flag
> this caveat prominently in the UI and consider offering a 3.5% scenario toggle.

---

## Investment accounts (as of Apr 2026)

| Account | Owner | Type | Brokerage | Current Value | Return Rate | Access Rule |
|---|---|---|---|---|---|---|
| Scott Roth IRA | Scott | Roth IRA | Vanguard | $505,737.15 | 15.50% | Contributions anytime; earnings at 59.5 |
| Joint Brokerage | Joint | Taxable Brokerage | Vanguard | $380,608.72 | 17.10% | ✅ Anytime |
| Scott Trad IRA | Scott | Traditional IRA | Vanguard | $114,824.47 | 11.40% | 59.5 (or 72(t) SEPP) |
| Bitcoin | Joint | Crypto | River | $90,000.00 | 20.00% | ✅ Anytime |
| Scott HSA | Scott | HSA | My Health Equity | $67,650.00 | 10.00% | Medical anytime; general at 65 |
| Jen Trad IRA | Jen | Traditional IRA | Vanguard | $62,000.00 | 10.00% | 59.5 (or 72(t) SEPP) |
| Jen Roth IRA | Jen | Roth IRA | Vanguard | $61,000.00 | 10.00% | Contributions anytime; earnings at 59.5 |
| Scott 401k | Scott | 401k | **Empower** | $8,489.00 | 10.00% | 59.5 (Rule of 55 may apply — see below) |
| Options | Scott | Options | Charles Schwab | $8,000.00 | N/A | ✅ Anytime |
| **TOTAL** | | | | **$1,298,309.34** | | |

**Monthly brokerage contribution:** $4,161.60/mo average ($49,939.20/yr)
- Sep '23–Aug '24 avg: $3,461.54/mo
- Sep '24–Aug '25 avg: $2,704.17/mo
- Sep '25–Aug '26 avg: $6,656.00/mo (includes $39k in Mar '26)

---

## Retirement milestones (spreadsheet projections)

| Age | Year | Projected Value | 4% Withdrawal | Notes |
|---|---|---|---|---|
| 45 | 2034 | $2,395,357.87 | $95,814/yr | Interim checkpoint |
| **50** | **2039** | **$4,651,012.93** | **$186,040/yr** | **🎯 Target retirement** |
| 60 | 2049 | $33,519,844.44 | $1,340,794/yr | Full account access unlocked 59.5 |

---

## Retirement spending plan

| Age | Year | Annual Spend | Notes |
|---|---|---|---|
| 50 | 2039 | $212,280.76 | Vivian college begins |
| 51 | 2040 | $212,280.76 | Vivian college |
| 52 | 2041 | $256,030.76 | Vivian + Isla college |
| 53 | 2042 | $256,030.76 | Vivian + Isla college |
| 54 | 2043 | $212,280.76 | Isla college |
| 55 | 2044 | $212,280.76 | Isla college |
| 56 | 2045 | $168,530.76 | Post-college, excess begins |
| 60 | 2049 | $168,530.76 | Full account access, large excess |

College cost per child: $43,750 (4-year total). Already embedded in spending plan.

> **4% gap in early years:** At $4.65M projected and 4% SWR = ~$186k/yr withdrawal
> capacity vs. $212k needed in year 1. Gap is ~$26k/yr, covered by brokerage
> principal drawdown or Roth contribution basis. Model this explicitly in the app.

---

## Planned retirement expenses

| Category | Frequency | Amount |
|---|---|---|
| Credit cards (lifestyle) | Annual | $82,226.76 |
| Mortgage | Annual | $33,000.00 |
| Family health insurance | Annual | $25,000.00 |
| Vacation | Annual | $40,000.00 |
| Home insurance | Annual | $5,000.00 |
| Car insurance | Annual | $1,304.00 |
| New car | Every 5 years | $15,000.00 |

---

## Financial & tax rules the app must encode

### Retirement account access — penalties & rules

**Traditional IRA (Vanguard — Scott & Jen):**
- Withdrawals before 59.5: **10% early withdrawal penalty + ordinary income tax**
- Exception: 72(t) SEPP (see below)
- RMDs begin at **age 73** (SECURE Act 2.0, effective 2033)
- Contributions were pre-tax; all withdrawals taxed as ordinary income

**401k — Scott (Empower):**
- Same 10% penalty + income tax before 59.5
- **Rule of 55:** If Scott separates from his employer in or after the calendar year
  he turns 55 (i.e., 2044), he can withdraw from *that employer's* 401k penalty-free.
  Does NOT apply to rolled-over balances from prior employers.
- RMDs begin at age 73
- Consider rolling to IRA upon leaving employer for more flexibility

**Roth IRA (Vanguard — Scott & Jen):**
- **Contributions** (basis) can be withdrawn at any age, tax-free, penalty-free.
  The app must track contribution basis separately from earnings.
- **Earnings** are accessible penalty-free at 59.5, provided the account is at
  least 5 years old (5-year rule runs from Jan 1 of the year the first Roth
  contribution or conversion was made).
- **No RMDs** during the owner's lifetime.
- **Roth Conversion Ladder:** Each Roth conversion has its own 5-year seasoning
  clock before the converted amount can be withdrawn penalty-free. Start ladder
  by age 45 at the latest to have funds accessible by 50.

**72(t) SEPP — Substantially Equal Periodic Payments:**
- Allows penalty-free withdrawals from IRAs *before* 59.5 if taken as equal
  periodic payments for the **longer of 5 years or until age 59.5**.
- Three IRS-approved calculation methods: RMD, Fixed Amortization, Fixed Annuitization.
- Once started, the payment schedule cannot be modified without triggering retroactive
  penalties on all prior distributions.
- A valid bridge strategy for accessing Traditional IRA funds from age 50–59.5.

**HSA (My Health Equity — Scott):**
- Before age 65: Withdrawals for **qualified medical expenses** are tax-free, no penalty.
  Non-medical withdrawals: **20% penalty + ordinary income tax**.
- After age 65: Withdrawals for any purpose — income tax applies (like Traditional IRA),
  but **no penalty**. Medical withdrawals remain tax-free.
- **Stealth retirement strategy:** Pay current medical expenses out-of-pocket,
  save all receipts indefinitely, and reimburse from HSA in retirement tax-free.
  There is no time limit on reimbursement.
- Show HSA as a triple-tax-advantaged account: contributions pre-tax, growth tax-free,
  qualified withdrawals tax-free.

**Taxable Brokerage (Joint Vanguard):**
- No access restrictions — primary income source from **age 50 to 59.5**.
- Gains held **> 1 year**: Long-term capital gains (LTCG) rates:
  - 0% for MFJ income up to ~$94,050 (2024; indexed annually)
  - 15% for MFJ income $94,051–$583,750
  - 20% above $583,750
- **Tax-gain harvesting opportunity:** In low-income early retirement years, sell
  appreciated positions at 0% LTCG and repurchase to step up cost basis.
- Dividends: Qualified dividends taxed at LTCG rates; ordinary dividends at income tax rates.
- Net Investment Income Tax (NIIT): 3.8% surtax on investment income above $250k MFJ.

**Bitcoin (River):**
- Taxed as **property** (IRS Notice 2014-21).
- Held > 1 year: LTCG rates (same as brokerage above).
- Held ≤ 1 year: Ordinary income tax rates.
- Each sale/exchange is a taxable event. Track cost basis per lot.
- No access restrictions.

**Options (Charles Schwab):**
- Complex tax treatment — short-term or long-term depending on holding period and type.
- Section 1256 contracts (index options): 60% LTCG / 40% short-term regardless of holding period.
- Mark-to-market at year-end for Section 1256.
- Treat as liquid/accessible for planning purposes.

---

### Contribution limits (2025 — update annually in `utils/tax.js`)

| Account Type | Annual Limit | Catch-Up |
|---|---|---|
| 401k (employee elective deferral) | $23,500 | +$7,500 at age 50; +$11,250 at ages 60–63 (SECURE 2.0) |
| Traditional / Roth IRA (per person) | $7,000 | +$1,000 at age 50 |
| HSA (family coverage) | $8,550 | +$1,000 at age 55 |

**Roth IRA phase-out (2025, MFJ):** $236,000–$246,000 MAGI.
Above limit: use **Backdoor Roth** (non-deductible Traditional IRA contribution → convert to Roth).
Watch for pro-rata rule if there are pre-tax IRA balances.

---

### Social Security

- **Full Retirement Age (FRA):** 67 for both Scott and Jen (born 1989).
- **Early claiming:** As early as 62, with ~30% permanent benefit reduction.
- **Delayed claiming:** Up to age 70; earns **8% per year** in delayed credits above FRA
  (total 24% increase over FRA benefit if claimed at 70).
- **Strategy encoded in app:** Claim at 70 to maximize lifetime income and longevity hedge.
  Scott retires at 50 → 20 years of portfolio-only income before SS begins.
- **Break-even:** Delayed claiming (70 vs 62) typically breaks even around age 80–82.
  With family longevity, claiming at 70 is almost always optimal.
- **Spousal benefit:** Jen eligible for up to 50% of Scott's PIA if her own benefit
  is lower. Coordinate claiming strategies.

---

### Medicare

- Eligible at **65**, not at retirement. Scott must bridge private insurance from
  age 50 to 65 (15 years).
- Budget: $25,000/yr already in spending plan (flag that this may increase significantly).
- **IRMAA surcharges:** High-income Medicare beneficiaries pay more for Part B/D.
  Triggered at $206k+ MAGI for MFJ (2024). Roth conversions increase MAGI; model this.
- **ACA marketplace:** Before 65, ACA subsidies are income-based. MAGI below 400% FPL
  (~$120k for family of 4) qualifies for subsidies. Managing Roth conversions to
  stay under this threshold is a key planning lever.

---

### Early retirement bridge strategy (ages 50–59.5)

The app must model this clearly as a dedicated view or callout:

**Priority order for withdrawals:**
1. **Joint Brokerage (taxable)** — primary source, no restrictions, manage LTCG rate
2. **Roth IRA contribution basis** — tax-free, penalty-free at any age
3. **72(t) SEPP from Traditional IRA** — if above sources insufficient; locks in payment schedule
4. **HSA** — for qualified medical expenses only (significant in this period)
5. **Avoid:** 401k or IRA non-SEPP withdrawals before 59.5 (10% penalty + taxes)

**At 59.5 (2048 for Scott):** Full access to all accounts. Shift to tax-optimized
withdrawal order:
1. Satisfy any RMDs (not required until 73, but plan ahead)
2. Taxable brokerage (harvest gains/losses, manage LTCG bracket)
3. Traditional IRA / 401k (fill lower income tax brackets)
4. Roth IRA last (let it compound tax-free indefinitely)

---

## Data source

**Google Sheet ID:** `1Vm7K-fPOeUW1ueEEoKdAj1fB7fcV4-3w2s7stZJ64Nc`

**Tabs:**
- First tab — account balances, projections, contribution history, spending plan
- `Holdings` — individual stock/ETF positions (Phase 2 integration)

**Google Sheets API v4** for live data sync.
Use `VITE_GOOGLE_API_KEY` in `.env.local`. Never commit.
Graceful fallback to seed data in `/src/data/accounts.js` if API unreachable.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | React + Vite |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Data | Google Sheets API v4 |
| AI runtime | Claude Haiku (Anthropic API) |
| Testing | Vitest + React Testing Library |
| Linting | ESLint + Prettier |
| CI | GitHub Actions (lint + test on push) |

---

## Architecture (as of refactor pass, May 2026)

### Single Source of Truth
All contribution and assumption inputs live in **GlobalPlanContext**
(src/store/GlobalPlanContext.jsx), persisted via
`retirement-tracker:global-plan:v1` in localStorage.

Components READ from `useGlobalPlan()`.
Only **SpendingFreedom** WRITES to `useGlobalPlan()`.
No other component maintains shadow contribution state.

### Accessible vs Locked
- **Accessible accounts:** Joint Brokerage + Bitcoin + Options
- **Locked accounts:** All IRAs + 401k + HSA (penalty-free at 59.5)

All age-50 projections and targets use **accessible balance only**.
Locked accounts shown for informational context only.

### Retirement Target
**$4.5M accessible by age 50** (Scott's age 37 today, DOB 1989-01-10)
Target is dynamic: 25 × annual expenses from Cash Flow tab.

### Projection Assumptions
- **Return rate:** 15% (actual trailing avg since 10/2023)
- **Conservative toggle:** 12%
- **Bonus:** $40K/year invested, hits March annually
- **Monthly:** $0 during redirect period (through March 2027)
- **Redirect logic:** `monthlyInvested = 0` before `redirectEndDate` in all projections

### Type Safety
All user input, form values, and localStorage reads must pass through `safeNum()`
(src/utils/formatters.js) before any arithmetic. This defensive parsing prevents
NaN errors from string-to-number coercion failures.

### localStorage Keys
- `retirement-tracker:global-plan:v1` — canonical plan inputs
- `retirement-tracker:paycheck-plan:v2` — deprecated, migrated on first load

### Exception to no-localStorage rule
- `src/utils/globalPlanStorage.js` — global plan persistence
- `src/utils/paycheckStorage.js` — legacy migration (deprecated)
All other files prohibited from direct localStorage access.

---

## Project structure

```
retirement-tracker/
├── CLAUDE.md
├── .env.local                          ← VITE_GOOGLE_API_KEY (never commit)
├── .gitignore
├── package.json
├── vite.config.js
├── vitest.config.js
├── index.html
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── data/
    │   └── accounts.js                 ← seed data, mirrors sheet values exactly
    ├── hooks/
    │   ├── useGoogleSheets.js          ← live data fetching + error handling
    │   └── useRetirementProjections.js ← derived projection state
    ├── components/
    │   ├── Overview.jsx                ← net worth, progress bar, key stats
    │   ├── AccountsTable.jsx           ← all accounts with access rules
    │   ├── Milestones.jsx              ← age 45/50/60 projections + timeline
    │   ├── SpendingPlan.jsx            ← retirement spending vs. 4% withdrawal
    │   └── BridgeStrategy.jsx          ← ages 50–59.5 access plan
    ├── utils/
    │   ├── finance.js                  ← FV calculations, projection math
    │   ├── tax.js                      ← brackets, LTCG rates, penalties, limits
    │   └── formatters.js               ← Intl.NumberFormat wrappers
    └── __tests__/
        ├── finance.test.js
        ├── tax.test.js
        └── components/
            ├── AccountsTable.test.jsx
            └── SpendingPlan.test.jsx
```

---

## Coding conventions & best practices

- **Component size:** Hard limit of 150 lines — extract if larger
- **Pure functions:** All financial and tax math lives in `utils/` — zero business logic in components
- **Testing:** All `utils/` functions must have unit tests. 80%+ coverage required.
- **JSDoc:** All exported functions in `utils/` must have JSDoc type annotations
- **Error boundaries:** Wrap all data-fetching components. Show fallback UI if Google Sheets API fails.
- **Constants:** Contribution limits, tax brackets, penalty rates → `utils/tax.js` only.
  Update this file annually. Never hardcode financial figures inline.
- **Return rates:** Stored as decimals (0.164, not 16.4 or 16.4%)
- **Currency:** Never round before display. Use `formatCurrency()` from `utils/formatters.js`
- **Exports:** Named exports everywhere. Default exports only for top-level page components.
- **Async:** `async/await` exclusively. No `.then()` chains.
- **Environment variables:** `.env.local` only. `VITE_` prefix for client-side vars.
- **No magic numbers:** Every financial constant must be named and documented.

---

## QA & testing requirements

Run before every commit. All must pass clean:

```bash
npm run test          # Vitest — unit + component tests
npm run test:coverage # Coverage report — must be 80%+
npm run lint          # ESLint + Prettier check
npm run build         # Ensure production build succeeds
```

**Required unit tests (`utils/finance.js`):**
- `projectValue()` — correct FV with monthly contributions
- `projectValue()` — handles zero return rate (no division error)
- `projectValue()` — handles zero years remaining
- `calculateWithdrawal(portfolio, rate)` — 4% of $4.65M = $186,040.52
- Projection matches spreadsheet values at ages 45, 50, 60 (within rounding)

**Required unit tests (`utils/tax.js`):**
- LTCG rate lookup: 0% for income under threshold, 15% mid-range, 20% high
- Early withdrawal penalty: 10% applied correctly
- HSA penalty: 20% for non-medical before 65, 0% after 65
- Roth earnings access: blocked before 59.5 in output
- Contribution limit lookup by account type and age

**Required component tests:**
- `AccountsTable` — renders all 9 accounts, correct total, access restrictions visible
- `AccountsTable` — gracefully handles empty/undefined accounts array
- `SpendingPlan` — correctly flags deficit years (ages 50–54 at 4% SWR)
- `SpendingPlan` — correctly shows surplus in post-college years
- `Overview` — progress bar reflects correct % of retirement minimum

---

## DO NOT

- Use `localStorage` or `sessionStorage` — **exceptions: `src/utils/globalPlanStorage.js`** for global plan persistence (contribution assumptions and return rate shared across all tabs). Versioned key (`retirement-tracker:global-plan:v1`) so the shape can evolve cleanly. Legacy `src/utils/paycheckStorage.js` handles v2→v1 migration.
- Hardcode dollar amounts that exist in the sheet (pull from seed data or API)
- Put projection or tax math inside React components
- Commit `.env.local` or any API key to version control
- Round currency values before the display layer
- Use a 5% withdrawal rate — the correct rate is **4%**
- Display retirement accounts as freely accessible before age 59.5
  without flagging the 10% penalty and available exceptions
- Assume the 401k (Empower) is accessible before 59.5 without noting
  the Rule of 55 (only applies if Scott leaves that employer at 55+)
- Omit the bridge strategy context for the 50–59.5 gap years
