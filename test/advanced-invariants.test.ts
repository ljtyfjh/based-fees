import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { maxAffordableGas } from '../src/budget';
import { computeCappedL2ExecutionFee } from '../src/fees';
import { computeReceiptFee } from '../src/receipt';

function randomSequence(seed: bigint): () => bigint {
  let state = seed;
  return () => {
    state = (state * 6_364_136_223_846_793_005n + 1n) & ((1n << 64n) - 1n);
    return state;
  };
}

describe('advanced fee invariants', () => {
  it('never exceeds an affordable balance and cannot fit one more gas unit', () => {
    const random = randomSequence(91n);
    for (let i = 0; i < 200; i += 1) {
      const balance = random() % 10_000_000n;
      const gasPrice = (random() % 1_000n) + 1n;
      const value = random() % 1_000n;
      const l1Fee = random() % 1_000n;
      const gas = maxAffordableGas({ balance, gasPrice, value, l1Fee });
      const fixed = value + l1Fee;
      assert.ok(gas * gasPrice + fixed <= balance);
      if (balance > fixed) assert.ok((gas + 1n) * gasPrice + fixed > balance);
    }
  });

  it('never charges more than the fee cap', () => {
    const random = randomSequence(17n);
    for (let i = 0; i < 100; i += 1) {
      const gasUsed = random() % 100_000n;
      const baseFeePerGas = random() % 1_000n;
      const maxPriorityFeePerGas = random() % 100n;
      const maxFeePerGas = random() % 1_200n;
      const result = computeCappedL2ExecutionFee({ gasUsed, baseFeePerGas, maxPriorityFeePerGas, maxFeePerGas });
      assert.ok(result.gasPrice <= maxFeePerGas);
      assert.equal(result.l2ExecutionFee, gasUsed * result.gasPrice);
    }
  });

  it('receipt totals conserve their two components', () => {
    const random = randomSequence(43n);
    for (let i = 0; i < 100; i += 1) {
      const gasUsed = random() % 1_000_000n;
      const effectiveGasPrice = random() % 1_000_000_000n;
      const l1Fee = random() % 1_000_000n;
      const receipt = computeReceiptFee({ gasUsed, effectiveGasPrice, l1Fee });
      assert.equal(receipt.total, receipt.l2ExecutionFee + receipt.l1Fee);
    }
  });
});
