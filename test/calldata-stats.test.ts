import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { calldataStats } from '../src/calldata';

describe('calldataStats', () => {
  it('counts zero and non-zero bytes', () => {
    const stats = calldataStats('0x0000ff');
    assert.deepEqual(stats, { bytes: 3, zeroBytes: 2, nonZeroBytes: 1, gas: 24n });
  });

  it('handles empty calldata', () => {
    assert.deepEqual(calldataStats('0x'), { bytes: 0, zeroBytes: 0, nonZeroBytes: 0, gas: 0n });
  });

  it('accepts Uint8Array input', () => {
    const stats = calldataStats(new Uint8Array([0, 1, 0, 2]));
    assert.equal(stats.bytes, 4);
    assert.equal(stats.zeroBytes, 2);
    assert.equal(stats.gas, 40n);
  });

  it('accepts hex without the 0x prefix', () => {
    assert.equal(calldataStats('ff').gas, 16n);
  });
});
