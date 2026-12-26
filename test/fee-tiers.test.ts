import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEFAULT_FEE_TIER_MARGINS_BPS, suggestMaxFeePerGas, suggestMaxFeePerGasTiers } from '../src/fees';

describe('suggestMaxFeePerGasTiers', () => {
  it('uses the 6% / 12% / 24% defaults', () => {
    assert.deepEqual([...DEFAULT_FEE_TIER_MARGINS_BPS], [600n, 1200n, 2400n]);
    const tiers = suggestMaxFeePerGasTiers({ baseFeePerGas: 1_000_000_000n, maxPriorityFeePerGas: 0n });
    assert.deepEqual(
      tiers.map((tier) => [tier.marginBps, tier.maxFeePerGas]),
      [
        [600n, 1_060_000_000n],
        [1200n, 1_120_000_000n],
        [2400n, 1_240_000_000n],
      ],
    );
  });

  it('adds the priority fee on top of every tier', () => {
    const tiers = suggestMaxFeePerGasTiers({
      baseFeePerGas: 1_000_000_000n,
      maxPriorityFeePerGas: 1_000_000n,
      marginsBps: [0n],
    });
    assert.deepEqual(tiers, [{ marginBps: 0n, maxFeePerGas: 1_001_000_000n }]);
  });

  it('matches the single-margin helper', () => {
    const params = { baseFeePerGas: 7_000_000_000n, maxPriorityFeePerGas: 2_000_000n };
    for (const tier of suggestMaxFeePerGasTiers({ ...params, marginsBps: [300n, 900n] })) {
      assert.equal(tier.maxFeePerGas, suggestMaxFeePerGas({ ...params, baseFeeMarginBps: tier.marginBps }));
    }
  });

  it('rejects an out of range margin', () => {
    assert.throws(
      () => suggestMaxFeePerGasTiers({ baseFeePerGas: 1n, maxPriorityFeePerGas: 0n, marginsBps: [10_001n] }),
      RangeError,
    );
  });
});
