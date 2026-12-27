import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { runCli, runPlan, UsageError } from '../src/cli';

const BASE = ['--gas-used', '21000', '--base-fee', '1', '--l1-base-fee', '20'];

describe('plan command', () => {
  it('prints gas, fee cap, estimate and reserve', () => {
    const output = runPlan(BASE);
    assert.match(output, /gas limit\s+: 23100 gas/);
    assert.match(output, /max fee per gas\s+: 1\.12 gwei/);
    assert.match(output, /estimated total\s+: 0\.00002357184 ETH/);
    assert.match(output, /recommended reserve\s+: 0\.00002844384 ETH/);
  });

  it('checks an optional balance and value', () => {
    const output = runPlan([...BASE, '--balance', '0', '--value', '1000000000000000']);
    assert.match(output, /affordable\s+: false/);
    assert.match(output, /shortfall\s+:/);
  });

  it('emits JSON-safe bigint fields', () => {
    const parsed = JSON.parse(runPlan([...BASE, '--json'])) as Record<string, string>;
    assert.equal(parsed.gasLimit, '23100');
    assert.equal(parsed.maxFeePerGas, '1120000000');
    assert.equal(parsed.estimatedTotal, '23571840000000');
  });

  it('supports compact JSON through runCli', () => {
    const output = runCli(['plan', ...BASE, '--json', '--compact']);
    assert.ok(!output.includes('\n  '));
    assert.equal(JSON.parse(output).gasLimit, '23100');
  });

  it('rejects invalid balances and margins', () => {
    assert.throws(() => runPlan([...BASE, '--balance', '-1']), UsageError);
    assert.throws(() => runPlan([...BASE, '--gas-margin-bps', '10001']), RangeError);
  });
});
