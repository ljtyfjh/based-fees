/**
 * Minimal, dependency-free ERC-20 calldata encoding.
 *
 * Only the ABI shapes needed for ERC-20 calls are supported, so the encoder stays
 * small enough to audit by eye.
 */

/** Function selectors of the ERC-20 methods encoded here. */
export const ERC20_SELECTORS = {
  transfer: '0xa9059cbb',
  transferFrom: '0x23b872dd',
  approve: '0x095ea7b3',
  balanceOf: '0x70a08231',
  allowance: '0xdd62ed3e',
} as const;

const UINT256_MAX = (1n << 256n) - 1n;

function strip0x(value: string): string {
  return value.startsWith('0x') || value.startsWith('0X') ? value.slice(2) : value;
}

/** Encode a uint256 as a 32-byte ABI word. */
export function encodeUint256(value: bigint): string {
  if (value < 0n) throw new RangeError('uint256 cannot be negative');
  if (value > UINT256_MAX) throw new RangeError('value does not fit in uint256');
  return value.toString(16).padStart(64, '0');
}

/** Encode an address as a left-padded 32-byte ABI word. */
export function encodeAddress(address: string): string {
  const raw = strip0x(address);
  if (!/^[0-9a-fA-F]{40}$/.test(raw)) {
    throw new RangeError(`invalid address: ${JSON.stringify(address)}`);
  }
  return raw.toLowerCase().padStart(64, '0');
}

/** `transfer(address,uint256)` calldata. */
export function erc20Transfer(to: string, amount: bigint): string {
  return `${ERC20_SELECTORS.transfer}${encodeAddress(to)}${encodeUint256(amount)}`;
}

/** `transferFrom(address,address,uint256)` calldata. */
export function erc20TransferFrom(from: string, to: string, amount: bigint): string {
  return `${ERC20_SELECTORS.transferFrom}${encodeAddress(from)}${encodeAddress(to)}${encodeUint256(amount)}`;
}

/** `approve(address,uint256)` calldata. */
export function erc20Approve(spender: string, amount: bigint): string {
  return `${ERC20_SELECTORS.approve}${encodeAddress(spender)}${encodeUint256(amount)}`;
}

/** `balanceOf(address)` calldata. */
export function erc20BalanceOf(owner: string): string {
  return `${ERC20_SELECTORS.balanceOf}${encodeAddress(owner)}`;
}

/** Largest value a uint256 can hold. */
export const MAX_UINT256 = (1n << 256n) - 1n;

/**
 * Allowances at or above `2^255` are treated as unlimited. Wallets and explorers
 * use this threshold because contracts commonly grant `type(uint256).max` while a
 * few use `2^255`.
 */
export const UNLIMITED_APPROVAL_THRESHOLD = 1n << 255n;

/** True when an ERC-20 allowance should be treated as unlimited. */
export function isUnlimitedApproval(amount: bigint): boolean {
  if (amount < 0n) throw new RangeError('allowance cannot be negative');
  return amount >= UNLIMITED_APPROVAL_THRESHOLD;
}

/** `allowance(address,address)` calldata. */
export function erc20Allowance(owner: string, spender: string): string {
  return `${ERC20_SELECTORS.allowance}${encodeAddress(owner)}${encodeAddress(spender)}`;
}

function assertWord(word: string): string {
  const raw = strip0x(word);
  if (!/^[0-9a-fA-F]{64}$/.test(raw)) {
    throw new RangeError(`expected a 32-byte ABI word, got ${JSON.stringify(word)}`);
  }
  return raw.toLowerCase();
}

/** Decode a 32-byte ABI word into a uint256. */
export function decodeUint256(word: string): bigint {
  return BigInt(`0x${assertWord(word)}`);
}

/** Decode a 32-byte ABI word into a checksum-agnostic lowercase address. */
export function decodeAddress(word: string): string {
  const raw = assertWord(word);
  if (!/^0{24}[0-9a-f]{40}$/.test(raw)) {
    throw new RangeError(`word does not encode an address: ${JSON.stringify(word)}`);
  }
  return `0x${raw.slice(24)}`;
}

export interface Erc20TransferRequest {
  to: string;
  amount: bigint;
}

/** Encode several `transfer` calls at once, e.g. for a multisend batch. */
export function erc20BatchTransfer(transfers: readonly Erc20TransferRequest[]): string[] {
  return transfers.map(({ to, amount }) => erc20Transfer(to, amount));
}
