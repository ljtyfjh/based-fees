import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { runSuggest, UsageError } from '../src/cli';
import { feeTiersToCsv } from '../src/report';

describe('fee tier CSV', () => {
  it('exports all default tiers', () => {
    const output = runSuggest(['--base-fee', '1', '--tiers', '--csv']);
    const lines = output.trim().split('\r\n');
    assert.equal(lines[0], 'marginBps,marginPercent,maxFeePerGasWei,maxFeePerGasGwei');
    assert.equal(lines.length, 4);
    assert.equal(lines[1], '600,6.00%,1060000000,1.06');
    assert.equal(lines[3], '2400,24.00%,1240000000,1.24');
  });

  it('exports a custom tier', () => {
    const output = runSuggest(['--base-fee', '2', '--margin-bps', '5000', '--tiers', '--csv']);
    assert.match(output, /5000,50.00%,3000000000,3/);
  });

  it('keeps the header for an empty library list', () => {
    assert.equal(feeTiersToCsv([]), 'marginBps,marginPercent,maxFeePerGasWei,maxFeePerGasGwei\r\n');
  });

  it('rejects ambiguous or incomplete flags', () => {
    assert.throws(() => runSuggest(['--base-fee', '1', '--tiers', '--csv', '--json']), UsageError);
    assert.throws(() => runSuggest(['--base-fee', '1', '--csv']), UsageError);
  });
});
