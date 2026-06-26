/**
 * Seed data mirroring the Google Sheet exactly.
 * Values as of April 2026. Updated when sheet sync fails.
 */

/** Monthly brokerage contribution (12-month rolling average as of Apr 2026) */
export const MONTHLY_CONTRIBUTION = 4161.6;

/** Annual brokerage contribution */
export const ANNUAL_CONTRIBUTION = 49939.2;

export const ACCOUNTS = [
  {
    id: 'scott-roth-ira',
    name: 'Scott Roth IRA',
    owner: 'Scott',
    type: 'Roth IRA',
    brokerage: 'Vanguard',
    value: 505737.15,
    returnRate: 0.155,
    monthlyContribution: 0,
    accessRule: 'Contributions anytime; earnings at 59.5',
    earlyPenalty: false,
  },
  {
    id: 'joint-brokerage',
    name: 'Joint Brokerage',
    owner: 'Joint',
    type: 'Taxable Brokerage',
    brokerage: 'Vanguard',
    value: 380608.72,
    returnRate: 0.171,
    monthlyContribution: MONTHLY_CONTRIBUTION,
    accessRule: 'Anytime',
    earlyPenalty: false,
  },
  {
    id: 'scott-trad-ira',
    name: 'Scott Trad IRA',
    owner: 'Scott',
    type: 'Traditional IRA',
    brokerage: 'Vanguard',
    value: 114824.47,
    returnRate: 0.114,
    monthlyContribution: 0,
    accessRule: '59.5 (or 72(t) SEPP)',
    earlyPenalty: true,
  },
  {
    id: 'bitcoin',
    name: 'River',
    owner: 'Joint',
    type: 'Crypto',
    brokerage: 'River',
    value: 90000.0,
    returnRate: 0.2,
    monthlyContribution: 0,
    accessRule: 'Anytime',
    earlyPenalty: false,
  },
  {
    id: 'scott-hsa',
    name: 'Scott HSA',
    owner: 'Scott',
    type: 'HSA',
    brokerage: 'My Health Equity',
    value: 67650.0,
    returnRate: 0.1,
    monthlyContribution: 0,
    accessRule: 'Medical anytime; general at 65',
    earlyPenalty: true,
  },
  {
    id: 'jen-trad-ira',
    name: 'Jen Trad IRA',
    owner: 'Jen',
    type: 'Traditional IRA',
    brokerage: 'Vanguard',
    value: 62000.0,
    returnRate: 0.1,
    monthlyContribution: 0,
    accessRule: '59.5 (or 72(t) SEPP)',
    earlyPenalty: true,
  },
  {
    id: 'jen-roth-ira',
    name: 'Jen Roth IRA',
    owner: 'Jen',
    type: 'Roth IRA',
    brokerage: 'Vanguard',
    value: 61000.0,
    returnRate: 0.1,
    monthlyContribution: 0,
    accessRule: 'Contributions anytime; earnings at 59.5',
    earlyPenalty: false,
  },
  {
    id: 'scott-401k',
    name: 'Scott 401k',
    owner: 'Scott',
    type: '401k',
    brokerage: 'Empower',
    value: 8489.0,
    returnRate: 0.1,
    monthlyContribution: 0,
    accessRule: '59.5 (Rule of 55 may apply)',
    earlyPenalty: true,
  },
  {
    id: 'options',
    name: 'Options',
    owner: 'Scott',
    type: 'Options',
    brokerage: 'Charles Schwab',
    value: 8000.0,
    returnRate: null,
    monthlyContribution: 0,
    accessRule: 'Anytime',
    earlyPenalty: false,
  },
];

export const TOTAL_PORTFOLIO = 1298309.34;

export const RETIREMENT_MILESTONES = [
  { age: 45, year: 2034, projectedValue: 2395357.87, withdrawal: 95814 },
  { age: 50, year: 2039, projectedValue: 4651012.93, withdrawal: 186040 },
  { age: 60, year: 2049, projectedValue: 33519844.44, withdrawal: 1340794 },
];

export const SPENDING_PLAN = [
  { age: 50, year: 2039, annualSpend: 212280.76, notes: 'Vivian college begins' },
  { age: 51, year: 2040, annualSpend: 212280.76, notes: 'Vivian college' },
  { age: 52, year: 2041, annualSpend: 256030.76, notes: 'Vivian + Isla college' },
  { age: 53, year: 2042, annualSpend: 256030.76, notes: 'Vivian + Isla college' },
  { age: 54, year: 2043, annualSpend: 212280.76, notes: 'Isla college' },
  { age: 55, year: 2044, annualSpend: 212280.76, notes: 'Isla college' },
  { age: 56, year: 2045, annualSpend: 168530.76, notes: 'Post-college, excess begins' },
  { age: 60, year: 2049, annualSpend: 168530.76, notes: 'Full account access, large excess' },
];

export const OWNER_PROFILE = {
  name: 'Scott MacIntyre',
  dob: '1989-01-10',
  retirementAge: 50,
  retirementYear: 2039,
  spouseName: 'Jen MacIntyre',
  spouseDob: '1989-05-27',
  children: [
    { name: 'Vivian', dob: '2020-09-27' },
    { name: 'Isla', dob: '2023-05-30' },
  ],
};
