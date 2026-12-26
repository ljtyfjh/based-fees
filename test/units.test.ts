import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatEther, formatGwei, gweiToWei, parseEther, parseGwei, weiToEther, weiToGwei } from '../src/units';

describe('parseGwei', () => {
  it('parses whole and fractional gwei', () => {
    assert.equal(parseGwei('1'), 1_000_000_000n);
    assert.equal(parseGwei('1.5'), 1_500_000_000n);
    assert.equal(parseGwei('0.000000001'), 1n);
    assert.equal(parseGwei('.5'), 500_000_000n);
    assert.equal(parseGwei('2.'), 2_000_000_000n);
  });

  it('rejects malformed input', () => {
    assert.throws(() => parseGwei('abc'), RangeError);
    assert.throws(() => parseGwei(''), RangeError);
    assert.throws(() => parseGwei('.'), RangeError);
    assert.throws(() => parseGwei('1.0000000001'), RangeError);
  });
});

describe('formatGwei', () => {
  it('trims trailing zeros', () => {
    assert.equal(formatGwei(1_500_000_000n), '1.5');
    assert.equal(formatGwei(1_000_000_000n), '1');
    assert.equal(formatGwei(1n), '0.000000001');
    assert.equal(formatGwei(0n), '0');
  });

  it('honours maxFractionDigits', () => {
    assert.equal(formatGwei(1_234_567_890n, 2), '1.23');
  });

  it('round-trips with parseGwei', () => {
    for (const value of ['0', '1', '1.25', '42.000000001']) {
      assert.equal(formatGwei(parseGwei(value)), value);
    }
  });

  it('rejects negative values', () => {
    assert.throws(() => formatGwei(-1n), RangeError);
  });
});

describe('ether helpers', () => {
  it('parses and formats ether', () => {
    assert.equal(parseEther('1'), 1_000_000_000_000_000_000n);
    assert.equal(parseEther('0.5'), 500_000_000_000_000_000n);
    assert.equal(formatEther(1_500_000_000_000_000_000n), '1.5');
  });

  it('converts between units', () => {
    assert.equal(gweiToWei(2n), 2_000_000_000n);
    assert.equal(weiToGwei(2_500_000_000n), 2n);
    assert.equal(weiToEther(2_500_000_000_000_000_000n), 2n);
  });
});
