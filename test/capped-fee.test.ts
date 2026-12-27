import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { computeCappedL2ExecutionFee } from '../src/fees';

describe('computeCappedL2ExecutionFee', () => {
  it('uses base fee plus tip when below the cap', () => {
    const result = computeCappedL2ExecutionFee({
      gasUsed: 21_000n,
      baseFeePerGas: 100n,
      maxPriorityFeePerGas: 2n,
      maxFeePerGas: 200n,
    });
    assert.equal(result.gasPrice, 102n);
    assert.equal(result.l2ExecutionFee, 2_142_000n);
    assert.equal(result.validation.ok, true);
  });

  it('caps the gas price at maxFeePerGas', () => {
    const result = computeCappedL2ExecutionFee({
      gasUsed: 21_000n,
      baseFeePerGas: 100n,
      maxPriorityFeePerGas: 50n,
      maxFeePerGas: 120n,
    });
    assert.equal(result.gasPrice, 120n);
    assert.equal(result.l2ExecutionFee, 2_520_000n);
  });

  it('preserves validation issues for callers', () => {
    const result = computeCappedL2ExecutionFee({
      gasUsed: 1n,
      baseFeePerGas: 100n,
      maxPriorityFeePerGas: 0n,
      maxFeePerGas: 50n,
    });
    assert.deepEqual(result.validation.issues, ['max-fee-below-base-fee']);
    assert.equal(result.l2ExecutionFee, 50n);
  });

  it('rejects negative gas', () => {
    assert.throws(
      () => computeCappedL2ExecutionFee({ gasUsed: -1n, baseFeePerGas: 0n, maxPriorityFeePerGas: 0n, maxFeePerGas: 0n }),
      RangeError,
    );
  });
});
