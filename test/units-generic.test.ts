import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { MAX_UNIT_DECIMALS, formatUnits, parseUnits } from '../src/units';

describe('parseUnits', () => {
  it('parses with arbitrary precision', () => {
    assert.equal(MAX_UNIT_DECIMALS, 76);
    assert.equal(parseUnits('1.5', 6), 1_500_000n);
    assert.equal(parseUnits('0.000001', 6), 1n);
    assert.equal(parseUnits('42', 0), 42n);
    assert.equal(parseUnits('.5', 2), 50n);
  });

  it('rejects more decimals than supported', () => {
    assert.throws(() => parseUnits('1.5', 0), RangeError);
    assert.throws(() => parseUnits('1.0000001', 6), RangeError);
  });

  it('rejects malformed input and bad precision', () => {
    assert.throws(() => parseUnits('abc', 6), RangeError);
    assert.throws(() => parseUnits('', 6), RangeError);
    assert.throws(() => parseUnits('1', -1), RangeError);
    assert.throws(() => parseUnits('1', MAX_UNIT_DECIMALS + 1), RangeError);
  });
});

describe('formatUnits', () => {
  it('formats and trims trailing zeros', () => {
    assert.equal(formatUnits(1_500_000n, 6), '1.5');
    assert.equal(formatUnits(1n, 6), '0.000001');
    assert.equal(formatUnits(0n, 6), '0');
    assert.equal(formatUnits(42n, 0), '42');
  });

  it('honours maxFractionDigits', () => {
    assert.equal(formatUnits(1_234_567n, 6, 2), '1.23');
    assert.equal(formatUnits(1_500_000n, 6, 1), '1.5');
    assert.equal(formatUnits(1_900_000n, 6, 1), '1.9');
  });

  it('round-trips with parseUnits', () => {
    for (const value of ['0', '1', '1.25', '9.000001']) {
      assert.equal(formatUnits(parseUnits(value, 6), 6), value);
    }
  });

  it('rejects negative values and bad precision', () => {
    assert.throws(() => formatUnits(-1n, 6), RangeError);
    assert.throws(() => formatUnits(1n, -1), RangeError);
  });
});
