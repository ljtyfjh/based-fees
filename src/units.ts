const WEI_PER_GWEI = 1_000_000_000n;
const WEI_PER_ETHER = 1_000_000_000_000_000_000n;

/** Maximum precision accepted by the decimal helpers (uint256 is 78 digits). */
export const MAX_UNIT_DECIMALS = 76;

function assertDecimals(decimals: number): void {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > MAX_UNIT_DECIMALS) {
    throw new RangeError(`decimals must be an integer between 0 and ${MAX_UNIT_DECIMALS}`);
  }
}

/** Parse a decimal string with the given precision into an integer value. */
export function parseUnits(value: string, decimals: number): bigint {
  assertDecimals(decimals);
  const trimmed = value.trim();
  if (!/^\d*(\.\d*)?$/.test(trimmed) || trimmed === '' || trimmed === '.') {
    throw new RangeError(`invalid decimal value: ${JSON.stringify(value)}`);
  }
  const [whole = '0', fraction = ''] = trimmed.split('.');
  if (fraction.length > decimals) {
    throw new RangeError(`value supports at most ${decimals} decimals, got ${fraction.length}`);
  }
  const padded = fraction.padEnd(decimals, '0');
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(padded === '' ? '0' : padded);
}

/** Format an integer value with the given precision, trimming trailing zeros. */
export function formatUnits(value: bigint, decimals: number, maxFractionDigits = decimals): string {
  assertDecimals(decimals);
  if (value < 0n) throw new RangeError('value must be non-negative');
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const fraction = (value % base).toString().padStart(decimals, '0');
  const limited = fraction.slice(0, Math.max(0, Math.min(maxFractionDigits, decimals))).replace(/0+$/, '');
  return limited === '' ? whole.toString() : `${whole.toString()}.${limited}`;
}

/** Parse a decimal gwei string into wei. */
export function parseGwei(value: string): bigint {
  return parseUnits(value, 9);
}

/** Format wei as a gwei string, trimming trailing zeros. */
export function formatGwei(wei: bigint, maxFractionDigits = 9): string {
  return formatUnits(wei, 9, maxFractionDigits);
}

/** Parse a decimal ether string into wei. */
export function parseEther(value: string): bigint {
  return parseUnits(value, 18);
}

/** Format wei as an ether string, trimming trailing zeros. */
export function formatEther(wei: bigint, maxFractionDigits = 18): string {
  return formatUnits(wei, 18, maxFractionDigits);
}

/** Convert wei to gwei using integer division (truncating). */
export function weiToGwei(wei: bigint): bigint {
  return wei / WEI_PER_GWEI;
}

/** Convert gwei to wei. */
export function gweiToWei(gwei: bigint): bigint {
  return gwei * WEI_PER_GWEI;
}

/** Convert wei to ether using integer division (truncating). */
export function weiToEther(wei: bigint): bigint {
  return wei / WEI_PER_ETHER;
}

/** Basis points denominator: 10_000 bps == 100%. */
export const BPS_DENOMINATOR = 10_000n;

export interface BpsSplit {
  /** The requested portion of the amount. */
  share: bigint;
  /** amount - share, so the two parts always add back up exactly. */
  remainder: bigint;
}

/**
 * Split an amount by basis points, keeping wei-level precision exact.
 *
 * The share is truncated, so `share + remainder === amount` always holds and no
 * wei is created or lost.
 */
export function splitByBps(amount: bigint, bps: bigint): BpsSplit {
  if (amount < 0n) throw new RangeError('amount must be non-negative');
  if (bps < 0n || bps > BPS_DENOMINATOR) throw new RangeError('bps must be between 0 and 10000');
  const share = (amount * bps) / BPS_DENOMINATOR;
  return { share, remainder: amount - share };
}

/** Format units with grouped integer digits for human-readable dashboards. */
export function formatGroupedUnits(
  value: bigint,
  decimals: number,
  maxFractionDigits = decimals,
  separator = ',',
): string {
  if (separator.length !== 1 || /[0-9.]/.test(separator)) {
    throw new RangeError('separator must be one non-digit, non-period character');
  }
  const formatted = formatUnits(value, decimals, maxFractionDigits);
  const [whole, fraction] = formatted.split('.');
  const grouped = (whole ?? '0').replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}
