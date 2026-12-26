import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { validateFeeCaps } from '../src/fees';

describe('validateFeeCaps', () => {
  it('accepts sane caps', () => {
    const result = validateFeeCaps({
      maxFeePerGas: 2_000_000_000n,
      maxPriorityFeePerGas: 100_000_000n,
      baseFeePerGas: 1_000_000_000n,
    });
    assert.equal(result.ok, true);
    assert.deepEqual(result.issues, []);
    assert.equal(result.effectiveGasPrice, 1_100_000_000n);
    assert.equal(result.clampedGasPrice, 1_100_000_000n);
  });

  it('flags a priority fee above the absolute cap', () => {
    const result = validateFeeCaps({
      maxFeePerGas: 1_000_000_000n,
      maxPriorityFeePerGas: 2_000_000_000n,
      baseFeePerGas: 500_000_000n,
    });
    assert.equal(result.ok, false);
    assert.deepEqual(result.issues, ['priority-fee-exceeds-max-fee']);
    assert.equal(result.clampedGasPrice, 1_000_000_000n);
  });

  it('flags a max fee below the base fee', () => {
    const result = validateFeeCaps({
      maxFeePerGas: 400_000_000n,
      maxPriorityFeePerGas: 0n,
      baseFeePerGas: 1_000_000_000n,
    });
    assert.equal(result.ok, false);
    assert.deepEqual(result.issues, ['max-fee-below-base-fee']);
    assert.equal(result.clampedGasPrice, 400_000_000n);
  });

  it('reports every issue at once', () => {
    const result = validateFeeCaps({
      maxFeePerGas: 100n,
      maxPriorityFeePerGas: 200n,
      baseFeePerGas: 300n,
    });
    assert.deepEqual(result.issues, ['priority-fee-exceeds-max-fee', 'max-fee-below-base-fee']);
  });

  it('clamps the price the sender can actually pay', () => {
    const result = validateFeeCaps({
      maxFeePerGas: 120n,
      maxPriorityFeePerGas: 50n,
      baseFeePerGas: 100n,
    });
    assert.equal(result.effectiveGasPrice, 150n);
    assert.equal(result.clampedGasPrice, 120n);
  });

  it('rejects negative inputs', () => {
    assert.throws(
      () => validateFeeCaps({ maxFeePerGas: -1n, maxPriorityFeePerGas: 0n, baseFeePerGas: 0n }),
      RangeError,
    );
  });
});
