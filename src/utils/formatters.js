const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const usdCompactFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const percentFormatter = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

/**
 * Format a number as USD currency. Never rounds before display.
 * @param {number} value
 * @param {{ compact?: boolean }} [options]
 * @returns {string}
 */
export function formatCurrency(value, options = {}) {
  if (options.compact) {
    return usdCompactFormatter.format(value);
  }
  return usdFormatter.format(value);
}

/**
 * Format a large currency value in compact notation (e.g. $4.7M).
 * @param {number} value
 * @returns {string}
 */
export function formatCurrencyCompact(value) {
  return usdCompactFormatter.format(value);
}

/**
 * Format a decimal as a percentage string (e.g. 0.164 → "16.4%").
 * @param {number} value - decimal rate (0–1)
 * @returns {string}
 */
export function formatPercent(value) {
  return percentFormatter.format(value);
}

/**
 * Format a year number as a string.
 * @param {number} year
 * @returns {string}
 */
export function formatYear(year) {
  return String(year);
}

/**
 * Safely parse a value to a number, returning 0 for any invalid input.
 * Use this for all user input, localStorage reads, and form values before arithmetic.
 * @param {any} val - Value to parse (may be string, number, null, undefined, NaN)
 * @returns {number} - Parsed number or 0 if invalid
 */
export function safeNum(val) {
  const parsed = parseFloat(val);
  return isNaN(parsed) ? 0 : parsed;
}
