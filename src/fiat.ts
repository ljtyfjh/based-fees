import { parseUnits } from './units';

export interface DecimalRatio {
  numerator: bigint;
  denominator: bigint;
}

/** Parse a non-negative decimal as an exact rational number. */
export function parseDecimalRatio(value: string): DecimalRatio {
  const trimmed = value.trim();
  const fractionLength = trimmed.includes('.') ? (trimmed.split('.')[1]?.length ?? 0) : 0;
  return {
    numerator: parseUnits(trimmed, fractionLength),
    denominator: 10n ** BigInt(fractionLength),
  };
}

export type RoundingMode = 'floor' | 'ceil';

export interface FiatQuoteParams {
  /** Amount of the native token, in wei. */
  amountWei: bigint;
  /** Fiat price of one whole native token, e.g. "2500.50". */
  nativeTokenPrice: string;
  /** Digits shown after the decimal point (default 2). */
  fractionDigits?: number;
  /** Rounding used for the minor units (default floor). */
  rounding?: RoundingMode;
}

export interface FiatQuote {
  /** Fiat value in its smallest displayed unit, e.g. cents. */
  minorUnits: bigint;
  formatted: string;
  fractionDigits: number;
}

function divideRounded(numerator: bigint, denominator: bigint, rounding: RoundingMode): bigint {
  const quotient = numerator / denominator;
  return rounding === 'ceil' && numerator % denominator !== 0n ? quotient + 1n : quotient;
}

/** Convert wei to fiat without using floating point arithmetic. */
export function quoteNativeTokenInFiat(params: FiatQuoteParams): FiatQuote {
  if (params.amountWei < 0n) throw new RangeError('amountWei must be non-negative');
  const fractionDigits = params.fractionDigits ?? 2;
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 18) {
    throw new RangeError('fractionDigits must be an integer between 0 and 18');
  }
  const price = parseDecimalRatio(params.nativeTokenPrice);
  const rounding = params.rounding ?? 'floor';
  const scale = 10n ** BigInt(fractionDigits);
  const numerator = params.amountWei * price.numerator * scale;
  const denominator = 10n ** 18n * price.denominator;
  const minorUnits = divideRounded(numerator, denominator, rounding);
  const scaleValue = minorUnits / scale;
  const fraction = (minorUnits % scale).toString().padStart(fractionDigits, '0');
  const formatted = fractionDigits === 0 ? scaleValue.toString() : `${scaleValue.toString()}.${fraction}`;
  return { minorUnits, formatted, fractionDigits };
}

export interface FiatBudgetParams {
  /** Fiat amount to fund, e.g. "10.00". */
  fiatAmount: string;
  /** Fiat price of one whole native token. */
  nativeTokenPrice: string;
}

/**
 * Minimum whole wei required to cover a fiat budget. The result is rounded up,
 * so integer truncation can never leave the budget underfunded.
 */
export function fiatBudgetToWei(params: FiatBudgetParams): bigint {
  const fiat = parseDecimalRatio(params.fiatAmount);
  const price = parseDecimalRatio(params.nativeTokenPrice);
  if (price.numerator === 0n) throw new RangeError('nativeTokenPrice must be positive');
  const numerator = fiat.numerator * 10n ** 18n * price.denominator;
  const denominator = fiat.denominator * price.numerator;
  return divideRounded(numerator, denominator, 'ceil');
}
