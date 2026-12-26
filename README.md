# based-fees

Fee math for Base (OP Stack) L2 transactions — **zero runtime dependencies**, pure
`bigint` arithmetic.

Base charges a transaction twice:

1. **L2 execution fee** — paid for running the transaction on Base.
2. **L1 data fee** — paid for publishing the transaction data to Ethereum.

`based-fees` computes both so you can show an accurate estimate before sending a
transaction, and audit an existing receipt.

## Install

```bash
npm install based-fees
```

## Usage

```ts
import { computeFeeBreakdown, formatGwei, formatEther } from 'based-fees';

const breakdown = computeFeeBreakdown({
  gasUsed: 21_000n,
  baseFeePerGas: 1_000_000_000n,      // 1 gwei
  maxPriorityFeePerGas: 0n,
  calldata: '0x0000ff',               // hex string or Uint8Array
  l1BaseFee: 20_000_000_000n,         // 20 gwei
});

breakdown.calldataGas;      // 24n
breakdown.l2ExecutionFee;   // 21000000000000n
breakdown.l1DataFee;        // 2900160000000n
breakdown.total;            // 23900160000000n

formatEther(breakdown.total); // '0.00002390016'
```

### Low level helpers

```ts
import { calldataGas, computeL1DataFee, computeL2ExecutionFee, parseGwei } from 'based-fees';

calldataGas('0x0000ff');                 // 24n  (2 zero bytes * 4 + 1 non-zero byte * 16)

computeL2ExecutionFee({
  gasUsed: 21_000n,
  baseFeePerGas: parseGwei('1'),
  maxPriorityFeePerGas: parseGwei('0.001'),
});                                       // 21_021_000_000_000n

computeL1DataFee({ calldataGas: 1_000n, l1BaseFee: parseGwei('20') }); // 16_251_840_000_000n
```

## CLI

```bash
npx based-fees estimate \
  --gas-used 21000 \
  --base-fee 1 \
  --priority-fee 0.001 \
  --l1-base-fee 20 \
  --calldata 0x0000ff
```

```
calldata gas     : 24 gas
L2 execution fee : 0.000021 ETH
L1 data fee      : 0.00000290016 ETH
total            : 0.00002390016 ETH
total (gwei)     : 23900.16 gwei
```

Flags: `--gas-used`, `--base-fee`, `--priority-fee`, `--l1-base-fee`, `--calldata`,
`--overhead`, `--scalar`, `--json`. Run with `--help` for the full list.

Add `--json` to get machine readable output:

```bash
npx based-fees estimate --gas-used 21000 --base-fee 1 --l1-base-fee 20 --json
```

```json
{
  "calldataGas": "0",
  "l2ExecutionFeeWei": "21000000000000",
  "l1DataFeeWei": "2571840000000",
  "totalWei": "23571840000000",
  "totalEth": "0.00002357184"
}
```

## Gas presets

Planning numbers for common transactions, so callers do not have to hardcode them:

```ts
import { gasPreset, gasPresetNames } from 'based-fees';

gasPreset('ethTransfer').gasUsed;   // 21000n
gasPreset('erc20Transfer').gasUsed; // 51000n
gasPresetNames();                   // ['ethTransfer', 'erc20Transfer', ...]
```

Presets cover `ethTransfer`, `erc20Transfer`, `erc20Approve`, `swap` and `nftMint`.
They are estimates — real usage depends on storage state and calldata size.

## Fee cap validation

Before broadcasting, check that the sender's EIP-1559 caps can actually be paid:

```ts
import { suggestMaxFeePerGas, validateFeeCaps } from 'based-fees';

// Suggest a cap that survives a base fee spike (default margin: 12%)
const maxFeePerGas = suggestMaxFeePerGas({
  baseFeePerGas: 1_000_000_000n,
  maxPriorityFeePerGas: 1_000_000n,
}); // 1_121_000_000n

const validation = validateFeeCaps({
  maxFeePerGas: 120n,
  maxPriorityFeePerGas: 50n,
  baseFeePerGas: 100n,
});

validation.ok;                 // true
validation.effectiveGasPrice;  // 150n
validation.clampedGasPrice;    // 120n  (never above maxFeePerGas)

validateFeeCaps({ maxFeePerGas: 100n, maxPriorityFeePerGas: 0n, baseFeePerGas: 200n }).issues;
// ['max-fee-below-base-fee']
```

## Formulas

### L2 execution fee

```
l2ExecutionFee = gasUsed * (baseFeePerGas + maxPriorityFeePerGas)
```

### L1 data fee (OP Stack, pre-Ecotone)

```
calldataGas = zeroBytes * 4 + nonZeroBytes * 16          // EIP-2028
l1DataFee   = (calldataGas + overhead) * l1BaseFee * scalar / 1e6
```

Defaults: `overhead = 188`, `scalar = 684000`.

> **Scope:** the L1 data fee uses the pre-Ecotone scalar formula. Chains that price
> data with EIP-4844 blobs need the Ecotone formula (`blobBaseFee`), which is not
> implemented yet.

## API

| Export | Description |
| --- | --- |
| `computeFeeBreakdown(params)` | Execution fee, L1 data fee, calldata gas and total |
| `computeL2ExecutionFee(params)` | `gasUsed * (baseFee + priorityFee)` |
| `computeL1DataFee(params)` | OP Stack L1 data fee |
| `effectiveGasPrice(params)` | `baseFee + priorityFee` |
| `validateFeeCaps(params)` | Validates fee caps and clamps the payable price |
| `suggestMaxFeePerGas(params)` | Suggests a `maxFeePerGas` with a base fee margin |
| `gasPreset(name)` | Gas usage estimate for a common transaction |
| `splitByBps(amount, bps)` | Basis-point split that never loses a wei |
| `calldataGas(data)` | EIP-2028 calldata gas |
| `calldataGasBreakdown(data)` | Zero/non-zero byte counts plus gas |
| `toBytes(data)` | Normalize hex string or `Uint8Array` to bytes |
| `parseGwei` / `formatGwei` | Decimal gwei converters |
| `parseEther` / `formatEther` | Decimal ether converters |
| `gweiToWei` / `weiToGwei` / `weiToEther` | Integer unit conversions |

All monetary values are `bigint` wei. Negative inputs throw `RangeError`.

## Development

```bash
npm install
npm test     # build + node:test
```

## License

MIT
