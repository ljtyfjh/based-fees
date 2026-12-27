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
# Estimate a transaction fee
npx based-fees estimate \
  --gas-preset ethTransfer \
  --base-fee 1 \
  --l1-base-fee 20

# Suggest a maxFeePerGas with 12% base fee headroom
npx based-fees suggest --base-fee 1 --priority-fee 0.001
# maxFeePerGas : 1.121 gwei (1121000000 wei)

# Compare 6% / 12% / 24% headroom tiers
npx based-fees suggest --base-fee 1 --tiers
# margin  maxFeePerGas
# 6.00%   1.06 gwei (1060000000 wei)
# 12.00%  1.12 gwei (1120000000 wei)
# 24.00%  1.24 gwei (1240000000 wei)

# Compare the same transaction at 0 / 10 / 20 gwei L1 base fee
npx based-fees compare --gas-preset ethTransfer --base-fee 1 --l1-base-fees 0,10,20
# l1BaseFee  l1DataFee    total
# 0          0           0.000021 ETH
# 10         0.00000128592 0.00002228592 ETH
# 20         0.00000257184 0.00002357184 ETH

# Convert between units
npx based-fees units gwei 1.5
# wei   : 1500000000
# gwei  : 1.5
# ether : 0.0000000015

# Validate a gas limit against the expected usage
npx based-fees estimate --gas-used 21000 --base-fee 1 --l1-base-fee 20 --gas-limit 20000
# gas limit        : 20000 gas — gas-limit-below-usage; suggested 23100 gas

# Also check the limit against a chain ceiling
npx based-fees estimate --gas-used 21000 --base-fee 1 --l1-base-fee 20 \
  --gas-limit 40000000 --block-gas-limit 30000000
# gas limit        : 40000000 gas — gas-limit-above-block-limit; suggested 23100 gas
```

`--erc20-transfer <to> --amount <n>` (or `--erc20-approve <spender> --amount <n>`)
builds the calldata for you, so fee estimates reflect a real call:

```bash
npx based-fees estimate --gas-preset ethTransfer --base-fee 1 --l1-base-fee 20 \
  --erc20-transfer 0x1111111111111111111111111111111111111111 --amount 1000
```

`parseUnits('1.5', 6)` and `formatUnits(1_500_000n, 6)` expose the same decimal math at
any precision, so you are not limited to gwei and ether.

`--gas-preset` accepts `ethTransfer`, `erc20Transfer`, `erc20Approve`, `swap` and
`nftMint`; use `--gas-used <n>` for an exact number instead.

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

Flags: `--gas-used`, `--gas-preset`, `--base-fee`, `--priority-fee`, `--l1-base-fee`,
`--calldata`, `--erc20-transfer`, `--erc20-approve`, `--amount`, `--overhead`,
`--scalar`, `--json`. Run with `--help` for the full list, `--version` for the version.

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

## ERC-20 calldata

Dependency-free encoders for the ERC-20 methods you usually need, so you can
estimate fees for a real call instead of an empty data field:

```ts
import { erc20Transfer, erc20Approve, encodeUint256 } from 'based-fees';

erc20Transfer('0x1111111111111111111111111111111111111111', 1_000n);
// 0xa9059cbb + padded address + padded amount

erc20Approve('0x2222222222222222222222222222222222222222', 0n);
encodeUint256(1n); // 0x...0001 as a 32-byte word
```

Available: `erc20Transfer`, `erc20TransferFrom`, `erc20Approve`, `erc20BalanceOf`,
`erc20Allowance`, plus the raw `encodeUint256` / `encodeAddress` helpers and the
`ERC20_SELECTORS` table. The matching decoders validate selectors and exact calldata
lengths, so truncated or trailing input is rejected instead of silently decoded.

Inspect calldata directly, including its byte and gas statistics:

```bash
npx based-fees inspect 0xa9059cbb000000000000000000000000111111111111111111111111111111111111111100000000000000000000000000000000000000000000000000000000000003e8
npx based-fees inspect 0xa9059cbb000000000000000000000000111111111111111111111111111111111111111100000000000000000000000000000000000000000000000000000000000003e8 --json
```

For multisend preparation, `summarizeErc20Batch` returns every encoded call plus the
total token amount, calldata bytes and calldata gas.

```ts
import { decodeErc20Call, summarizeErc20Batch } from 'based-fees';

decodeErc20Call(erc20Transfer('0x1111111111111111111111111111111111111111', 1_000n));
// { type: 'transfer', to: '0x1111…1111', amount: 1000n }

summarizeErc20Batch([{ to: '0x1111111111111111111111111111111111111111', amount: 1_000n }]).count;
// 1
```

Guard against the classic infinite-approval footgun:

```ts
import { isUnlimitedApproval, MAX_UINT256 } from 'based-fees';

isUnlimitedApproval(MAX_UINT256);  // true
isUnlimitedApproval(1_000n);       // false
```

Anything at or above `2^255` counts as unlimited, matching what wallets and block
explorers flag.

Assess the complete allowance transition before signing. This catches unlimited
approvals, tokens that require a zero-allowance reset, and permission increases:

```ts
import { assessErc20Approval } from 'based-fees';

const assessment = assessErc20Approval({
  currentAllowance: 10n,
  nextAllowance: 20n,
  resetRequired: true,
});

assessment.safe;        // false
assessment.findings;    // reset-required and allowance-increase
```

The same check is available from the CLI, including JSON output for automation:

```bash
npx based-fees approve-check --current 0 --next 1000
npx based-fees approve-check --current 10 --next 20 --reset-required --json
```

## Certificate of scope

Only the pre-Ecotone L1 data fee formula and these five ERC-20 encoders are
implemented. Anything else (blob-based fees, arbitrary ABI encoding) is out of
scope on purpose.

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

## Network presets, JSON input and spreadsheet output

Use canonical Base network metadata, or validate your own OP Stack chain definition:

```ts
import { BASE_MAINNET, defineChainPreset, resolveChainPreset } from 'based-fees';

resolveChainPreset('base').chainId;   // 8453
resolveChainPreset(84532).shortName;  // 'base-sepolia'
defineChainPreset({ ...BASE_MAINNET, chainId: 10, shortName: 'op' });
```

The CLI accepts a validated JSON configuration from a file or stdin. Bigint values
are decimal strings in JSON, so precision is never lost:

```bash
npx based-fees estimate --config ./estimate.json
cat estimate.json | npx based-fees estimate --config - --json
npx based-fees estimate --gas-used 21000 --base-fee 1 --l1-base-fee 20 --json --compact
npx based-fees compare --gas-used 21000 --base-fee 1 --l1-base-fees 0,10,20 --csv
npx based-fees suggest --base-fee 1 --tiers --csv
```

Pass `--eth-price 3000` to include a fiat quote, or `--fiat-code EUR` with it to
change the display code. Usage errors exit with code 2; runtime errors exit with 1.

## Transaction plans and budget allocation

Build a gas limit, fee cap, current estimate and recommended reserve in one call:

```ts
import { allocateBudget, createTransactionPlan, rankTransactionPlans } from 'based-fees';

const plan = createTransactionPlan({
  gasUsed: 21_000n,
  baseFeePerGas: 1_000_000_000n,
  maxPriorityFeePerGas: 0n,
  l1BaseFee: 20_000_000_000n,
  calldata: '0x',
  balance: 100_000_000_000_000n,
});

plan.gasLimit;            // 23100n (10% headroom)
plan.maxFeePerGas;        // 1120000000n (12% headroom)
plan.recommendedReserve;  // includes the current L1 data fee
plan.affordable;          // true

rankTransactionPlans([plan]);
allocateBudget({ budget: 100n, weights: [1n, 1n, 1n] }); // [34n, 33n, 33n]
```

The CLI exposes the same planning flow, with optional balance and transferred value:

```bash
npx based-fees plan --gas-used 21000 --base-fee 1 --l1-base-fee 20 --balance 100000000000000
npx based-fees plan --gas-used 21000 --base-fee 1 --l1-base-fee 20 --json
```

## Examples

Runnable scripts live in `examples/`:

```bash
npm run build
node examples/estimate.mjs
```

It prices a real ERC-20 transfer, so you can see the calldata, both fee parts and
the total in one place.

## Affordability and calldata inspection

Before submitting, check the worst case cost against the balance and identify which
function the calldata targets:

```ts
import { checkAffordability, functionSelector, maxTransactionCost } from 'based-fees';

checkAffordability({ balance: 1_000_000_000_000n, gasUsed: 21_000n, maxFeePerGas: 1_000_000_000n });
// { maxCost: 21000000000000n, affordable: false, shortfall: 20000000000000n }

maxTransactionCost({ gasUsed: 21_000n, maxFeePerGas: 1_000_000_000n, value: 10n });
// 21000000000010n

functionSelector('0xa9059cbb0000'); // '0xa9059cbb'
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
| `compareL1BaseFees(params, fees)` | Prices one transaction across several L1 base fees |
| `checkAffordability(params)` | Worst case cost vs. balance, with shortfall |
| `maxAffordableGas(params)` | Largest gas amount a balance can cover |
| `computeCappedL2ExecutionFee(params)` | Execution fee with the EIP-1559 cap applied |
| `computeReceiptFee(params)` | Actual cost from receipt gas and price |
| `reconcileFeeAllowance(params)` | Reserved vs. actual transaction cost |
| `compareL2BaseFees(params, fees)` | Prices one transaction across L2 base fees |
| `functionSelector(calldata)` | Extracts the 4-byte selector |
| `calldataStats(data)` | Byte counts and calldata gas |
| `joinHex(...parts)` | Concatenates hex fragments |
| `resolveChainPreset(idOrName)` | Resolves Base mainnet and Sepolia metadata |
| `parseEstimateConfig(json)` | Parses validated estimate JSON |
| `createFeeReport(params)` | Builds a JSON-safe report with explicit units |
| `quoteNativeTokenInFiat(params)` | Converts wei to fiat with integer math |
| `fiatBudgetToWei(params)` | Rounds a fiat budget up to whole wei |
| `parseUnits(value, d)` / `formatUnits(n, d)` | Decimal math at any precision |
| `suggestMaxFeePerGas(params)` | Suggests a `maxFeePerGas` with a base fee margin |
| `suggestMaxFeePerGasTiers(params)` | Suggests several margins at once |
| `isUnlimitedApproval(amount)` | Flags `2^255`+ ERC-20 allowances |
| `assessErc20Approval(params)` | Assesses unlimited, reset-required and increased allowances |
| `normalizeHex(value)` / `isHex(value)` | Validate and normalize hex input |
| `gasPreset(name)` | Gas usage estimate for a common transaction |
| `validateGasLimit(params)` / `suggestedGasLimit(n)` | Gas limit validation and headroom |
| `decodeAddress(word)` / `decodeUint256(word)` | Decode 32-byte ABI words |
| `erc20Transfer` / `erc20Approve` / … | ERC-20 calldata encoders |
| `encodeUint256` / `encodeAddress` | Raw ABI word encoders |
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
