import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { maxAffordableGas } from '../src/budget';

describe('maxAffordableGas', () => {
  it('divides the remaining balance by the gas price', () => {
    assert.equal(maxAffordableGas({ balance: 100_000n, gasPrice: 2n }), 50_000n);
  });

  it('subtracts value and the L1 fee first', () => {
    assert.equal(maxAffordableGas({ balance: 100_000n, gasPrice: 2n, value: 10_000n, l1Fee: 8_000n }), 41_000n);
  });

  it('truncates to a whole gas unit', () => {
    assert.equal(maxAffordableGas({ balance: 101n, gasPrice: 2n }), 50n);
  });

  it('returns zero when fixed costs consume the balance', () => {
    assert.equal(maxAffordableGas({ balance: 10n, gasPrice: 2n, value: 10n }), 0n);
    assert.equal(maxAffordableGas({ balance: 9n, gasPrice: 2n, value: 10n }), 0n);
  });

  it('rejects a zero gas price and negative inputs', () => {
    assert.throws(() => maxAffordableGas({ balance: 100n, gasPrice: 0n }), RangeError);
    assert.throws(() => maxAffordableGas({ balance: -1n, gasPrice: 1n }), RangeError);
  });
});
