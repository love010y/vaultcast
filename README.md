# 🌌 VaultCast

VaultCast is a decentralized automated market maker (AMM) built on **Stellar** using **Soroban smart contracts**. Users connect a Freighter wallet, add an VCT trustline, provide VCT + XLM liquidity, and swap between the two assets.

## Architecture

VaultCast uses real Soroban cross-contract invocation via `env.invoke_contract`:
- **vaultcast-router**: Routes trades and charges a 1% protocol fee.
- **vaultcast-matrix**: A constant-product AMM pool (`x * y = k`) that handles capital provisioning and exact-output swaps.
- **vaultcast-token**: A custom Soroban token implementation.

## Local Development

Ensure you have Rust, Cargo, and the Soroban CLI installed.

```bash
# Run tests
make test

# Build contracts to optimized WASM
make build-contracts

# Deploy to testnet
make deploy

# Run the Next.js frontend
cd frontend
npm install
npm run dev
```
