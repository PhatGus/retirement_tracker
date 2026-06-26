/**
 * Pure math for the Spending Freedom feature.
 * Projects the "accessible" balance (Taxable Brokerage + Crypto + Options)
 * forward month-by-month given user-controlled levers, and classifies the
 * trajectory against age-based checkpoints.
 *
 * Convention: each iteration represents end-of-month. Growth is applied first,
 * then salary contribution (zero before redirectEndDate), then March bonus.
 */

import {
  ACCESSIBLE_ACCOUNT_TYPES,
  CHECKPOINT_AGES,
  STATUS_THRESHOLDS,
  BONUS_MONTH,
} from '../data/spendingFreedomConfig.js';

// Parse YYYY-MM-DD as a local-time date to avoid UTC-offset bugs where a date
// like '2026-05-01' might shift to the previous day in some timezones.
function parseDate(input) {
  if (input instanceof Date) return input;
  if (typeof input !== 'string') return new Date(input);
  const parts = input.split('-').map(Number);
  const [year, month, day] = parts;
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

// Encode (year, month) as a single integer for ordering and arithmetic.
function ymCode(year, month) {
  return year * 12 + (month - 1);
}

function dateToYm(input) {
  const d = parseDate(input);
  return ymCode(d.getFullYear(), d.getMonth() + 1);
}

function ymToDate(ym) {
  const year = Math.floor(ym / 12);
  const month = ym % 12;
  return new Date(year, month, 1);
}

function monthOf(ym) {
  return (ym % 12) + 1;
}

function yearOf(ym) {
  return Math.floor(ym / 12);
}

function ageDateYm(dob, age) {
  const d = parseDate(dob);
  return ymCode(d.getFullYear() + age, d.getMonth() + 1);
}

/**
 * Compute the current accessible balance from the accounts array.
 * @param {Array<{type: string, value: number}>} accounts
 * @param {string[]} [types]
 * @returns {number}
 */
export function accessibleBalance(accounts, types = ACCESSIBLE_ACCOUNT_TYPES) {
  if (!Array.isArray(accounts)) return 0;
  const typeSet = new Set(types);
  return accounts
    .filter((a) => typeSet.has(a.type))
    .reduce((sum, a) => sum + (a.value || 0), 0);
}

/**
 * Calculate the weighted average return rate for accessible accounts.
 * @param {Array<{type: string, value: number, returnRate: number}>} accounts
 * @param {string[]} [types]
 * @returns {number}
 */
export function accessibleWeightedReturnRate(accounts, types = ACCESSIBLE_ACCOUNT_TYPES) {
  if (!Array.isArray(accounts)) return 0;
  const typeSet = new Set(types);
  const filtered = accounts.filter((a) => typeSet.has(a.type) && a.returnRate != null && a.value > 0);
  if (filtered.length === 0) return 0;
  const totalValue = filtered.reduce((sum, a) => sum + a.value, 0);
  if (totalValue === 0) return 0;
  return filtered.reduce((sum, a) => sum + (a.value / totalValue) * a.returnRate, 0);
}

/**
 * Current age in whole years on a given date.
 * @param {string|Date} dob
 * @param {string|Date} [asOfDate]
 * @returns {number}
 */
export function ageAt(dob, asOfDate = new Date()) {
  const d = parseDate(dob);
  const a = parseDate(asOfDate);
  let age = a.getFullYear() - d.getFullYear();
  const m = a.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && a.getDate() < d.getDate())) age -= 1;
  return age;
}

/**
 * Project the accessible balance forward month by month.
 * @param {object} params
 * @param {number} params.start - Starting balance
 * @param {string|Date} params.asOfDate - Projection start
 * @param {string|Date} params.untilDate - Projection end (inclusive)
 * @param {number} [params.monthlyInvested] - $/mo invested (applied only after redirect end)
 * @param {number} [params.bonusInvested] - $/yr from bonus invested (applied each March)
 * @param {number} [params.returnRate] - Annual return as decimal
 * @param {string|Date} [params.redirectEndDate] - Monthly investments paused until this date
 * @param {number} [params.bonusMonth] - Month 1-12 the bonus lands (default March)
 * @returns {Array<{ym: number, year: number, month: number, balance: number}>}
 */
export function projectAccessible({
  start,
  asOfDate,
  untilDate,
  monthlyInvested = 0,
  bonusInvested = 0,
  returnRate = 0.15,
  redirectEndDate,
  bonusMonth = BONUS_MONTH,
}) {
  const startYm = dateToYm(asOfDate);
  const endYm = dateToYm(untilDate);
  const redirectEndYm = redirectEndDate ? dateToYm(redirectEndDate) : startYm;
  const monthlyGrowth = returnRate === 0 ? 0 : Math.pow(1 + returnRate, 1 / 12) - 1;

  const points = [{ ym: startYm, year: yearOf(startYm), month: monthOf(startYm), balance: start }];
  let balance = start;
  let ym = startYm;

  while (ym < endYm) {
    ym += 1;
    balance *= 1 + monthlyGrowth;
    if (ym >= redirectEndYm) balance += monthlyInvested;
    if (monthOf(ym) === bonusMonth) balance += bonusInvested;
    points.push({ ym, year: yearOf(ym), month: monthOf(ym), balance });
  }

  return points;
}

/**
 * Generate checkpoints from a projection by extracting the projected balance
 * at each checkpoint age. This creates "on track" targets that represent staying
 * on the current projection path.
 *
 * @param {ReturnType<typeof projectAccessible>} projection - Month-by-month projection
 * @param {string|Date} dob - Date of birth
 * @param {number[]} [ages=CHECKPOINT_AGES] - Ages to extract checkpoints for
 * @returns {Array<{age: number, target: number}>}
 */
export function getCheckpointsFromProjection(projection, dob, ages = CHECKPOINT_AGES) {
  return ages.map((age) => {
    const targetYm = ageDateYm(dob, age);
    let point = projection[0];
    for (const p of projection) {
      if (p.ym <= targetYm) point = p;
      else break;
    }
    return {
      age,
      target: point.balance,
    };
  });
}

function statusFromRatio(ratio) {
  if (ratio >= STATUS_THRESHOLDS.greenMin) return 'green';
  if (ratio >= STATUS_THRESHOLDS.yellowMin) return 'yellow';
  return 'red';
}

/**
 * Look up the projected balance at each checkpoint age and classify it.
 * @param {ReturnType<typeof projectAccessible>} projection
 * @param {string|Date} dob
 * @param {Array<{age: number, target: number}>} checkpoints
 * @returns {Array<{age: number, target: number, projected: number, ratio: number, status: 'green'|'yellow'|'red', targetDate: Date}>}
 */
export function projectionAtCheckpoints(projection, dob, checkpoints) {
  return checkpoints.map(({ age, target }) => {
    const targetYm = ageDateYm(dob, age);
    let point = projection[0];
    for (const p of projection) {
      if (p.ym <= targetYm) point = p;
      else break;
    }
    const projected = point.balance;
    const ratio = target > 0 ? projected / target : 0;
    return { age, target, projected, ratio, status: statusFromRatio(ratio), targetDate: ymToDate(targetYm) };
  });
}

/**
 * Return the next upcoming checkpoint after the given date, or null.
 */
export function nextCheckpoint(asOfDate, dob, checkpoints) {
  const asYm = dateToYm(asOfDate);
  for (const cp of checkpoints) {
    if (ageDateYm(dob, cp.age) > asYm) return cp;
  }
  return null;
}

/**
 * Overall status prioritizes the final checkpoint (age 50).
 * Intermediate checkpoints are leading indicators, not pass/fail gates.
 * Age 50 is the actual goal — if it's green, overall is "On Track" regardless of intermediates.
 *
 * @param {Array<{age: number, status: 'green'|'yellow'|'red'}>} classified
 * @param {number} [targetAge=50] - The final target age to prioritize
 * @returns {'green'|'yellow'|'red'}
 */
export function overallStatus(classified, targetAge = 50) {
  if (!classified || classified.length === 0) return 'green';

  // Find the final target checkpoint (age 50 by default)
  const finalCheckpoint = classified.find((c) => c.age === targetAge);

  // If we have the final checkpoint, its status is the overall status
  if (finalCheckpoint) {
    return finalCheckpoint.status;
  }

  // Fallback: if no final checkpoint found, use the last checkpoint in the array
  const lastCheckpoint = classified[classified.length - 1];
  return lastCheckpoint?.status ?? 'green';
}

/**
 * Check if there are intermediate checkpoint warnings.
 * Returns true if final target is on track but intermediate checkpoints show concerns.
 *
 * @param {Array<{age: number, status: 'green'|'yellow'|'red'}>} classified
 * @param {number} [targetAge=50] - The final target age
 * @returns {boolean}
 */
export function hasIntermediateWarnings(classified, targetAge = 50) {
  if (!classified || classified.length === 0) return false;

  const finalCheckpoint = classified.find((c) => c.age === targetAge);
  if (!finalCheckpoint || finalCheckpoint.status !== 'green') return false;

  // Final is green — check if any intermediate checkpoints are red or yellow
  const intermediates = classified.filter((c) => c.age < targetAge);
  return intermediates.some((c) => c.status === 'red' || c.status === 'yellow');
}

/**
 * Calculate net bonus after tax.
 * @param {number} bonusGross
 * @param {number} bonusTaxRate
 * @returns {number}
 */
export function computeBonusNet(bonusGross, bonusTaxRate) {
  return bonusGross * (1 - bonusTaxRate);
}

/**
 * Calculate bonus spend (net minus invested).
 * @param {number} bonusGross
 * @param {number} bonusTaxRate
 * @param {number} bonusInvested
 * @returns {number}
 */
export function computeBonusSpend(bonusGross, bonusTaxRate, bonusInvested) {
  const net = computeBonusNet(bonusGross, bonusTaxRate);
  return Math.max(0, net - bonusInvested);
}

/**
 * Calculate monthly spend (surplus minus invested).
 * @param {number} monthlyPostExpenseSurplus
 * @param {number} monthlyInvested
 * @returns {number}
 */
export function computeMonthlySpend(monthlyPostExpenseSurplus, monthlyInvested) {
  return Math.max(0, monthlyPostExpenseSurplus - monthlyInvested);
}

/**
 * Total annual investment.
 * @param {object} plan
 * @param {number} plan.monthlyInvested
 * @param {number} plan.bonusInvested
 * @returns {number}
 */
export function computeAnnualInvestment({ monthlyInvested, bonusInvested }) {
  return (monthlyInvested ?? 0) * 12 + (bonusInvested ?? 0);
}

/**
 * Total annual spend capacity.
 * @param {object} plan
 * @param {number} plan.monthlyPostExpenseSurplus
 * @param {number} plan.monthlyInvested
 * @param {number} plan.bonusGross
 * @param {number} plan.bonusTaxRate
 * @param {number} plan.bonusInvested
 * @returns {number}
 */
export function computeAnnualSpend({ monthlyPostExpenseSurplus, monthlyInvested, bonusGross, bonusTaxRate, bonusInvested }) {
  const monthlySpend = computeMonthlySpend(monthlyPostExpenseSurplus, monthlyInvested);
  const bonusSpend = computeBonusSpend(bonusGross, bonusTaxRate, bonusInvested);
  return monthlySpend * 12 + bonusSpend;
}

/**
 * Generate a unique ID for allocations.
 * @returns {string}
 */
export function generateAllocationId() {
  return `alloc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Sum all allocation amounts.
 * Defensively parses amounts as floats to handle string inputs.
 * @param {Array<{amount: number}>} allocations
 * @returns {number}
 */
export function sumAllocations(allocations) {
  if (!Array.isArray(allocations)) return 0;
  // Use safeNum from formatters for consistent defensive parsing
  return allocations.reduce((sum, a) => {
    const amount = parseFloat(a.amount);
    return sum + (isNaN(amount) ? 0 : amount);
  }, 0);
}

/**
 * Calculate unallocated amount (available spend minus allocated).
 * @param {number} availableSpend
 * @param {Array<{amount: number}>} allocations
 * @returns {number}
 */
export function computeUnallocated(availableSpend, allocations) {
  return availableSpend - sumAllocations(allocations);
}

/**
 * Check if allocations exceed available spend.
 * @param {number} availableSpend
 * @param {Array<{amount: number}>} allocations
 * @returns {boolean}
 */
export function isOverAllocated(availableSpend, allocations) {
  return sumAllocations(allocations) > availableSpend;
}

/**
 * Add a new allocation to the list.
 * @param {Array<{id: string, label: string, amount: number, category: string}>} allocations
 * @param {string} label
 * @param {number} amount
 * @param {string} [category='lifestyle']
 * @param {boolean} [locked=false]
 * @returns {Array}
 */
export function addAllocation(allocations, label, amount, category = 'lifestyle', locked = false) {
  return [
    ...allocations,
    {
      id: generateAllocationId(),
      label,
      amount,
      category,
      locked,
    },
  ];
}

/**
 * Remove an allocation by ID.
 * @param {Array<{id: string}>} allocations
 * @param {string} id
 * @returns {Array}
 */
export function removeAllocation(allocations, id) {
  return allocations.filter((a) => a.id !== id);
}

/**
 * Update an allocation amount by ID.
 * @param {Array<{id: string, amount: number}>} allocations
 * @param {string} id
 * @param {number} newAmount
 * @returns {Array}
 */
export function updateAllocationAmount(allocations, id, newAmount) {
  return allocations.map((a) => (a.id === id ? { ...a, amount: newAmount } : a));
}
