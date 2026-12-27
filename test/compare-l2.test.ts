import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { compareL2BaseFees } from '../src/compare-l2';

const TX = {
  gasUsed: 21_000n,
  maxPriorityFeePerGas: 1n,
  l1BaseFee: 20_000_000_000n,
  calldata: '0x',
};

describe('compareL2BaseFees', () => {
  it('keeps the L1 data fee fixed while varying L2 execution', () => {
    const rows = compareL2BaseFees(TX, [0n, 100n]);
    assert.equal(rows.length, 2);
    assert.equal(rows[0]?.l2ExecutionFee, 21_000n);
    assert.equal(rows[1]?.l2ExecutionFee, 2_121_000n);
    assert.equal((rows[1]?.total ?? 0n) - (rows[0]?.total ?? 0n), 2_100_000n);
  });

  it('preserves the input order', () => {
    assert.deepEqual(compareL2BaseFees(TX, [9n, 1n, 5n]).map((row) => row.baseFeePerGas), [9n, 1n, 5n]);
  });

  it('handles no scenarios', () => {
    assert.deepEqual(compareL2BaseFees(TX, []), []);
  });
});
