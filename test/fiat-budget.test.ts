import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { fiatBudgetToWei, quoteNativeTokenInFiat } from '../src/fiat';

const ETHER = 1_000_000_000_000_000_000n;

describe('fiatBudgetToWei', () => {
  it('inverts whole and fractional token prices', () => {
    assert.equal(fiatBudgetToWei({ fiatAmount: '2500.50', nativeTokenPrice: '2500.50' }), ETHER);
    assert.equal(fiatBudgetToWei({ fiatAmount: '1250.25', nativeTokenPrice: '2500.50' }), ETHER / 2n);
  });

  it('rounds up to avoid underfunding', () => {
    const wei = fiatBudgetToWei({ fiatAmount: '0.000001', nativeTokenPrice: '3' });
    assert.equal(wei, 333_333_333_334n);
    const quoted = quoteNativeTokenInFiat({ amountWei: wei, nativeTokenPrice: '3', fractionDigits: 6 });
    assert.equal(quoted.minorUnits, 1n);
  });

  it('handles small exact budgets', () => {
    assert.equal(fiatBudgetToWei({ fiatAmount: '0.01', nativeTokenPrice: '2500' }), 4_000_000_000_000n);
    assert.equal(fiatBudgetToWei({ fiatAmount: '0', nativeTokenPrice: '2500' }), 0n);
  });

  it('rejects a zero price and negative input', () => {
    assert.throws(() => fiatBudgetToWei({ fiatAmount: '1', nativeTokenPrice: '0' }), RangeError);
    assert.throws(() => fiatBudgetToWei({ fiatAmount: '-1', nativeTokenPrice: '1' }), RangeError);
  });
});
