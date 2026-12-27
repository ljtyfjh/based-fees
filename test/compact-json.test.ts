import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { runCli, UsageError } from '../src/cli';

describe('compact JSON output', () => {
  it('minifies estimate JSON', () => {
    const output = runCli(['--gas-used', '21000', '--base-fee', '1', '--l1-base-fee', '20', '--json', '--compact']);
    assert.ok(!output.slice(0, -1).includes('\n'));
    assert.equal((JSON.parse(output) as Record<string, unknown>).totalWei, '23571840000000');
  });

  it('minifies comparison JSON', () => {
    const output = runCli(['compare', '--gas-used', '1', '--base-fee', '1', '--l1-base-fees', '1,2', '--json', '--compact']);
    assert.equal(JSON.parse(output).length, 2);
    assert.ok(!output.includes('\n  '));
  });

  it('minifies suggestion JSON', () => {
    const output = runCli(['suggest', '--base-fee', '1', '--json', '--compact']);
    assert.equal(JSON.parse(output).maxFeePerGasWei, '1120000000');
  });

  it('minifies units JSON', () => {
    const output = runCli(['units', 'gwei', '1', '--json', '--compact']);
    assert.equal(output, '{"wei":"1000000000","gwei":"1","ether":"0.000000001"}\n');
  });

  it('requires JSON mode', () => {
    assert.throws(() => runCli(['units', 'gwei', '1', '--compact']), UsageError);
  });
});
