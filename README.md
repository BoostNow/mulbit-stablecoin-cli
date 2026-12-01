# mulbit-stablecoin-cli

[![License: MIT](https://img.shields.io/badge/License-MIT-0f2942.svg)](./LICENSE)
[![Node.js >= 18](https://img.shields.io/badge/node-%3E%3D18-0d9488.svg)](https://nodejs.org/)
[![Open Data: CC-BY-4.0](https://img.shields.io/badge/Data-CC--BY--4.0-0369a1.svg)](https://creativecommons.org/licenses/by/4.0/)

Zero-dependency Node.js CLI, ESM SDK, and open JSON datasets for **live stablecoin peg monitoring**, **DeFi supply APY benchmarks**, **reserve & freeze-risk lookups**, and **five-jurisdiction regulatory tracking** (US GENIUS Act, EU MiCA, UK FCA, Hong Kong HKMA, and Singapore MAS).

Maintained by [Mulbit Research](https://mulbit.org) — view the full interactive yield calculator, live T-Bill spread, and compliance matrix at **[mulbit.org](https://mulbit.org)**.

---

## Why This Exists

Treasury engineers, DeFi researchers, and AI agents frequently need clean, machine-readable stablecoin data without installing heavy SDKs or scraping HTML tables:

- **Zero dependencies** (uses native Node.js 18+ `fetch` and standard ESM).
- **Script & AI-agent friendly**: every command supports `--json`.
- **Open CC-BY-4.0 datasets**: query [reserve breakdowns](./data/reserves.json), [five-jurisdiction compliance rules](./data/compliance-matrix.json), and [cross-chain transfer fees](./data/transfer-fees.json) offline.

---

## Quickstart

```bash
git clone https://github.com/BoostNow/mulbit-stablecoin-cli.git
cd mulbit-stablecoin-cli

# 1. Monitor live USD stablecoin pegs & depeg deviations (>= 0.5% alert)
node bin/cli.mjs peg

# 2. Fetch live DeFi supply APYs & 30-day averages (Sky sUSDS, Aave V3, Fluid, Maple, Morpho, Compound, Ethena)
node bin/cli.mjs yield
node bin/cli.mjs yield usdc --json

# 3. Check 5-jurisdiction compliance + US GENIUS Act Jan 18, 2027 statutory countdown
node bin/cli.mjs compliance usdg
node bin/cli.mjs compliance usdc --jurisdiction=us

# 4. Inspect reserve backing, issuer, and on-chain freeze/blacklist controls
node bin/cli.mjs reserves frnt
node bin/cli.mjs reserves usd1

# 5. Compare 6-network stablecoin transfer costs
node bin/cli.mjs fees

# 6. Convert APR <-> APY and project compound returns
node bin/cli.mjs calc --apr=5.55 --amount=10000 --days=365 --comp=daily
```

---

## Programmatic Usage (ESM)

```js
import {
  fetchLivePegs,
  fetchLiveDeFiYields,
  getComplianceStatus,
  getGeniusActCountdown,
  convertAprToApy,
} from './src/index.mjs';

const pegs = await fetchLivePegs({ thresholdPct: 0.5 });
const yields = await fetchLiveDeFiYields({ coin: 'USDC' });
const usdcUs = getComplianceStatus({ coin: 'usdc', jurisdiction: 'us' });
const cliff = getGeniusActCountdown();
const apy = convertAprToApy(5.55, 365); // 5.7066%
```

---

## Included Open Datasets (`CC-BY-4.0`)

| File | Coverage | Interactive Web View |
| :--- | :--- | :--- |
| [`data/reserves.json`](./data/reserves.json) | 11 tracked stablecoins (`USDC`, `USDT`, `PYUSD`, `RLUSD`, `EURC`, `USDe`, `USDY`, `USDG`, `USD1`, `USDf`, `FRNT`) with reserve splits, freeze controls, and attestation URLs | [Mulbit Reserve Directory](https://mulbit.org/assets) |
| [`data/compliance-matrix.json`](./data/compliance-matrix.json) | 55 coin × jurisdiction records across US GENIUS & CLARITY Acts, EU MiCA, UK FCA, Hong Kong HKMA, and Singapore MAS | [Mulbit Compliance Matrix](https://mulbit.org/compliance) |
| [`data/transfer-fees.json`](./data/transfer-fees.json) | 6-network stablecoin transfer fee benchmark (Solana, Base, Arbitrum, Polygon, Ethereum, Tron TRC-20) | [Mulbit Transfer Fee Benchmark](https://mulbit.org/fees) |

---

## Live Interactive Tools & Research on Mulbit

- **[Stablecoin Yield Benchmark & Risk-Free T-Bill Spread](https://mulbit.org/)** — Live CeFi & DeFi rates compared against the U.S. 3-Month Treasury Bill.
- **[Stablecoin Compound Interest & APR/APY Calculator](https://mulbit.org/calculators)** — Including dedicated calculators for [Coinbase USDC Rewards](https://mulbit.org/calculators/coinbase-usdc-rewards), [USDT Staking](https://mulbit.org/calculators/usdt-staking), and [Aave V3 Multichain USDC](https://mulbit.org/calculators/aave-usdc-apy).
- **[Best Stablecoin Cards Review](https://mulbit.org/reviews/best-stablecoin-cards)** — Custody models, real FX spreads, and global card coverage compared.
- **[U.S. Stablecoin Taxes & IRS Form 1099-DA Guide](https://mulbit.org/guides/stablecoin-taxes-1099-da)** — Cost-basis rules, the $10,000 de minimis threshold, and Box 11a aggregate reporting.
- **[Data & Verification Methodology](https://mulbit.org/methodology)** — How rates, attestations, and regulatory statuses are verified.

---

## Testing

```bash
npm test
```

## License

Code is licensed under the [MIT License](./LICENSE). Open JSON datasets in `data/` are licensed under [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) with attribution to [Mulbit](https://mulbit.org).
