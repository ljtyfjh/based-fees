import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createTransactionPlan, rankTransactionPlans } from '../src/plan';

const BASE = {
  gasUsed: 21_000n,
  baseFeePerGas: 1_000_000_000n,
  maxPriorityFeePerGas: 0n,
  l1BaseFee: 20_000_000_000n,
  calldata: '0x',
};

describe('rankTransactionPlans', () => {
  it('ranks cheaper estimates first without mutating input', () => {
    const expensive = createTransactionPlan({ ...BASE, baseFeePerGas: 2_000_000_000n });
    const cheap = createTransactionPlan(BASE);
    const input = [expensive, cheap];
    const ranked = rankTransactionPlans(input);
    assert.equal(ranked[0]?.plan, cheap);
    assert.equal(ranked[0]?.originalIndex, 1);
    assert.equal(ranked[0]?.rank, 1);
    assert.equal(input[0], expensive);
  });

  it('breaks estimate ties by reserve and original order', () => {
    const lowReserve = createTransactionPlan({ ...BASE, gasMarginBps: 0n });
    const highReserve = createTransactionPlan(BASE);
    const ranked = rankTransactionPlans([highReserve, lowReserve]);
    assert.equal(ranked[0]?.plan, lowReserve);
    assert.equal(ranked[1]?.plan, highReserve);
  });

  it('handles empty input', () => {
    assert.deepEqual(rankTransactionPlans([]), []);
  });
});
