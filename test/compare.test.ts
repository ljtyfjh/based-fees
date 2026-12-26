import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { compareL1BaseFees, computeL1DataFee } from '../src/fees';

const TX = {
  gasUsed: 21_000n,
  baseFeePerGas: 1_000_000_000n,
  maxPriorityFeePerGas: 0n,
  calldata: '0x0000ff',
};

describe('compareL1BaseFees', () => {
  it('prices the same transaction against several L1 base fees', () => {
    const rows = compareL1BaseFees(TX, [0n, 10_000_000_000n, 20_000_000_000n]);
    assert.equal(rows.length, 3);
    assert.deepEqual(
      rows.map((row) => row.l1BaseFee),
      [0n, 10_000_000_000n, 20_000_000_000n],
    );
  });

  it('matches computeL1DataFee for each row', () => {
    const rows = compareL1BaseFees(TX, [5_000_000_000n, 40_000_000_000n]);
    for (const row of rows) {
      const expected = computeL1DataFee({ calldataGas: 24n, l1BaseFee: row.l1BaseFee });
      assert.equal(row.l1DataFee, expected);
      assert.equal(row.total, 21_000_000_000_000n + expected);
    }
  });

  it('is zero for the data fee when the L1 base fee is zero', () => {
    const [row] = compareL1BaseFees(TX, [0n]);
    assert.equal(row?.l1DataFee, 0n);
  });

  it('returns an empty list when no base fees are given', () => {
    assert.deepEqual(compareL1BaseFees(TX, []), []);
  });
});
