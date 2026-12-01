#!/usr/bin/env node
import {
  convertAprToApy,
  convertApyToApr,
  fetchLiveDeFiYields,
  fetchLivePegs,
  getComplianceStatus,
  getGeniusActCountdown,
  getReserveProfile,
  getTransferFeesDataset,
  projectCompoundYield,
} from '../src/index.mjs';

const args = process.argv.slice(2);
const cmd = (args[0] || 'help').toLowerCase();
const flags = new Map();
const positional = [];

for (const arg of args.slice(1)) {
  if (arg.startsWith('--')) {
    const [k, v] = arg.slice(2).split('=');
    flags.set(k, v === undefined ? true : v);
  } else {
    positional.push(arg);
  }
}

const asJson = flags.has('json');

function printHelp() {
  console.log(`mulbit-stablecoin-cli — Zero-dependency stablecoin peg, yield & compliance CLI
Live web benchmark: https://mulbit.org

Usage:
  mulbit-stablecoin peg [--threshold=0.5] [--json]
      Fetch live USD stablecoin peg prices, depeg deviations, and market caps.

  mulbit-stablecoin yield [COIN] [--json]
      Fetch live DeFi stablecoin supply APYs, 30-day averages, and TVL.

  mulbit-stablecoin compliance [COIN] [--jurisdiction=us|eu|uk|hk|sg] [--json]
      Inspect five-jurisdiction licensing status and US GENIUS Act countdown.

  mulbit-stablecoin reserves [COIN] [--json]
      Inspect disclosed reserve breakdown, freeze permissions, and audit links.

  mulbit-stablecoin fees [--json]
      Compare typical stablecoin transfer fees across 6 major blockchains.

  mulbit-stablecoin calc [--apr=5.5 | --apy=5.65] [--amount=10000] [--days=365] [--comp=daily|monthly] [--json]
      Convert APR <-> APY and project compound stablecoin earnings.
`);
}

function fmtUsdCompact(n) {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  return `$${n.toLocaleString('en-US')}`;
}

async function run() {
  if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
    printHelp();
    return;
  }

  if (cmd === 'peg') {
    const threshold = Number(flags.get('threshold') || 0.5);
    const rows = await fetchLivePegs({ thresholdPct: threshold });
    if (asJson) {
      console.log(JSON.stringify({ source: 'https://mulbit.org/assets', thresholdPct: threshold, data: rows }, null, 2));
      return;
    }
    console.log(`\nLive USD Stablecoin Peg Monitor (alert >= ${threshold}% deviation)\n`);
    for (const r of rows) {
      console.log(
        `  ${r.status.padEnd(11)} ${r.symbol.padEnd(6)} ${r.name.slice(0, 22).padEnd(23)} $${r.priceUsd.toFixed(4)}  dev=${r.deviationPct.toFixed(2)}%  mcap=${fmtUsdCompact(r.marketCapUsd)}`
      );
    }
    console.log('\nFull reserve & depeg dossiers: https://mulbit.org/assets\n');
    return;
  }

  if (cmd === 'yield') {
    const coin = positional[0];
    const rows = await fetchLiveDeFiYields({ coin });
    if (asJson) {
      console.log(JSON.stringify({ source: 'https://mulbit.org/', data: rows }, null, 2));
      return;
    }
    console.log(`\nLive DeFi Stablecoin Supply Yields${coin ? ` (${coin.toUpperCase()})` : ''}\n`);
    for (const r of rows) {
      const m30 = r.apyMean30dPct !== null ? `${r.apyMean30dPct.toFixed(2)}%` : 'N/A';
      console.log(
        `  ${r.protocol.padEnd(20)} ${r.coin.padEnd(6)} ${r.chain.padEnd(9)} APY=${r.apyPct.toFixed(2).padStart(5)}%  30d=${m30.padStart(6)}  TVL=${fmtUsdCompact(r.tvlUsd)}`
      );
    }
    console.log('\nCompare CeFi + DeFi yields & risk-free T-Bill spread: https://mulbit.org/\n');
    return;
  }

  if (cmd === 'compliance') {
    const coin = positional[0];
    const jurisdiction = flags.get('jurisdiction');
    const countdown = getGeniusActCountdown();
    const rows = getComplianceStatus({ coin, jurisdiction });
    if (asJson) {
      console.log(
        JSON.stringify({ source: 'https://mulbit.org/compliance', geniusActCliff: countdown, data: rows }, null, 2)
      );
      return;
    }
    console.log(
      `\nGlobal Stablecoin Compliance Matrix (US GENIUS Act cliff ${countdown.effectiveDate}: ${countdown.daysRemaining} days left)\n`
    );
    for (const r of rows) {
      console.log(
        `  ${r.coinSlug.toUpperCase().padEnd(6)} | ${r.jurisdictionName.padEnd(26)} | ${r.status.padEnd(18)} | ${r.referenceUrl}`
      );
    }
    console.log('\nInteractive five-jurisdiction matrix: https://mulbit.org/compliance\n');
    return;
  }

  if (cmd === 'reserves') {
    const coin = positional[0];
    const rows = getReserveProfile(coin);
    if (asJson) {
      console.log(JSON.stringify({ source: 'https://mulbit.org/assets', data: rows }, null, 2));
      return;
    }
    console.log('\nStablecoin Reserve & Freeze Risk Directory\n');
    for (const a of rows) {
      const freeze = a.blacklistable ? 'Freezable' : 'No blacklist';
      console.log(
        `  ${a.ticker.padEnd(6)} | ${a.name.padEnd(30)} | ${freeze.padEnd(12)} | ${a.riskTier}`
      );
      console.log(`         Issuer: ${a.issuer} | Dossier: ${a.referenceUrl}`);
    }
    console.log('');
    return;
  }

  if (cmd === 'fees') {
    const ds = getTransferFeesDataset();
    if (asJson) {
      console.log(JSON.stringify(ds, null, 2));
      return;
    }
    console.log('\nStablecoin Network Transfer Fee Benchmark\n');
    for (const r of ds.rails) {
      console.log(
        `  ${r.network.padEnd(24)} | Fee: ${r.typicalFeeUsd.padEnd(16)} | Speed: ${r.confirmationTime.padEnd(6)} | Gas: ${r.gasToken}`
      );
    }
    console.log('\nFull transfer cost guide: https://mulbit.org/fees\n');
    return;
  }

  if (cmd === 'calc') {
    const compRaw = String(flags.get('comp') || 'daily').toLowerCase();
    const periods = compRaw === 'monthly' ? 12 : compRaw === 'quarterly' ? 4 : 365;
    const amount = Number(flags.get('amount') || 10000);
    const days = Number(flags.get('days') || 365);

    if (flags.has('apr')) {
      const apr = Number(flags.get('apr'));
      const apy = convertAprToApy(apr, periods);
      const proj = projectCompoundYield({ principal: amount, ratePct: apr, rateKind: 'APR', days, periodsPerYear: periods });
      if (asJson) {
        console.log(JSON.stringify({ mode: 'apr_to_apy', aprPct: apr, apyPct: apy, projection: proj }, null, 2));
        return;
      }
      console.log(`\nAPR ${apr.toFixed(2)}% (${compRaw}) = APY ${apy.toFixed(4)}%`);
      console.log(`$${proj.principal.toLocaleString()} for ${proj.days}d -> $${proj.endingBalance.toLocaleString()} (+$${proj.interestEarned.toLocaleString()})`);
      console.log('Full interactive calculator: https://mulbit.org/calculators\n');
      return;
    }

    const apy = Number(flags.get('apy') || 5.0);
    const apr = convertApyToApr(apy, periods);
    const proj = projectCompoundYield({ principal: amount, ratePct: apy, rateKind: 'APY', days, periodsPerYear: periods });
    if (asJson) {
      console.log(JSON.stringify({ mode: 'apy_to_apr', apyPct: apy, aprPct: apr, projection: proj }, null, 2));
      return;
    }
    console.log(`\nAPY ${apy.toFixed(2)}% (${compRaw}) = APR ${apr.toFixed(4)}%`);
    console.log(`$${proj.principal.toLocaleString()} for ${proj.days}d -> $${proj.endingBalance.toLocaleString()} (+$${proj.interestEarned.toLocaleString()})`);
    console.log('Full interactive calculator: https://mulbit.org/calculators\n');
    return;
  }

  console.error(`Unknown command: "${cmd}". Run "mulbit-stablecoin help" for usage.`);
  process.exit(1);
}

run().catch((err) => {
  console.error('Error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
