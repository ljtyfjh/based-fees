import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseJsonRecord, stringifyWithBigints } from '../src/json';

describe('stringifyWithBigints', () => {
  it('serializes bigint values without losing precision', () => {
    const output = stringifyWithBigints({ total: 1n << 70n });
    assert.match(output, /"1180591620717411303424"/);
  });

  it('supports compact and nested output', () => {
    assert.equal(stringifyWithBigints({ fees: [1n, 2n] }, 0), '{"fees":["1","2"]}');
  });
});

describe('parseJsonRecord', () => {
  it('parses an object', () => {
    assert.deepEqual(parseJsonRecord('{"gasUsed":"21000"}'), { gasUsed: '21000' });
  });

  it('rejects malformed JSON', () => {
    assert.throws(() => parseJsonRecord('{'), SyntaxError);
  });

  it('rejects arrays and scalar roots', () => {
    assert.throws(() => parseJsonRecord('[]'), TypeError);
    assert.throws(() => parseJsonRecord('42'), TypeError);
    assert.throws(() => parseJsonRecord('null'), TypeError);
  });
});
