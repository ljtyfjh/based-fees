import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { allocateBudget } from '../src/allocation';

describe('allocateBudget', () => {
  it('distributes every unit using largest remainders', () => {
    assert.deepEqual(allocateBudget({ budget: 100n, weights: [1n, 1n, 1n] }), [34n, 33n, 33n]);
    assert.deepEqual(allocateBudget({ budget: 10n, weights: [1n, 2n, 3n] }), [2n, 3n, 5n]);
  });

  it('handles zero weights and a zero budget', () => {
    assert.deepEqual(allocateBudget({ budget: 5n, weights: [0n, 1n] }), [0n, 5n]);
    assert.deepEqual(allocateBudget({ budget: 0n, weights: [0n, 0n] }), [0n, 0n]);
    assert.deepEqual(allocateBudget({ budget: 0n, weights: [] }), []);
  });

  it('is deterministic when remainders tie', () => {
    const first = allocateBudget({ budget: 2n, weights: [1n, 1n, 1n] });
    const second = allocateBudget({ budget: 2n, weights: [1n, 1n, 1n] });
    assert.deepEqual(first, [1n, 1n, 0n]);
    assert.deepEqual(first, second);
  });

  it('rejects an unallocatable budget and negative inputs', () => {
    assert.throws(() => allocateBudget({ budget: 1n, weights: [] }), RangeError);
    assert.throws(() => allocateBudget({ budget: 1n, weights: [0n] }), RangeError);
    assert.throws(() => allocateBudget({ budget: -1n, weights: [1n] }), RangeError);
    assert.throws(() => allocateBudget({ budget: 1n, weights: [-1n] }), RangeError);
  });
});
