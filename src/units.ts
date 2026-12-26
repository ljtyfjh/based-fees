const WEI_PER_GWEI = 1_000_000_000n;
const WEI_PER_ETHER = 1_000_000_000_000_000_000n;

function parseDecimal(value: string, decimals: number, unitLabel: string): bigint {
  const trimmed = value.trim();
  if (!/^\d*(\.\d*)?$/.test(trimmed) || trimmed === '' || trimmed === '.') {
    throw new RangeError(`invalid ${unitLabel} value: ${JSON.stringify(value)}`);
  }
  const [whole = '0', fraction = ''] = trimmed.split('.');
  if (fraction.length > decimals) {
    throw new RangeError(`${unitLabel} supports at most ${decimals} decimals, got ${fraction.length}`);
  }
  const padded = fraction.padEnd(decimals, '0');
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(padded === '' ? '0' : padded);
}

function formatDecimal(value: bigint, decimals: number, maxFractionDigits: number): string {
  if (value < 0n) throw new RangeError('value must be non-negative');
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const fraction = (value % base).toString().padStart(decimals, '0');
  const limited = fraction.slice(0, Math.max(0, Math.min(maxFractionDigits, decimals))).replace(/0+$/, '');
  return limited === '' ? whole.toString() : `${whole.toString()}.${limited}`;
}

/** Parse a decimal gwei string into wei. */
export function parseGwei(value: string): bigint {
  return parseDecimal(value, 9, 'gwei');
}

/** Format wei as a gwei string, trimming trailing zeros. */
export function formatGwei(wei: bigint, maxFractionDigits = 9): string {
  return formatDecimal(wei, 9, maxFractionDigits);
}

/** Parse a decimal ether string into wei. */
export function parseEther(value: string): bigint {
  return parseDecimal(value, 18, 'ether');
}

/** Format wei as an ether string, trimming trailing zeros. */
export function formatEther(wei: bigint, maxFractionDigits = 18): string {
  return formatDecimal(wei, 18, maxFractionDigits);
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
