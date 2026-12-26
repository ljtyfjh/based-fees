import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isHex, normalizeHex } from '../src/calldata';

describe('isHex', () => {
  it('accepts even-length hex with or without a prefix', () => {
    assert.equal(isHex('0x'), true);
    assert.equal(isHex('0x00ff'), true);
    assert.equal(isHex('00FF'), true);
    assert.equal(isHex(''), true);
  });

  it('rejects odd lengths and non-hex characters', () => {
    assert.equal(isHex('0xabc'), false);
    assert.equal(isHex('0xzz'), false);
    assert.equal(isHex('0x00 gg'), false);
  });
});

describe('normalizeHex', () => {
  it('lowercases and adds the 0x prefix', () => {
    assert.equal(normalizeHex('00FF'), '0x00ff');
    assert.equal(normalizeHex('0X00FF'), '0x00ff');
    assert.equal(normalizeHex('0x'), '0x');
  });

  it('rejects invalid input', () => {
    assert.throws(() => normalizeHex('0xabc'), RangeError);
    assert.throws(() => normalizeHex('nope'), RangeError);
  });
});
