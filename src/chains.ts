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
