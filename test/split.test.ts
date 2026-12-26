import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BPS_DENOMINATOR, splitByBps } from '../src/units';

describe('splitByBps', () => {
  it('splits an amount by basis points', () => {
    assert.deepEqual(splitByBps(1_000n, 2_500n), { share: 250n, remainder: 750n });
  });

  it('handles the boundary values', () => {
    assert.deepEqual(splitByBps(1_234n, 0n), { share: 0n, remainder: 1_234n });
    assert.deepEqual(splitByBps(1_234n, BPS_DENOMINATOR), { share: 1_234n, remainder: 0n });
  });

  it('truncates the share and keeps the remainder', () => {
    assert.deepEqual(splitByBps(3n, 5_000n), { share: 1n, remainder: 2n });
  });

  it('never creates or loses wei', () => {
    let amount = 7n;
    for (const bps of [1n, 7n, 333n, 4_999n, 9_999n, BPS_DENOMINATOR]) {
      const { share, remainder } = splitByBps(amount, bps);
      assert.equal(share + remainder, amount);
      amount = amount * 31n + 11n;
    }
  });

  it('rejects invalid input', () => {
    assert.throws(() => splitByBps(-1n, 100n), RangeError);
    assert.throws(() => splitByBps(100n, -1n), RangeError);
    assert.throws(() => splitByBps(100n, 10_001n), RangeError);
  });
});
