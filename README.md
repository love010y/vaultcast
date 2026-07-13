<div align="center">

![VaultCast Banner](./screenshots/desktop_homepage.png)

# 🌌 VaultCast

**A constant-product AMM on Stellar Soroban — swap, provide liquidity, and watch live on-chain events.**

[![CI/CD](https://github.com/love010y/vaultcast/actions/workflows/ci.yml/badge.svg)](https://github.com/love010y/vaultcast/actions/workflows/ci.yml)
[![Stellar](https://img.shields.io/badge/Network-Stellar_Testnet-blue?logo=stellar)](https://stellar.org)
[![Soroban](https://img.shields.io/badge/Smart_Contracts-Soroban-purple?logo=rust)](https://soroban.stellar.org)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js_14-black?logo=next.js)](https://nextjs.org)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

**Live App:** [https://vaultcast.barndoorway.workers.dev/](https://vaultcast.barndoorway.workers.dev/) &nbsp;|&nbsp; **Demo Video:** [Watch Walkthrough Demo](./screenshots/demo.gif)

</div>

---

## 📝 Project Description

VaultCast is a decentralized automated market maker (AMM) built on **Stellar** using **Soroban smart contracts**. Users connect a Freighter wallet, add a VCT trustline, provide VCT + XLM liquidity, swap between the two assets, and watch swap/liquidity events stream into the UI in near real-time. Three contracts cooperate on-chain — the **VCT** token (Stellar Asset Contract), a liquidity pool, and a router that batches a pool swap with a fee transfer — demonstrating genuine **inter-contract communication**.

> This is a fresh, independent deployment: brand-new issuer/distributor keypairs, a new **VCT** asset, and freshly deployed pool + router contracts. Every address and tx hash below is real and verifiable on Stellar Expert. See [`deployments/testnet.json`](deployments/testnet.json).

---

## 🏛️ Architecture

```mermaid
graph TD
    User((User)) -->|Connect / Sign| Freighter[Freighter Wallet]
    Freighter -->|Signed TX| RPC[Soroban RPC]

    subgraph "Soroban Smart Contracts (Testnet)"
        Pool["Liquidity Pool (vaultcast-matrix)"]
        Token["VCT Token - SAC"]
        Router["Router (vaultcast-router)"]
    end

    RPC --> Pool
    Pool -->|env.invoke_contract: transfer| Token
    Router -->|env.invoke_contract: swap| Pool
    Router -->|env.invoke_contract: transfer| Token

    subgraph "Frontend (Next.js 14 — static export)"
        UI[App Router pages]
        Reads[lib/stellarReads: client-side reads]
    end

    UI -->|SWR polling| Reads
    Reads -->|getEvents / simulate get_reserves| RPC
    Reads -->|account balances| Horizon[Horizon REST]
```

---

## 🧰 Tech Stack

- **Contracts:** Rust, Soroban SDK v21
- **Frontend:** Next.js 14 (App Router), TypeScript, plain CSS
- **Data/polling:** SWR (2–5s refresh)
- **Wallet:** Freighter (`@stellar/freighter-api`)
- **SDK:** `@stellar/stellar-sdk`
- **Tests:** `cargo test` (contracts), Vitest (frontend)
- **CI/CD:** GitHub Actions
- **Network:** Stellar Testnet (Friendbot-funded)

---

## 📜 Smart Contracts (Testnet)

| Contract | Address | Stellar Expert |
| :--- | :--- | :--- |
| **VCT Token** (Stellar Asset Contract) | `CAA56KX3R2SYSTV3LYCEKKQNXETRYARTTEPECBC7VTPOT6SNUOQ5XULN` | [view](https://stellar.expert/explorer/testnet/contract/CAA56KX3R2SYSTV3LYCEKKQNXETRYARTTEPECBC7VTPOT6SNUOQ5XULN) |
| **Liquidity Pool** | `CD24SHZ3GI47CO4TCDYJSW22ZZOJJY7HLFG65SEW5GO7QUSZWCP3EOGD` | [view](https://stellar.expert/explorer/testnet/contract/CD24SHZ3GI47CO4TCDYJSW22ZZOJJY7HLFG65SEW5GO7QUSZWCP3EOGD) |
| **Router** | `CCFQPWRFKS6BYS7BZXXBNCZZ4JAB2UQBHLHCVOE5BVK6KADIMMCF2I32` | [view](https://stellar.expert/explorer/testnet/contract/CCFQPWRFKS6BYS7BZXXBNCZZ4JAB2UQBHLHCVOE5BVK6KADIMMCF2I32) |

Issuer / deployer: [`GAG2MJND...2DCH`](https://stellar.expert/explorer/testnet/account/GAG2MJNDDC7HTRWR3C5NXJQTJ4PJ3QC2WB4HORBEW74I3IOK6QNW2DCH) · VCT asset: `VCT:GAG2MJNDDC7HTRWR3C5NXJQTJ4PJ3QC2WB4HORBEW74I3IOK6QNW2DCH`

---

## 🔗 Inter-Contract Calls

VaultCast uses real Soroban cross-contract invocation via `env.invoke_contract`:

- **Pool → Token:** [`add_liquidity` / `swap` / `remove_liquidity`](contracts/vaultcast-matrix/src/lib.rs) all call the token contract's `transfer` function to move VCT and XLM in/out of the pool.
- **Router → Pool → Token:** [`batch_operation`](contracts/vaultcast-router/src/lib.rs) calls `pool.swap(...)` (which itself invokes the token) and then `token.transfer(...)` (a 5% service fee) in a single transaction — a nested inter-contract call.

**On-chain proof.** You can view any VaultCast transaction on Stellar Expert and expand the operation to see the sub-transfers routed through the token contract — that is the inter-contract call executing.

---

## 👛 Wallet Connection

- Connect / disconnect via Freighter ([`useFreighter`](frontend/hooks/useFreighter.ts)).
- Session is silently restored if the site is already trusted; an explicit disconnect is remembered in `localStorage`.
- Network is auto-detected (Testnet vs Public) from the wallet.

---

## ⚙️ Core Mechanics

**Constant-product AMM** (`x · y = k`), implemented in [`vaultcast-matrix`](contracts/vaultcast-matrix/src/lib.rs):

```
amount_out = reserve_out − (reserve_in · reserve_out) / (reserve_in + amount_in)
```

- **Liquidity:** first deposit mints LP shares equal to the token amount; later deposits mint proportionally to reserves.
- **Deployed token:** the live VCT token is a standard **Stellar Asset Contract (SAC)** — no transfer fee. The repo also ships a *custom* token contract ([`vaultcast-token`](contracts/vaultcast-token/src/lib.rs)) implementing a **1% transfer fee** with full tests, which can be deployed in place of the SAC if a fee-on-transfer token is desired.
- **Router service fee:** [`batch_operation`](contracts/vaultcast-router/src/lib.rs) takes a **5%** service fee via a second `token.transfer` (verified on-chain).
- **Known limitation:** the *pool* `swap` charges **no separate swap fee** and rounds the quotient down, so the pool's `k` is not strictly increasing on a swap. This is documented and covered by a frontend test (`__tests__/amm.test.ts`). Adding an explicit pool fee + `min_amount_out` slippage guard is a recommended follow-up.

The same constant-product math is mirrored client-side in [`lib/amm.ts`](frontend/lib/amm.ts) so UI quotes match the contract.

---

## 🚨 Error Handling

The swap flow ([`app/swap/page.tsx`](frontend/app/swap/page.tsx)) surfaces four distinct, user-facing states:

1. **Wallet not connected / not installed** → opens the Freighter connect flow (or “not installed” message).
2. **Invalid amount** → “Enter an amount to swap”.
3. **Insufficient balance** → “Insufficient {TOKEN} balance” (checked before building a tx).
4. **User-rejected signature** → “Transaction rejected in wallet”.

Plus: loading/pending spinners during submission, trustline errors ([`useTrustline`](frontend/hooks/useTrustline.ts)), and normalized error extraction ([`safeStellarCall`](frontend/lib/safeStellarCall.ts)).

---

## 🖼️ Screenshots

### Desktop Homepage

![Desktop Homepage](./screenshots/desktop_homepage.png)

### Mobile — Dashboard · Swap · Liquidity Pool

<p align="center">
  <img src="./screenshots/mobile_dashboard.png" alt="Mobile Dashboard" width="32%" />
  <img src="./screenshots/mobile_swap.png" alt="Mobile Swap" width="32%" />
  <img src="./screenshots/mobile_pool.png" alt="Mobile Liquidity Pool" width="32%" />
</p>

### Walkthrough Demo

![VaultCast walkthrough demo](./screenshots/demo.gif)

### CI/CD Tests

![CI/CD Tests Passed](./screenshots/ci_cd_passed.png)

---

## 🚦 Setup Instructions

### Prerequisites
- [Rust & Cargo](https://rustup.rs/) + `wasm32-unknown-unknown` target
- [Stellar CLI](https://developers.stellar.org/docs/tools/stellar-cli/install)
- [Node.js 20+](https://nodejs.org/)
- [Freighter Wallet](https://www.freighter.app/)

### 1. Build & test contracts
```bash
make build-contracts
make test            # 17 passing tests
```

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env.local   # contract addresses are pre-filled for the existing testnet deployment
npm run dev
```

### 3. (Optional) Deploy your own contracts
Requires funded testnet keys:
```bash
STELLAR_ISSUER_SECRET=S... STELLAR_DISTRIBUTOR_SECRET=S... node scripts/deploy.js
```
The script funds accounts via Friendbot, deploys the SAC + pool + router, initializes them, and writes real addresses/tx hashes to `deployments/testnet.json`.

### 4. Deploy the frontend to Cloudflare Pages
The frontend is a **fully static export** (no server runtime — all chain reads happen client-side against public RPC/Horizon), so it deploys as static assets.

```bash
cd frontend
npm run build      # output: 'export' → produces frontend/out/
```

**Cloudflare Pages settings** (Dashboard → Workers & Pages → Create → Pages → Connect to Git → `love010y/vaultcast`):

| Setting | Value |
| :--- | :--- |
| Production branch | `main` |
| Framework preset | `Next.js (Static HTML Export)` |
| Build command | `cd frontend && npm install && npm run build` |
| Build output directory | `frontend/out` |

The contract addresses are baked into [`lib/stellarReads.ts`](frontend/lib/stellarReads.ts) as defaults, so it works with no env config. To override, add `NEXT_PUBLIC_POOL_CONTRACT_ADDRESS`, `NEXT_PUBLIC_TOKEN_CONTRACT_ADDRESS`, `NEXT_PUBLIC_VCT_ISSUER`, `NEXT_PUBLIC_SOROBAN_RPC_URL`, and `NEXT_PUBLIC_HORIZON_URL` in the Pages **Environment variables** (Production) before building.

CLI alternative:
```bash
cd frontend && npm run build
npx wrangler pages deploy out --project-name vaultcast
```

---

## 🧪 Testing

**Contracts** — 17 passing tests (`make test`):
```
vaultcast-matrix   : 6 passed  (add/remove liquidity, swap output, get_price, swap event, inter-contract call)
vaultcast-token  : 8 passed  (mint, burn, transfer fee, auth, events, ...)
vaultcast-router : 3 passed  (batch_operation, get_contracts, zero-amount panic)
```

**Frontend** — Vitest (`cd frontend && npm test`): 7 passing tests for the AMM quote math in `lib/amm.ts`, including a case asserted against the on-chain `test_swap_output` result (in=100 → out=91).

Both run in CI on every push (`.github/workflows/ci.yml`).

---

## ⚖️ License

Distributed under the MIT License.

<div align="center"><br/>Built on Stellar 🌌</div>
