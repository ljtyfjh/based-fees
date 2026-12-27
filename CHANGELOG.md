# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-27

### Added

- Receipt fee reconciliation, affordable gas budgets and transaction planning.
- Base mainnet and Sepolia presets, custom chain validation and gas presets.
- Fiat quotes and budgets using integer-only arithmetic.
- ERC-20 batch summaries, calldata inspection and approval risk assessments.
- Conserving budget allocation and transaction plan ranking helpers.
- JSON configuration, JSON-safe reports, compact JSON and CSV CLI output.
- `inspect`, `plan` and `approve-check` CLI commands with documented exit codes.
- `calldataStats`, `joinHex` and `erc20BatchTransfer` helpers.
- `examples/estimate.mjs` runnable example.
- Executable, publication manifest and approval safety invariant tests.
- Automated prepack builds and CI package smoke checks.

## [0.1.0]

### Added

- L2 execution fee, L1 data fee and combined breakdown for OP Stack chains.
- Calldata gas accounting (4 gas per zero byte, 16 per non-zero byte).
- Unit helpers: wei/gwei/ether parsing and formatting at any precision.
- EIP-1559 fee cap validation and `maxFeePerGas` suggestions with tiers.
- ERC-20 calldata encoders and decoders, unlimited approval detection.
- Gas presets, gas limit validation and multi L1 base fee comparison.
- `based-fees` CLI with `estimate`, `suggest`, `compare` and `units` commands.
