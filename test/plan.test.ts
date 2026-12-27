import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createTransactionPlan } from '../src/plan';

const BASE = {
  gasUsed: 21_000n,
  baseFeePerGas: 1_000_000_000n,
  maxPriorityFeePerGas: 0n,
  l1BaseFee: 20_000_000_000n,
  calldata: '0x',
};

describe('createTransactionPlan', () => {
  it('combines gas headroom, fee headroom and the current estimate', () => {
    const plan = createTransactionPlan(BASE);
    assert.equal(plan.gasLimit, 23_100n);
    assert.equal(plan.maxFeePerGas, 1_120_000_000n);
    assert.equal(plan.estimatedTotal, 23_571_840_000_000n);
    assert.equal(plan.recommendedReserve, 23_100n * 1_120_000_000n + 2_571_840_000_000n);
    assert.equal('affordable' in plan, false);
  });

  it('checks a balance against the reserve', () => {
    const sufficient = createTransactionPlan({ ...BASE, balance: 10n ** 18n });
    assert.equal(sufficient.affordable, true);
    const insufficient = createTransactionPlan({ ...BASE, balance: 0n });
    assert.equal(insufficient.affordable, false);
    assert.equal(insufficient.shortfall, insufficient.recommendedReserve);
  });

  it('includes the transferred value in the reserve', () => {
    const plan = createTransactionPlan({ ...BASE, value: 123n });
    assert.equal(plan.recommendedReserve, createTransactionPlan(BASE).recommendedReserve + 123n);
  });

  it('honours custom margins', () => {
    const plan = createTransactionPlan({ ...BASE, gasMarginBps: 0n, baseFeeMarginBps: 0n });
    assert.equal(plan.gasLimit, 21_000n);
    assert.equal(plan.maxFeePerGas, 1_000_000_000n);
  });
});
