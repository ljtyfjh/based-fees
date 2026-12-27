import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { fiatBudgetToWei, quoteNativeTokenInFiat } from '../src/fiat';

function randomSequence(seed: bigint): () => bigint {
  let state = seed;
  return () => {
    state = (state * 4_870_335_738_505_958_541n + 17n) & ((1n << 63n) - 1n);
    return state;
  };
}

describe('fiat arithmetic invariants', () => {
  it('floor and ceiling differ by at most one minor unit', () => {
    const random = randomSequence(71n);
    for (let i = 0; i < 150; i += 1) {
      const amountWei = random() * 1_000_000n;
      const nativeTokenPrice = `${random() % 10_000n}.${(random() % 100n).toString().padStart(2, '0')}`;
      const base = { amountWei, nativeTokenPrice, fractionDigits: 4 };
      const floor = quoteNativeTokenInFiat({ ...base, rounding: 'floor' }).minorUnits;
      const ceil = quoteNativeTokenInFiat({ ...base, rounding: 'ceil' }).minorUnits;
      assert.ok(floor <= ceil);
      assert.ok(ceil - floor <= 1n);
    }
  });

  it('rounded-up budgets never quote below the requested amount', () => {
    const random = randomSequence(91n);
    for (let i = 0; i < 100; i += 1) {
      const nativeTokenPrice = `${(random() % 5_000n) + 1n}.00`;
      const fiatAmount = `${random() % 1_000n}.${(random() % 1_000_000n).toString().padStart(6, '0')}`;
      const amountWei = fiatBudgetToWei({ fiatAmount, nativeTokenPrice });
      const quoted = quoteNativeTokenInFiat({ amountWei, nativeTokenPrice, fractionDigits: 6, rounding: 'ceil' });
      const [whole, fraction] = fiatAmount.split('.');
      const requestedMinor = BigInt(whole ?? '0') * 1_000_000n + BigInt(fraction ?? '0');
      assert.ok(quoted.minorUnits >= requestedMinor);
    }
  });
});
