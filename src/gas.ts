/**
 * Typical gas usage for common transactions on Base.
 *
 * These are rough planning numbers, not guarantees: real usage depends on
 * storage state, calldata size and contract implementation.
 */
/** Gas usage estimates for common transactions and gas limit validation. */
import { BPS_DENOMINATOR } from './units';

export interface GasPreset {
  gasUsed: bigint;
  note: string;
}

export const GAS_PRESETS = {
  ethTransfer: { gasUsed: 21_000n, note: 'Native ETH transfer' },
  erc20Transfer: { gasUsed: 51_000n, note: 'ERC-20 transfer to an existing holder' },
  erc20Approve: { gasUsed: 46_000n, note: 'ERC-20 approve of a non-zero allowance' },
  swap: { gasUsed: 150_000n, note: 'Single-hop DEX swap' },
  nftMint: { gasUsed: 120_000n, note: 'ERC-721 mint' },
} as const satisfies Record<string, GasPreset>;

export type GasPresetName = keyof typeof GAS_PRESETS;

/** Look up a gas preset by name. */
export function gasPreset(name: GasPresetName): GasPreset {
  const preset: GasPreset | undefined = GAS_PRESETS[name];
  if (!preset) {
    throw new RangeError(`unknown gas preset: ${JSON.stringify(name)}`);
  }
  return preset;
}

/** All preset names, useful for CLI help and validation lists. */
export function gasPresetNames(): GasPresetName[] {
  return Object.keys(GAS_PRESETS) as GasPresetName[];
}

export type GasLimitIssue = 'gas-limit-below-usage' | 'gas-limit-above-block-limit';

export interface GasLimitParams {
  /** Gas the transaction is expected to consume. */
  gasUsed: bigint;
  /** Gas limit set on the transaction. */
  gasLimit: bigint;
  /** Optional ceiling for a single transaction, e.g. the current block gas limit. */
  blockGasLimit?: bigint;
}

export interface GasLimitValidation {
  ok: boolean;
  issues: GasLimitIssue[];
}

/** Validate a transaction gas limit against its expected usage (and an optional ceiling). */
export function validateGasLimit(params: GasLimitParams): GasLimitValidation {
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined && value < 0n) throw new RangeError(`${name} must be non-negative`);
  }
  const issues: GasLimitIssue[] = [];
  if (params.gasLimit < params.gasUsed) issues.push('gas-limit-below-usage');
  if (params.blockGasLimit !== undefined && params.gasLimit > params.blockGasLimit) {
    issues.push('gas-limit-above-block-limit');
  }
  return { ok: issues.length === 0, issues };
}

/** Suggest a gas limit with headroom over the expected usage (default 10%), rounded up. */
export function suggestedGasLimit(gasUsed: bigint, marginBps = 1000n): bigint {
  if (gasUsed < 0n) throw new RangeError('gasUsed must be non-negative');
  if (marginBps < 0n || marginBps > BPS_DENOMINATOR) {
    throw new RangeError('marginBps must be between 0 and 10000');
  }
  const scaled = gasUsed * (BPS_DENOMINATOR + marginBps);
  return (scaled + BPS_DENOMINATOR - 1n) / BPS_DENOMINATOR;
}
