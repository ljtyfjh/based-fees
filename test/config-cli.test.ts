import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { runCli, runEstimateConfig, UsageError } from '../src/cli';

const CONFIG = JSON.stringify({
  gasUsed: '21000',
  baseFeePerGas: '1000000000',
  maxPriorityFeePerGas: '0',
  l1BaseFee: '20000000000',
  calldata: '0x0000ff',
});

describe('estimate JSON input', () => {
  it('renders text and JSON reports', () => {
    assert.match(runEstimateConfig(CONFIG), /total\s+: 0\.00002390016 ETH/);
    const parsed = JSON.parse(runEstimateConfig(CONFIG, true)) as Record<string, unknown>;
    assert.equal(parsed.totalWei, '23900160000000');
    assert.equal(parsed.totalGwei, '23900.16');
  });

  it('reads a config through the CLI file adapter', () => {
    const output = runCli(['estimate', '--config', 'fees.json'], { readFile: (path) => (path === 'fees.json' ? CONFIG : '') });
    assert.match(output, /calldata gas\s+: 24 gas/);
  });

  it('supports stdin through the same adapter', () => {
    const output = runCli(['--config', '-', '--json'], { readFile: (path) => (path === '-' ? CONFIG : '') });
    assert.equal((JSON.parse(output) as Record<string, unknown>).calldataBytes, 3);
  });

  it('rejects missing paths, mixed flags and unavailable readers', () => {
    assert.throws(() => runCli(['--config'], { readFile: () => CONFIG }), UsageError);
    assert.throws(() => runCli(['--config', 'x', '--gas-used', '1'], { readFile: () => CONFIG }), UsageError);
    assert.throws(() => runCli(['--config', 'x']), UsageError);
  });
});
