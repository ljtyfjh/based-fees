import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { reconcileFeeAllowance } from '../src/allowance';

describe('reconcileFeeAllowance', () => {
  it('measures the unused execution allowance', () => {
    const result = reconcileFeeAllowance({
      gasLimit: 30_000n,
      maxFeePerGas: 200n,
      gasUsed: 21_000n,
      effectiveGasPrice: 100n,
    });
    assert.deepEqual(result, {
      reserved: 6_000_000n,
      actual: 2_100_000n,
      unusedExecutionAllowance: 3_900_000n,
      unspent: 3_900_000n,
    });
  });

  it('includes the L1 fee in the final unspent amount', () => {
    const result = reconcileFeeAllowance({
      gasLimit: 30_000n,
      maxFeePerGas: 200n,
      gasUsed: 21_000n,
      effectiveGasPrice: 100n,
      l1Fee: 500_000n,
    });
    assert.equal(result.unusedExecutionAllowance, 3_900_000n);
    assert.equal(result.unspent, 3_400_000n);
  });

  it('rejects impossible receipt and reservation combinations', () => {
    const base = { gasLimit: 30_000n, maxFeePerGas: 200n, gasUsed: 21_000n, effectiveGasPrice: 100n };
    assert.throws(() => reconcileFeeAllowance({ ...base, gasUsed: 31_000n }), RangeError);
    assert.throws(() => reconcileFeeAllowance({ ...base, effectiveGasPrice: 201n }), RangeError);
  });
});
