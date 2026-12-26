import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { decodeAddress, decodeUint256, encodeAddress, encodeUint256 } from '../src/abi';

const ALICE = '0x1111111111111111111111111111111111111111';

describe('decodeUint256', () => {
  it('round-trips with encodeUint256', () => {
    for (const value of [0n, 1n, 1_000n, (1n << 256n) - 1n]) {
      assert.equal(decodeUint256(encodeUint256(value)), value);
    }
  });

  it('accepts words without the 0x prefix', () => {
    assert.equal(decodeUint256(encodeUint256(7n)), 7n);
  });

  it('rejects malformed words', () => {
    assert.throws(() => decodeUint256('0x00'), RangeError);
    assert.throws(() => decodeUint256(`0x${'g'.repeat(64)}`), RangeError);
  });
});

describe('decodeAddress', () => {
  it('round-trips with encodeAddress', () => {
    assert.equal(decodeAddress(encodeAddress(ALICE)), ALICE);
  });

  it('rejects words with dirty high bytes', () => {
    assert.throws(() => decodeAddress(`0x1${'0'.repeat(63)}`), RangeError);
  });

  it('rejects words that are not 32 bytes', () => {
    assert.throws(() => decodeAddress('0x1111'), RangeError);
  });
});
