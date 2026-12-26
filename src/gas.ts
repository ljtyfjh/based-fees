/**
 * Typical gas usage for common transactions on Base.
 *
 * These are rough planning numbers, not guarantees: real usage depends on
 * storage state, calldata size and contract implementation.
 */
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
