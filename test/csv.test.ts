import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { encodeCsvField, toCsv } from '../src/csv';

describe('CSV encoding', () => {
  it('leaves simple fields unquoted', () => {
    assert.equal(encodeCsvField('21000'), '21000');
    assert.equal(encodeCsvField(1n), '1');
  });

  it('escapes commas, quotes and newlines', () => {
    assert.equal(encodeCsvField('a,b'), '"a,b"');
    assert.equal(encodeCsvField('a"b'), '"a""b"');
    assert.equal(encodeCsvField('a\nb'), '"a\nb"');
  });

  it('uses CRLF records and a trailing newline', () => {
    assert.equal(toCsv([['a', 'b'], [1n, 2n]]), 'a,b\r\n1,2\r\n');
  });

  it('handles empty input and empty fields', () => {
    assert.equal(toCsv([]), '');
    assert.equal(toCsv([['', 'x']]), ',x\r\n');
  });
});
