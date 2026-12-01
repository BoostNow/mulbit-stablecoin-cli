import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'data');

function readJson(filename) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, filename), 'utf8'));
}

export const TRACKED_DEFI_POOLS = [
  { id: 'sky-susds', protocol: 'Sky / Spark Savings', coin: 'USDS', chain: 'Ethereum', poolId: 'd8c4eff5-c8a9-46fc-a888-057c4c668e72' },
  { id: 'aave-usdc', protocol: 'Aave V3', coin: 'USDC', chain: 'Ethereum', poolId: 'aa70268e-4b52-42bf-a116-608b370f9501' },
  { id: 'aave-usdt', protocol: 'Aave V3', coin: 'USDT', chain: 'Ethereum', poolId: 'f981a304-bb6c-45b8-b0c5-fd2f515ad23a' },
  { id: 'compound-usdc', protocol: 'Compound V3', coin: 'USDC', chain: 'Ethereum', poolId: '7da72d09-56ca-4ec5-a45f-59114353e487' },
  { id: 'fluid-usdc', protocol: 'Fluid', coin: 'USDC', chain: 'Ethereum', poolId: '4438dabc-7f0c-430b-8136-2722711ae663' },
  { id: 'maple-usdc', protocol: 'Maple', coin: 'USDC', chain: 'Ethereum', poolId: '43641cf5-a92e-416b-9ea9-2795e0b8c52b' },
  { id: 'morpho-usdc', protocol: 'Morpho', coin: 'USDC', chain: 'Ethereum', poolId: '931ea9be-5f49-4733-9f90-a7d02969996b' },
  { id: 'spark-dai', protocol: 'SparkLend', coin: 'DAI', chain: 'Ethereum', poolId: 'e26ce7d9-db75-4aa4-b1db-cc21ae17bdfb' },
  { id: 'aave-rlusd', protocol: 'Aave V3', coin: 'RLUSD', chain: 'Ethereum', poolId: '98d07333-f5e6-4906-ae31-428741b87d8c' },
  { id: 'ethena-usde', protocol: 'Ethena (sUSDe)', coin: 'USDe', chain: 'Ethereum', poolId: '66985a81-9c51-46ca-9977-42b4fe7bc6df' },
];

export function getReserveDataset() {
  return readJson('reserves.json');
}

export function getComplianceDataset() {
  return readJson('compliance-matrix.json');
}

export function getTransferFeesDataset() {
  return readJson('transfer-fees.json');
}

export function getReserveProfile(tickerOrSlug) {
  const q = String(tickerOrSlug || '').trim().toLowerCase();
  const ds = getReserveDataset();
  if (!q) return ds.assets;
  return ds.assets.filter(
    (a) => a.slug.toLowerCase() === q || a.ticker.toLowerCase() === q || a.name.toLowerCase().includes(q)
  );
}

export function getComplianceStatus({ coin, jurisdiction } = {}) {
  const ds = getComplianceDataset();
  const c = String(coin || '').trim().toLowerCase();
  const j = String(jurisdiction || '').trim().toLowerCase();
  const jurAliases = {
    us: 'us-genius-act',
    usa: 'us-genius-act',
    genius: 'us-genius-act',
    eu: 'eu-mica',
    mica: 'eu-mica',
    uk: 'uk-fca',
    fca: 'uk-fca',
    hk: 'hong-kong',
    hkma: 'hong-kong',
    sg: 'singapore',
    mas: 'singapore',
  };
  const resolvedJur = jurAliases[j] || j;

  return ds.records.filter((r) => {
    if (c && r.coinSlug.toLowerCase() !== c) return false;
    if (resolvedJur && r.jurisdictionSlug.toLowerCase() !== resolvedJur) return false;
    return true;
  });
}

export function getGeniusActCountdown(referenceDate = new Date()) {
  const cliffUtc = Date.UTC(2027, 0, 18); // Jan 18, 2027 statutory 18-month backstop
  const todayUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
  const daysRemaining = Math.ceil((cliffUtc - todayUtc) / 86_400_000);
  return {
    effectiveDate: '2027-01-18',
    daysRemaining: Math.max(0, daysRemaining),
    isEnforced: daysRemaining <= 0,
    referenceUrl: 'https://mulbit.org/compliance',
  };
}

export function convertAprToApy(aprPct, periodsPerYear = 365) {
  const r = Number(aprPct) / 100;
  if (!Number.isFinite(r) || r < 0) throw new RangeError('aprPct must be a non-negative finite number');
  if (!Number.isFinite(periodsPerYear) || periodsPerYear <= 0) {
    throw new RangeError('periodsPerYear must be a positive number');
  }
  const apy = (Math.pow(1 + r / periodsPerYear, periodsPerYear) - 1) * 100;
  return Math.round(apy * 10000) / 10000;
}

export function convertApyToApr(apyPct, periodsPerYear = 365) {
  const a = Number(apyPct) / 100;
  if (!Number.isFinite(a) || a < 0) throw new RangeError('apyPct must be a non-negative finite number');
  if (!Number.isFinite(periodsPerYear) || periodsPerYear <= 0) {
    throw new RangeError('periodsPerYear must be a positive number');
  }
  const apr = periodsPerYear * (Math.pow(1 + a, 1 / periodsPerYear) - 1) * 100;
  return Math.round(apr * 10000) / 10000;
}

export function projectCompoundYield({ principal, ratePct, rateKind = 'APY', days = 365, periodsPerYear = 365 }) {
  const p = Number(principal);
  const r = Number(ratePct);
  const d = Number(days);
  if (!Number.isFinite(p) || p < 0) throw new RangeError('principal must be >= 0');
  if (!Number.isFinite(r) || r < 0) throw new RangeError('ratePct must be >= 0');
  if (!Number.isFinite(d) || d <= 0) throw new RangeError('days must be > 0');

  const effectiveApyPct =
    String(rateKind).toUpperCase() === 'APR' ? convertAprToApy(r, periodsPerYear) : r;
  const years = d / 365;
  const endingBalance = p * Math.pow(1 + effectiveApyPct / 100, years);
  const interestEarned = endingBalance - p;

  return {
    principal: Math.round(p * 100) / 100,
    effectiveApyPct: Math.round(effectiveApyPct * 100) / 100,
    endingBalance: Math.round(endingBalance * 100) / 100,
    interestEarned: Math.round(interestEarned * 100) / 100,
    days: d,
    referenceUrl: 'https://mulbit.org/calculators',
  };
}

async function fetchJson(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'mulbit-stablecoin-cli/1.0 (+https://mulbit.org)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLivePegs({ thresholdPct = 0.5, minMarketCapUsd = 50_000_000 } = {}) {
  const tracked = new Set([
    'USDC',
    'USDT',
    'PYUSD',
    'RLUSD',
    'USDE',
    'USDY',
    'USDG',
    'USD1',
    'USDF',
    'DAI',
    'USDS',
  ]);
  const payload = await fetchJson('https://stablecoins.llama.fi/stablecoins?includePrices=true');
  const assets = Array.isArray(payload?.peggedAssets) ? payload.peggedAssets : [];

  const rows = [];
  for (const item of assets) {
    const symbol = String(item.symbol || '').toUpperCase();
    if (!tracked.has(symbol)) continue;
    const price = typeof item.price === 'number' ? item.price : null;
    const marketCapUsd = Number(item.circulating?.peggedUSD || 0);
    if (price === null || marketCapUsd < minMarketCapUsd) continue;
    const deviationPct = Math.round(Math.abs(price - 1) * 10000) / 100;
    const slug = symbol.toLowerCase();
    rows.push({
      symbol,
      name: String(item.name || symbol),
      priceUsd: Math.round(price * 10000) / 10000,
      deviationPct,
      status: deviationPct >= thresholdPct ? 'DEPEG_ALERT' : 'OK',
      marketCapUsd: Math.round(marketCapUsd),
      referenceUrl: `https://mulbit.org/assets/${slug}`,
    });
  }

  return rows.sort((a, b) => b.marketCapUsd - a.marketCapUsd);
}

export async function fetchLiveDeFiYields({ coin } = {}) {
  const q = String(coin || '').trim().toUpperCase();
  const payload = await fetchJson('https://yields.llama.fi/pools');
  const byId = new Map();
  for (const p of Array.isArray(payload?.data) ? payload.data : []) {
    if (p?.pool) byId.set(p.pool, p);
  }

  const rows = [];
  for (const target of TRACKED_DEFI_POOLS) {
    if (q && target.coin.toUpperCase() !== q) continue;
    const live = byId.get(target.poolId);
    if (!live) continue;
    rows.push({
      id: target.id,
      protocol: target.protocol,
      coin: target.coin,
      chain: target.chain,
      apyPct: Math.round((Number(live.apy) || 0) * 100) / 100,
      apyBasePct: Math.round((Number(live.apyBase) || 0) * 100) / 100,
      apyMean30dPct:
        typeof live.apyMean30d === 'number' ? Math.round(live.apyMean30d * 100) / 100 : null,
      tvlUsd: Math.round(Number(live.tvlUsd) || 0),
      poolId: target.poolId,
      referenceUrl: `https://mulbit.org/calculators?coin=${encodeURIComponent(target.coin)}`,
    });
  }

  return rows.sort((a, b) => b.apyPct - a.apyPct);
}
