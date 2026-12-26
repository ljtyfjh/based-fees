import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { joinHex } from '../src/calldata';

describe('joinHex', () => {
  it('concatenates fragments with a single prefix', () => {
    assert.equal(joinHex('0xa9', '0x05'), '0xa905');
    assert.equal(joinHex('0xA9', '05', ''), '0xa905');
  });

  it('returns a bare prefix for no fragments', () => {
    assert.equal(joinHex(), '0x');
  });

  it('rejects invalid fragments', () => {
    assert.throws(() => joinHex('0xabc'), RangeError);
    assert.throws(() => joinHex('0xzz'), RangeError);
  });
});
