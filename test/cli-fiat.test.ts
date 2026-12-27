import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { runCli, UsageError } from '../src/cli';

const BASE = ['--gas-used', '21000', '--base-fee', '1', '--l1-base-fee', '20'];

describe('fiat estimates in the CLI', () => {
  it('adds a fiat quote to the text report', () => {
    const output = runCli([...BASE, '--eth-price', '1000000']);
    assert.match(output, /fiat total\s+: 23\.57 USD/);
  });

  it('adds fiat fields to JSON without affecting wei values', () => {
    const parsed = JSON.parse(runCli([...BASE, '--eth-price', '3000', '--fiat-code', 'usd', '--json'])) as Record<string, unknown>;
    assert.equal(parsed.totalWei, '23571840000000');
    assert.equal(parsed.fiatTotal, '0.07');
    assert.equal(parsed.fiatCode, 'USD');
    assert.equal(parsed.nativeTokenPrice, '3000');
  });

  it('omits fiat fields when no price is supplied', () => {
    const parsed = JSON.parse(runCli([...BASE, '--json'])) as Record<string, unknown>;
    assert.equal('fiatTotal' in parsed, false);
  });

  it('validates fiat options', () => {
    assert.throws(() => runCli([...BASE, '--fiat-code', 'USD']), UsageError);
    assert.throws(() => runCli([...BASE, '--eth-price', '1', '--fiat-code', 'dollars']), UsageError);
    assert.throws(() => runCli([...BASE, '--eth-price', 'abc']), RangeError);
  });
});
