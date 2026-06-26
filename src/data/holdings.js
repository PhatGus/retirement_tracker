/**
 * Seed holdings — placeholder structure used when Google Sheets is unavailable.
 * Columns mirror the expected Holdings tab layout:
 *   A=Ticker  B=Name  C=Account  D=Shares  E=Market Value  F=Cost Basis
 *
 * Update HOLDINGS_RANGE in useHoldings.js if your sheet uses different columns.
 */
export const HOLDINGS = [
  { id: '1', ticker: 'VOO',  name: 'Vanguard S&P 500 ETF',           account: 'Joint Brokerage', shares: 0, value: 0, costBasis: 0 },
  { id: '2', ticker: 'VTI',  name: 'Vanguard Total Stock Market ETF', account: 'Scott Roth IRA',  shares: 0, value: 0, costBasis: 0 },
  { id: '3', ticker: 'VXUS', name: 'Vanguard Total Intl Stock ETF',   account: 'Scott Roth IRA',  shares: 0, value: 0, costBasis: 0 },
  { id: '4', ticker: 'BND',  name: 'Vanguard Total Bond Market ETF',  account: 'Jen Roth IRA',    shares: 0, value: 0, costBasis: 0 },
];
