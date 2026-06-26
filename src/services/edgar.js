// Use Vite dev-server proxy paths — www.sec.gov and data.sec.gov lack browser CORS headers.
const SEC_TICKERS_URL = '/sec-www/files/company_tickers.json';
const SEC_SUBMISSIONS = '/sec-data/submissions/CIK';
const SEC_ARCHIVES = '/sec-www/Archives/edgar/data';

// Session-level cache — fetched once per scan session.
let tickerCikCache = null;

async function getTickerCikMap() {
  if (tickerCikCache) return tickerCikCache;
  const res = await fetch(SEC_TICKERS_URL);
  if (!res.ok) throw new Error('SEC tickers lookup failed');
  const data = await res.json();
  tickerCikCache = new Map(
    Object.values(data).map((e) => [e.ticker.toUpperCase(), e.cik_str])
  );
  return tickerCikCache;
}

async function getRecentFiling(cik) {
  const res = await fetch(`${SEC_SUBMISSIONS}${String(cik).padStart(10, '0')}.json`);
  if (!res.ok) return null;
  const data = await res.json();
  const r = data.filings.recent;
  const idx = r.form.findIndex((f) => f === '10-Q');
  if (idx === -1) return null;
  return {
    accessionNumber: r.accessionNumber[idx],
    primaryDocument: r.primaryDocument[idx],
    filingDate: r.filingDate[idx],
    size: r.size[idx],
  };
}

// Inline percentage: "dollar-based net retention rate ... was 120%" or "was 120%"
const NRR_PATTERNS = [
  /dollar-based net retention rate[^.]{0,300}?(\d{2,3}(?:\.\d+)?)\s*%/i,
  /net revenue retention rate[^.]{0,300}?(\d{2,3}(?:\.\d+)?)\s*%/i,
  /net dollar retention rate[^.]{0,300}?(\d{2,3}(?:\.\d+)?)\s*%/i,
  /net retention rate[^.]{0,300}?was\s+(\d{2,3}(?:\.\d+)?)\s*%/i,
];

const CUSTOMER_PATTERNS = [
  /(\d[\d,]+)\s+paying customers/i,
  /(\d[\d,]+)\s+total customers/i,
];

async function extractFromFiling(cik, accessionNumber, primaryDocument) {
  const accNoDash = accessionNumber.replace(/-/g, '');
  const res = await fetch(`${SEC_ARCHIVES}/${cik}/${accNoDash}/${primaryDocument}`);
  if (!res.ok) return { nrr: null, customers: null };

  const html = await res.text();
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-zA-Z#0-9]+;/g, ' ')
    .replace(/\s+/g, ' ');

  let nrr = null;
  for (const pattern of NRR_PATTERNS) {
    const m = text.match(pattern);
    if (m) {
      const val = parseFloat(m[1]);
      if (val > 50 && val < 200) { nrr = val; break; }
    }
  }

  let customers = null;
  for (const pattern of CUSTOMER_PATTERNS) {
    const m = text.match(pattern);
    if (m) {
      const val = parseInt(m[1].replace(/,/g, ''), 10);
      if (val > 100 && val < 10_000_000) { customers = val; break; }
    }
  }

  return { nrr, customers };
}

/**
 * Fetch NRR and customer count for a ticker from its most recent 10-Q filing.
 *
 * @param {string} ticker
 * @returns {Promise<{ nrr: number|null, customers: number|null, filingDate: string|null }>}
 */
export async function fetchEdgarMetrics(ticker) {
  try {
    const tickerMap = await getTickerCikMap();
    const cik = tickerMap.get(ticker.toUpperCase());
    if (!cik) return { nrr: null, customers: null, filingDate: null };

    const filing = await getRecentFiling(cik);
    if (!filing) return { nrr: null, customers: null, filingDate: null };

    // Skip very large filings (>6MB) — NRR companies typically file smaller docs.
    if (filing.size > 6_000_000) return { nrr: null, customers: null, filingDate: filing.filingDate };

    const { nrr, customers } = await extractFromFiling(cik, filing.accessionNumber, filing.primaryDocument);
    return { nrr, customers, filingDate: filing.filingDate };
  } catch {
    return { nrr: null, customers: null, filingDate: null };
  }
}
