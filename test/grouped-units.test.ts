import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatGroupedUnits } from '../src/units';

describe('formatGroupedUnits', () => {
  it('groups the integer part without changing the fraction', () => {
    assert.equal(formatGroupedUnits(123_456_789_000_000n, 6), '123,456.789');
    assert.equal(formatGroupedUnits(1_234_567n, 6, 2), '1.23');
  });

  it('supports other separators', () => {
    assert.equal(formatGroupedUnits(1_000_000_000n, 0, 0, '_'), '1_000_000_000');
    assert.equal(formatGroupedUnits(1_000_000n, 0, 0, ' '), '1 000 000');
  });

  it('does not group short values', () => {
    assert.equal(formatGroupedUnits(999n, 0), '999');
    assert.equal(formatGroupedUnits(0n, 18), '0');
  });

  it('rejects ambiguous separators and negative values', () => {
    assert.throws(() => formatGroupedUnits(1n, 0, 0, '.'), RangeError);
    assert.throws(() => formatGroupedUnits(1n, 0, 0, '1'), RangeError);
    assert.throws(() => formatGroupedUnits(-1n, 0), RangeError);
  });
});
