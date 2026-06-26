const FMP_BASE = 'https://financialmodelingprep.com/api';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const get = async (path, apiKey, retries = 3) => {
  const sep = path.includes('?') ? '&' : '?';
  const url = `${FMP_BASE}${path}${sep}apikey=${apiKey}`;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url);
    if (res.status === 429) {
      if (attempt < retries) {
        await sleep(1500 * (attempt + 1)); // 1.5s, 3s, 4.5s
        continue;
      }
      throw new Error('FMP rate limit (429) — wait a moment and try again');
    }
    if (!res.ok) throw new Error(`FMP ${res.status}: ${path.split('?')[0]}`);
    const data = await res.json();
    if (data && typeof data === 'object' && !Array.isArray(data) && data['Error Message']) {
      throw new Error(`FMP: ${data['Error Message']}`);
    }
    return data;
  }
};

/**
 * Screen stocks by exchange/sector. Returns basic info: symbol, companyName, marketCap, sector, price.
 *
 * @param {string} apiKey
 * @param {{ exchange?: string, sector?: string, minMarketCap?: number, limit?: number }} opts
 */
export const screenStocks = (apiKey, { exchange, sector, minMarketCap = 500e6, limit = 500 } = {}) => {
  let path = `/v3/stock-screener?isEtf=false&marketCapMoreThan=${minMarketCap}&limit=${limit}`;
  if (exchange) path += `&exchange=${exchange}`;
  if (sector) path += `&sector=${encodeURIComponent(sector)}`;
  return get(path, apiKey);
};

/**
 * Quarterly income statements, most recent first (8 quarters).
 * Key fields: revenue, grossProfit, grossProfitRatio, date.
 *
 * @param {string} ticker
 * @param {string} apiKey
 */
export const getIncomeStatements = (ticker, apiKey) =>
  get(`/v3/income-statement/${ticker}?period=quarter&limit=12`, apiKey);

/**
 * Quarterly cash flow statements, most recent first.
 * Key fields: operatingCashFlow, capitalExpenditure, date.
 *
 * @param {string} ticker
 * @param {string} apiKey
 */
export const getCashFlowStatements = (ticker, apiKey) =>
  get(`/v3/cash-flow-statement/${ticker}?period=quarter&limit=9`, apiKey);

/**
 * Price % change over standard periods. Returns one object with fields:
 * ytd, 1Y, 3Y, 5Y (all raw percentages, not decimals).
 *
 * @param {string} ticker
 * @param {string} apiKey
 */
export const getStockPriceChange = (ticker, apiKey) =>
  get(`/v3/stock-price-change/${ticker}`, apiKey);
