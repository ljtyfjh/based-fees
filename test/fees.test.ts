import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DEFAULT_L1_FEE_OVERHEAD,
  DEFAULT_L1_FEE_SCALAR,
  computeFeeBreakdown,
  computeL1DataFee,
  computeL2ExecutionFee,
  effectiveGasPrice,
} from '../src/fees';

describe('effectiveGasPrice', () => {
  it('adds base fee and priority fee', () => {
    assert.equal(effectiveGasPrice({ baseFeePerGas: 1_000_000_000n, maxPriorityFeePerGas: 1_000_000n }), 1_001_000_000n);
  });

  it('rejects negative inputs', () => {
    assert.throws(() => effectiveGasPrice({ baseFeePerGas: -1n, maxPriorityFeePerGas: 0n }), RangeError);
  });
});

describe('computeL2ExecutionFee', () => {
  it('multiplies gas used by the effective gas price', () => {
    const fee = computeL2ExecutionFee({
      gasUsed: 21_000n,
      baseFeePerGas: 1_000_000_000n,
      maxPriorityFeePerGas: 1_000_000n,
    });
    assert.equal(fee, 21_021_000_000_000n);
  });

  it('rejects negative gas', () => {
    assert.throws(
      () => computeL2ExecutionFee({ gasUsed: -1n, baseFeePerGas: 0n, maxPriorityFeePerGas: 0n }),
      RangeError,
    );
  });
});

describe('computeL1DataFee', () => {
  it('applies the pre-Ecotone formula with default constants', () => {
    const fee = computeL1DataFee({ calldataGas: 1_000n, l1BaseFee: 20_000_000_000n });
    assert.equal(DEFAULT_L1_FEE_OVERHEAD, 188n);
    assert.equal(DEFAULT_L1_FEE_SCALAR, 684000n);
    assert.equal(fee, 16_251_840_000_000n);
  });

  it('honours custom overhead and scalar', () => {
    const fee = computeL1DataFee({ calldataGas: 100n, l1BaseFee: 1_000_000_000n, overhead: 0n, scalar: 1_000_000n });
    assert.equal(fee, 100_000_000_000n);
  });

  it('is zero when the L1 base fee is zero', () => {
    assert.equal(computeL1DataFee({ calldataGas: 500n, l1BaseFee: 0n }), 0n);
  });
});

describe('computeFeeBreakdown', () => {
  it('combines execution fee, L1 data fee and total', () => {
    const breakdown = computeFeeBreakdown({
      gasUsed: 21_000n,
      baseFeePerGas: 1_000_000_000n,
      maxPriorityFeePerGas: 0n,
      calldata: '0x0000ff',
      l1BaseFee: 20_000_000_000n,
    });

    assert.equal(breakdown.calldataGas, 24n);
    assert.equal(breakdown.l2ExecutionFee, 21_000_000_000_000n);
    assert.equal(breakdown.l1DataFee, 2_900_160_000_000n);
    assert.equal(breakdown.total, breakdown.l2ExecutionFee + breakdown.l1DataFee);
  });

  it('costs only execution when calldata is empty and overhead is disabled', () => {
    const breakdown = computeFeeBreakdown({
      gasUsed: 21_000n,
      baseFeePerGas: 1_000_000_000n,
      maxPriorityFeePerGas: 0n,
      calldata: '0x',
      l1BaseFee: 20_000_000_000n,
      overhead: 0n,
    });
    assert.equal(breakdown.calldataGas, 0n);
    assert.equal(breakdown.l1DataFee, 0n);
    assert.equal(breakdown.total, 21_000_000_000_000n);
  });
});
