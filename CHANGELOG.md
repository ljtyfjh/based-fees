# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `calldataStats` and `joinHex` helpers.
- `examples/estimate.mjs` runnable example.
- `units --json` output.
- `erc20BatchTransfer` for encoding several transfers at once.
- MIT `LICENSE`, `.editorconfig` and a `typecheck` script wired into CI.

## [0.1.0]

### Added

- L2 execution fee, L1 data fee and combined breakdown for OP Stack chains.
- Calldata gas accounting (4 gas per zero byte, 16 per non-zero byte).
- Unit helpers: wei/gwei/ether parsing and formatting at any precision.
- EIP-1559 fee cap validation and `maxFeePerGas` suggestions with tiers.
- ERC-20 calldata encoders and decoders, unlimited approval detection.
- Gas presets, gas limit validation and multi L1 base fee comparison.
- `based-fees` CLI with `estimate`, `suggest`, `compare` and `units` commands.
