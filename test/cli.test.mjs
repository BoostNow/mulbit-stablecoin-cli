import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  convertAprToApy,
  convertApyToApr,
  getComplianceDataset,
  getComplianceStatus,
  getGeniusActCountdown,
  getReserveDataset,
  getReserveProfile,
  getTransferFeesDataset,
  projectCompoundYield,
} from '../src/index.mjs';

test('APR <-> APY conversion round-trips accurately', () => {
  const apy = convertAprToApy(5.55, 365);
  assert.ok(apy > 5.7 && apy < 5.72, `Expected ~5.71% APY, got ${apy}`);
  const backToApr = convertApyToApr(apy, 365);
  assert.ok(Math.abs(backToApr - 5.55) < 0.001);
});

test('Compound projection computes exact 1-year APY return', () => {
  const res = projectCompoundYield({ principal: 10000, ratePct: 5, rateKind: 'APY', days: 365 });
  assert.equal(res.endingBalance, 10500);
  assert.equal(res.interestEarned, 500);
});

test('Reserve dataset includes core & 2026 tracked stablecoins with valid URLs', () => {
  const ds = getReserveDataset();
  assert.ok(ds.assets.length >= 11);
  for (const slug of ['usdc', 'usdt', 'pyusd', 'usdg', 'usd1', 'usdf', 'frnt']) {
    const hits = getReserveProfile(slug);
    assert.equal(hits.length, 1, `Missing reserve profile for ${slug}`);
    assert.equal(hits[0].referenceUrl, `https://mulbit.org/assets/${slug}`);
  }
});

test('Compliance matrix resolves five jurisdictions and GENIUS Act countdown', () => {
  const ds = getComplianceDataset();
  assert.ok(ds.records.length >= 55);
  const usdcUs = getComplianceStatus({ coin: 'usdc', jurisdiction: 'us' });
  assert.equal(usdcUs.length, 1);
  assert.equal(usdcUs[0].status, 'compliant_licensed');

  const countdown = getGeniusActCountdown(new Date('2026-12-01T00:00:00Z'));
  assert.equal(countdown.effectiveDate, '2027-01-18');
  assert.equal(countdown.daysRemaining, 48);
  assert.equal(countdown.isEnforced, false);
});

test('Transfer fees dataset returns 6 major networks', () => {
  const ds = getTransferFeesDataset();
  assert.equal(ds.rails.length, 6);
});

test('CLI outputs valid JSON for compliance and calc subcommands', () => {
  const out = execFileSync(process.execPath, ['bin/cli.mjs', 'compliance', 'usdg', '--jurisdiction=sg', '--json'], {
    encoding: 'utf8',
  });
  const parsed = JSON.parse(out);
  assert.equal(parsed.data.length, 1);
  assert.equal(parsed.data[0].status, 'compliant_licensed');

  const calcOut = execFileSync(process.execPath, ['bin/cli.mjs', 'calc', '--apr=5', '--amount=10000', '--json'], {
    encoding: 'utf8',
  });
  const calcParsed = JSON.parse(calcOut);
  assert.ok(calcParsed.apyPct > 5.12);
});
