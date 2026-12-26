/** Gas charged by Ethereum for a zero byte of calldata (EIP-2028). */
export const ZERO_BYTE_GAS = 4n;
/** Gas charged by Ethereum for a non-zero byte of calldata (EIP-2028). */
export const NON_ZERO_BYTE_GAS = 16n;

export interface CalldataGasBreakdown {
  /** Number of bytes equal to 0x00. */
  zeroBytes: number;
  /** Number of bytes different from 0x00. */
  nonZeroBytes: number;
  /** Calldata gas: zeroBytes * 4 + nonZeroBytes * 16. */
  calldataGas: bigint;
}

/** Normalize hex string or byte array input into bytes. */
export function toBytes(data: Uint8Array | string): Uint8Array {
  if (data instanceof Uint8Array) return data;
  const raw = data.startsWith('0x') || data.startsWith('0X') ? data.slice(2) : data;
  if (!/^[0-9a-fA-F]*$/.test(raw)) {
    throw new RangeError('calldata must be a hex string');
  }
  if (raw.length % 2 !== 0) {
    throw new RangeError('calldata hex string must have an even length');
  }
  const out = new Uint8Array(raw.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(raw.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/** Count zero and non-zero bytes in calldata and derive the calldata gas. */
export function calldataGasBreakdown(data: Uint8Array | string): CalldataGasBreakdown {
  const bytes = toBytes(data);
  let zeroBytes = 0;
  for (const byte of bytes) {
    if (byte === 0) zeroBytes += 1;
  }
  const nonZeroBytes = bytes.length - zeroBytes;
  return {
    zeroBytes,
    nonZeroBytes,
    calldataGas: BigInt(zeroBytes) * ZERO_BYTE_GAS + BigInt(nonZeroBytes) * NON_ZERO_BYTE_GAS,
  };
}

/** Calldata gas for the given input (zeroBytes * 4 + nonZeroBytes * 16). */
export function calldataGas(data: Uint8Array | string): bigint {
  return calldataGasBreakdown(data).calldataGas;
}

/** True when the value is a valid, even-length hex string with an optional 0x prefix. */
export function isHex(value: string): boolean {
  const raw = value.startsWith('0x') || value.startsWith('0X') ? value.slice(2) : value;
  return /^[0-9a-fA-F]*$/.test(raw) && raw.length % 2 === 0;
}

/** Normalize hex input to lowercase, 0x-prefixed, even-length form. */
export function normalizeHex(value: string): string {
  if (!isHex(value)) {
    throw new RangeError(`invalid hex value: ${JSON.stringify(value)}`);
  }
  const raw = value.startsWith('0x') || value.startsWith('0X') ? value.slice(2) : value;
  return `0x${raw.toLowerCase()}`;
}

/** Extract the 4-byte function selector from calldata. */
export function functionSelector(data: string): string {
  const normalized = normalizeHex(data);
  if (normalized.length < 10) {
    throw new RangeError(`calldata is shorter than a 4-byte selector: ${JSON.stringify(data)}`);
  }
  return normalized.slice(0, 10);
}

export interface CalldataStats {
  /** Total number of bytes. */
  bytes: number;
  zeroBytes: number;
  nonZeroBytes: number;
  /** Calldata gas for these bytes. */
  gas: bigint;
}

/** Byte level statistics for calldata, useful when debugging a surprising fee. */
export function calldataStats(data: Uint8Array | string): CalldataStats {
  const bytes = toBytes(data);
  let zeroBytes = 0;
  for (const byte of bytes) if (byte === 0) zeroBytes += 1;
  const nonZeroBytes = bytes.length - zeroBytes;
  return {
    bytes: bytes.length,
    zeroBytes,
    nonZeroBytes,
    gas: BigInt(zeroBytes) * ZERO_BYTE_GAS + BigInt(nonZeroBytes) * NON_ZERO_BYTE_GAS,
  };
}

/** Concatenate hex fragments into a single normalized 0x-prefixed string. */
export function joinHex(...parts: string[]): string {
  const normalized = parts.map((part) => normalizeHex(part).slice(2));
  return `0x${normalized.join('')}`;
}
