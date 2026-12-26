import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { calldataGas, calldataGasBreakdown, toBytes } from '../src/calldata';

describe('toBytes', () => {
  it('parses 0x-prefixed hex', () => {
    assert.deepEqual([...toBytes('0x00ff')], [0, 255]);
  });

  it('parses hex without prefix', () => {
    assert.deepEqual([...toBytes('00ff')], [0, 255]);
  });

  it('passes byte arrays through', () => {
    const input = new Uint8Array([1, 0, 2]);
    assert.equal(toBytes(input), input);
  });

  it('rejects invalid hex', () => {
    assert.throws(() => toBytes('0xzz'), RangeError);
    assert.throws(() => toBytes('0xabc'), RangeError);
  });
});

describe('calldataGasBreakdown', () => {
  it('counts zero and non-zero bytes', () => {
    const breakdown = calldataGasBreakdown('0x0000ff');
    assert.equal(breakdown.zeroBytes, 2);
    assert.equal(breakdown.nonZeroBytes, 1);
    assert.equal(breakdown.calldataGas, 24n);
  });

  it('handles empty calldata', () => {
    const breakdown = calldataGasBreakdown('0x');
    assert.equal(breakdown.zeroBytes, 0);
    assert.equal(breakdown.nonZeroBytes, 0);
    assert.equal(breakdown.calldataGas, 0n);
  });

  it('handles all-zero calldata', () => {
    assert.equal(calldataGas('0x00000000'), 16n);
  });

  it('accepts byte arrays', () => {
    assert.equal(calldataGas(new Uint8Array([0, 1, 2, 3])), 4n + 16n * 3n);
  });
});
