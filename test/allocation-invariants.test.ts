import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { allocateBudget } from '../src/allocation';

function randomSequence(seed: bigint): () => bigint {
  let state = seed;
  return () => {
    state = (state * 3_555_991_753_019_734_937n + 29n) & ((1n << 62n) - 1n);
    return state;
  };
}

describe('budget allocation invariants', () => {
  it('conserves every unit and stays within one unit of the exact share', () => {
    const random = randomSequence(113n);
    for (let sample = 0; sample < 200; sample += 1) {
      const length = Number((random() % 8n) + 1n);
      const weights: bigint[] = Array.from({ length }, () => random() % 100n);
      if (weights.every((weight) => weight === 0n)) weights[0] = 1n;
      const budget = random() % 100_000n;
      const totalWeight = weights.reduce((sum, weight) => sum + weight, 0n);
      const allocations = allocateBudget({ budget, weights });
      assert.equal(allocations.reduce((sum, amount) => sum + amount, 0n), budget);
      for (let index = 0; index < weights.length; index += 1) {
        const numerator = budget * (weights[index] ?? 0n);
        const floor = numerator / totalWeight;
        const amount = allocations[index] ?? 0n;
        assert.ok(amount === floor || amount === floor + 1n);
      }
    }
  });

  it('scales exactly when all weights are equal and the budget divides evenly', () => {
    assert.deepEqual(allocateBudget({ budget: 300n, weights: [5n, 5n, 5n] }), [100n, 100n, 100n]);
  });
});
