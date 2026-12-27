export interface NativeCurrency {
  name: string;
  symbol: string;
  decimals: number;
}

export interface ChainPreset {
  chainId: number;
  name: string;
  shortName: string;
  nativeCurrency: NativeCurrency;
  /** Public HTTP endpoint supplied by the chain, suitable for basic read calls. */
  rpcUrl: string;
  blockExplorerUrl: string;
}

/** Base mainnet metadata (chain ID 8453). */
export const BASE_MAINNET: ChainPreset = Object.freeze({
  chainId: 8453,
  name: 'Base',
  shortName: 'base',
  nativeCurrency: Object.freeze({ name: 'Ether', symbol: 'ETH', decimals: 18 }),
  rpcUrl: 'https://mainnet.base.org',
  blockExplorerUrl: 'https://basescan.org',
});

/** Base Sepolia metadata (chain ID 84532). */
export const BASE_SEPOLIA: ChainPreset = Object.freeze({
  chainId: 84532,
  name: 'Base Sepolia',
  shortName: 'base-sepolia',
  nativeCurrency: Object.freeze({ name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 }),
  rpcUrl: 'https://sepolia.base.org',
  blockExplorerUrl: 'https://sepolia.basescan.org',
});

export const CHAIN_PRESETS = Object.freeze([BASE_MAINNET, BASE_SEPOLIA] as const);

/** Resolve a chain by preset object, chain ID, full name or short name. */
export function resolveChainPreset(identifier: ChainPreset | number | string): ChainPreset {
  if (typeof identifier === 'object') return identifier;
  const normalized = String(identifier).trim().toLowerCase();
  const match = CHAIN_PRESETS.find(
    (chain) =>
      String(chain.chainId) === normalized ||
      chain.shortName.toLowerCase() === normalized ||
      chain.name.toLowerCase() === normalized,
  );
  if (!match) {
    throw new RangeError(`unknown chain ${JSON.stringify(identifier)}; known: ${chainPresetNames().join(', ')}`);
  }
  return match;
}

/** Short names accepted by `resolveChainPreset`. */
export function chainPresetNames(): string[] {
  return CHAIN_PRESETS.map((chain) => chain.shortName);
}

function assertHttpsUrl(value: string, label: string): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new RangeError(`${label} must be a valid URL`);
  }
  if (url.protocol !== 'https:') throw new RangeError(`${label} must use HTTPS`);
}

/** Validate and freeze a custom chain definition for use with the resolver. */
export function defineChainPreset(preset: ChainPreset): ChainPreset {
  if (!Number.isSafeInteger(preset.chainId) || preset.chainId <= 0) {
    throw new RangeError('chainId must be a positive safe integer');
  }
  for (const [label, value] of [['name', preset.name], ['shortName', preset.shortName]] as const) {
    if (value.trim() === '') throw new RangeError(`${label} cannot be empty`);
  }
  if (preset.nativeCurrency.name.trim() === '' || preset.nativeCurrency.symbol.trim() === '') {
    throw new RangeError('native currency name and symbol cannot be empty');
  }
  const decimals = preset.nativeCurrency.decimals;
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 76) {
    throw new RangeError('native currency decimals must be an integer between 0 and 76');
  }
  assertHttpsUrl(preset.rpcUrl, 'rpcUrl');
  assertHttpsUrl(preset.blockExplorerUrl, 'blockExplorerUrl');
  return Object.freeze({
    ...preset,
    name: preset.name.trim(),
    shortName: preset.shortName.trim(),
    nativeCurrency: Object.freeze({ ...preset.nativeCurrency }),
  });
}
