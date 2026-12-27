import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseDecimalRatio, quoteNativeTokenInFiat } from '../src/fiat';

const ETHER = 1_000_000_000_000_000_000n;

describe('parseDecimalRatio', () => {
  it('preserves decimal values exactly', () => {
    assert.deepEqual(parseDecimalRatio('2500.50'), { numerator: 250_050n, denominator: 100n });
    assert.deepEqual(parseDecimalRatio('3'), { numerator: 3n, denominator: 1n });
  });

  it('rejects malformed values', () => {
    assert.throws(() => parseDecimalRatio('abc'), RangeError);
    assert.throws(() => parseDecimalRatio('-1'), RangeError);
  });
});

describe('quoteNativeTokenInFiat', () => {
  it('quotes whole and fractional native tokens', () => {
    assert.deepEqual(quoteNativeTokenInFiat({ amountWei: ETHER, nativeTokenPrice: '2500.50' }), {
      minorUnits: 250_050n,
      formatted: '2500.50',
      fractionDigits: 2,
    });
    assert.equal(quoteNativeTokenInFiat({ amountWei: ETHER / 2n, nativeTokenPrice: '2500.50' }).formatted, '1250.25');
  });

  it('supports floor and ceiling rounding', () => {
    const params = { amountWei: 1n, nativeTokenPrice: '1.01' };
    assert.equal(quoteNativeTokenInFiat(params).minorUnits, 0n);
    assert.equal(quoteNativeTokenInFiat({ ...params, rounding: 'ceil' }).minorUnits, 1n);
  });

  it('supports other display precisions', () => {
    assert.equal(quoteNativeTokenInFiat({ amountWei: ETHER, nativeTokenPrice: '1.2345', fractionDigits: 4 }).formatted, '1.2345');
    assert.equal(quoteNativeTokenInFiat({ amountWei: ETHER, nativeTokenPrice: '2.9', fractionDigits: 0 }).formatted, '2');
  });

  it('rejects negative amounts and invalid precision', () => {
    assert.throws(() => quoteNativeTokenInFiat({ amountWei: -1n, nativeTokenPrice: '1' }), RangeError);
    assert.throws(() => quoteNativeTokenInFiat({ amountWei: 1n, nativeTokenPrice: '1', fractionDigits: -1 }), RangeError);
  });
});
