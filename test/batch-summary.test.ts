import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { summarizeErc20Batch } from '../src/batch';
import { calldataGas } from '../src/calldata';

const A = '0x1111111111111111111111111111111111111111';
const B = '0x2222222222222222222222222222222222222222';

describe('summarizeErc20Batch', () => {
  it('sums amounts and calldata costs', () => {
    const result = summarizeErc20Batch([
      { to: A, amount: 10n },
      { to: B, amount: 20n },
    ]);
    assert.equal(result.count, 2);
    assert.equal(result.totalAmount, 30n);
    assert.equal(result.totalCalldataBytes, 136);
    assert.equal(result.totalCalldataGas, result.calldata.reduce((sum, data) => sum + calldataGas(data), 0n));
  });

  it('handles an empty batch', () => {
    assert.deepEqual(summarizeErc20Batch([]), {
      count: 0,
      totalAmount: 0n,
      calldata: [],
      totalCalldataBytes: 0,
      totalCalldataGas: 0n,
    });
  });

  it('rejects negative amounts through the encoder', () => {
    assert.throws(() => summarizeErc20Batch([{ to: A, amount: -1n }]), RangeError);
  });
});
