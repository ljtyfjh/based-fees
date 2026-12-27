import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { runCompare, UsageError } from '../src/cli';
import { l1ComparisonToCsv } from '../src/report';

describe('L1 comparison CSV', () => {
  it('includes explicit units in the header', () => {
    const output = runCompare(['--gas-used', '21000', '--base-fee', '1', '--l1-base-fees', '0,20', '--csv']);
    const lines = output.trim().split('\r\n');
    assert.equal(lines[0], 'l1BaseFeeWei,l1BaseFeeGwei,l1DataFeeWei,totalWei,totalEth');
    assert.equal(lines.length, 3);
    assert.match(lines[2] ?? '', /^20000000000,20,/);
  });

  it('encodes direct library rows', () => {
    assert.equal(l1ComparisonToCsv([]), 'l1BaseFeeWei,l1BaseFeeGwei,l1DataFeeWei,totalWei,totalEth\r\n');
  });

  it('rejects ambiguous output formats', () => {
    assert.throws(
      () => runCompare(['--gas-used', '1', '--base-fee', '1', '--l1-base-fees', '1', '--csv', '--json']),
      UsageError,
    );
  });
});
