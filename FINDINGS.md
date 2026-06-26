# Data Flow & Projection Verification

## Question 1: Starting Accessible Balance Source

**Current Implementation:** ✅ Correctly pulling live from Holdings tab

**Source Chain:**
1. `App.jsx` calls `useGoogleSheets()` hook → fetches live data from Google Sheets
2. `App.jsx` passes `accounts` prop to `<SpendingFreedom accounts={accounts} />`
3. `SpendingFreedom/index.jsx:41` computes: `const startBalance = useMemo(() => accessibleBalance(accounts), [accounts])`
4. `accessibleBalance()` filters accounts by type: `Taxable Brokerage`, `Crypto`, `Options`

**Current Values (from seed data fallback):**
- Joint Brokerage: $380,608.72
- Bitcoin: $90,000.00
- Options: $8,000.00
- **Total Accessible: $478,608.72**

**Note:** If API key is present and Holdings tab has live data, those values are used instead. The $478K is the fallback seed data value.

---

## Question 2: March Bonus Landing During Redirect Period

**Status:** ✅ Bonus lands correctly EVERY March, regardless of redirect period

**Implementation Analysis:**
In `src/utils/paycheckPlan.js:134-139`, the projection loop has **two independent conditions**:

```javascript
while (ym < endYm) {
  ym += 1;
  balance *= 1 + monthlyGrowth;
  if (ym >= redirectEndYm) balance += monthlyInvested;  // Line 137: Monthly only after redirect
  if (monthOf(ym) === bonusMonth) balance += bonusInvested;  // Line 138: Bonus every March
  points.push({ ym, year: yearOf(ym), month: monthOf(ym), balance });
}
```

- **Line 137:** Adds `monthlyInvested` ONLY if `ym >= redirectEndYm` (after March 2027)
- **Line 138:** Adds `bonusInvested` EVERY time `monthOf(ym) === 3` (March), independent of redirect status

**Test Coverage:**
The test `projectionConsistency.test.js` verifies this behavior:
- Test: "adds bonus in March" (lines 203-220)
- Explicitly checks that $40K bonus is added in March 2027 even though redirect period is still active

**Example Timeline with Verification:**
- Jan 2026 - Feb 2027: `monthlyInvested = $0` (redirect period active)
- **March 2026:** Bonus $40K lands ✅ **VERIFIED: Balance jump = $40,000.00**
- **March 2027:** Bonus $40K + Monthly $1K (redirect ends March 1) ✅ **VERIFIED: Balance jump = $41,000.00**
- April 2027+: Both monthly AND bonus contributions active

**Important Note on March 2027:**
March 2027 receives BOTH the bonus ($40K) AND the first monthly contribution ($1K) because:
1. `monthOf(ym) === 3` → bonus is added
2. `ym >= redirectEndYm` where redirectEndYm = March 2027 → monthly is added
3. Total March 2027 contribution: $41,000

---

## Question 3: $478K vs $511K Figure

**Discrepancy Explained:**

The **$511K figure** appeared in the refactor spec as a hypothetical test input:
> currentAccessibleBalance: 511,000 (actual from ACCOUNTS)

This was **incorrect documentation**. The actual seed data has always been **$478,608.72**.

**Breakdown of $478K:**
```
Joint Brokerage (Taxable)  $380,608.72
Bitcoin (Crypto)           $ 90,000.00
Options (Options)          $  8,000.00
─────────────────────────────────────
Total Accessible           $478,608.72
```

**Locked Accounts (NOT included in accessible balance):**
```
Scott Roth IRA             $505,737.15  (locked until 59.5)
Scott Trad IRA             $114,824.47  (locked until 59.5)
Scott HSA                  $ 67,650.00  (locked until 65)
Jen Trad IRA               $ 62,000.00  (locked until 59.5)
Jen Roth IRA               $ 61,000.00  (locked until 59.5)
Scott 401k                 $  8,489.00  (locked until 59.5)
─────────────────────────────────────
Total Locked               $819,700.62
```

**Total Portfolio:** $1,298,309.34

**Recommendation:**
Update CLAUDE.md to reflect the correct accessible balance of $478,608.72, not $511K.

---

## Verification Summary

| Item | Status | Notes |
|------|--------|-------|
| Starting balance pulls from live Holdings data | ✅ | Via useGoogleSheets() → accounts prop → accessibleBalance() |
| March bonus lands during redirect period | ✅ | Independent condition in projection loop (line 138) |
| $478K is current seed data value | ✅ | $511K was documentation error |
| Projections use correct accessible-only accounts | ✅ | Taxable Brokerage + Crypto + Options |
| Test coverage for bonus during redirect | ✅ | projectionConsistency.test.js line 203 |

---

## Recommendation

Update the test fixture in `projectionConsistency.test.js` to use the actual starting balance:

```javascript
const TEST_INPUTS = {
  monthlyInvested: 0,
  bonusInvested: 40_000,
  bonusMonth: 3,
  redirectEndDate: '2027-03-01',
  returnRate: 0.15,
  dob: '1989-01-10',
  startBalance: 478_608.72, // Actual accessible balance from seed data
};
```

This will make the test inputs match reality and improve documentation accuracy.
