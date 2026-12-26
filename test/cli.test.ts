import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { erc20Transfer } from '../src/abi';
import { USAGE, UsageError, parseCliArgs, runCli, runCompare, runSuggest, runUnits } from '../src/cli';

describe('parseCliArgs', () => {
  it('parses a full request', () => {
    const request = parseCliArgs([
      'estimate',
      '--gas-used',
      '21000',
      '--base-fee',
      '1',
      '--priority-fee',
      '0.001',
      '--l1-base-fee',
      '20',
      '--calldata',
      '0x0000ff',
      '--overhead',
      '188',
      '--scalar',
      '684000',
    ]);
    assert.equal(request.gasUsed, 21_000n);
    assert.equal(request.baseFeePerGas, 1_000_000_000n);
    assert.equal(request.maxPriorityFeePerGas, 1_000_000n);
    assert.equal(request.l1BaseFeePerGas, 20_000_000_000n);
    assert.equal(request.calldata, '0x0000ff');
    assert.equal(request.overhead, 188n);
    assert.equal(request.scalar, 684000n);
  });

  it('applies defaults', () => {
    const request = parseCliArgs(['--gas-used', '21000', '--base-fee', '1', '--l1-base-fee', '20']);
    assert.equal(request.maxPriorityFeePerGas, 0n);
    assert.equal(request.calldata, '0x');
    assert.equal(request.overhead, undefined);
    assert.equal(request.scalar, undefined);
  });

  it('rejects unknown arguments', () => {
    assert.throws(() => parseCliArgs(['--nope', '1']), UsageError);
  });

  it('rejects missing options', () => {
    assert.throws(() => parseCliArgs(['--gas-used', '21000']), /missing required option/);
  });

  it('rejects malformed numbers', () => {
    assert.throws(() => parseCliArgs(['--gas-used', '2.5', '--base-fee', '1', '--l1-base-fee', '20']), UsageError);
    assert.throws(() => parseCliArgs(['--gas-used', '21000', '--base-fee', 'x', '--l1-base-fee', '20']), UsageError);
  });

  it('rejects a flag without a value', () => {
    assert.throws(() => parseCliArgs(['--gas-used']), /requires a value/);
  });
});

describe('gas presets in the CLI', () => {
  it('accepts --gas-preset instead of --gas-used', () => {
    const output = runCli(['estimate', '--gas-preset', 'ethTransfer', '--base-fee', '1', '--l1-base-fee', '20', '--calldata', '0x0000ff']);
    assert.match(output, /L2 execution fee\s+: 0\.000021 ETH/);
  });

  it('rejects an unknown preset', () => {
    assert.throws(() => parseCliArgs(['--gas-preset', 'nope', '--base-fee', '1', '--l1-base-fee', '20']), UsageError);
  });
});

describe('runSuggest', () => {
  it('suggests a max fee with the default margin', () => {
    const output = runSuggest(['--base-fee', '1', '--priority-fee', '0.001']);
    assert.match(output, /maxFeePerGas : 1\.121 gwei/);
  });

  it('honours --margin-bps', () => {
    const output = runSuggest(['--base-fee', '2', '--margin-bps', '5000']);
    assert.match(output, /maxFeePerGas : 3 gwei/);
  });

  it('emits JSON on request', () => {
    const parsed = JSON.parse(runSuggest(['--base-fee', '1', '--json'])) as Record<string, string>;
    assert.equal(parsed.maxFeePerGasGwei, '1.12');
  });

  it('requires --base-fee', () => {
    assert.throws(() => runSuggest([]), /missing required option/);
  });

  it('is reachable through runCli', () => {
    assert.match(runCli(['suggest', '--base-fee', '1']), /maxFeePerGas/);
  });

  it('prints margin tiers with --tiers', () => {
    const output = runSuggest(['--base-fee', '1', '--tiers']);
    assert.match(output, /6\.00%\s+1\.06 gwei/);
    assert.match(output, /12\.00%\s+1\.12 gwei/);
    assert.match(output, /24\.00%\s+1\.24 gwei/);
  });

  it('emits JSON tiers', () => {
    const parsed = JSON.parse(runSuggest(['--base-fee', '1', '--tiers', '--json'])) as Array<Record<string, string>>;
    assert.equal(parsed.length, 3);
    assert.equal(parsed[1]?.marginPercent, '12.00%');
    assert.equal(parsed[1]?.maxFeePerGasGwei, '1.12');
  });
});

describe('ERC-20 flags and compare', () => {
  const TO = '0x1111111111111111111111111111111111111111';
  const base = ['--gas-preset', 'ethTransfer', '--base-fee', '1', '--l1-base-fee', '20'];

  it('builds transfer calldata from flags', () => {
    const viaFlags = runCli([...base, '--erc20-transfer', TO, '--amount', '1000']);
    const viaHex = runCli([...base, '--calldata', erc20Transfer(TO, 1_000n)]);
    assert.equal(viaFlags, viaHex);
  });

  it('requires --amount for ERC-20 flags', () => {
    assert.throws(() => runCli([...base, '--erc20-transfer', TO]), UsageError);
  });

  it('rejects mixing --calldata with ERC-20 flags', () => {
    assert.throws(() => runCli([...base, '--erc20-transfer', TO, '--amount', '1', '--calldata', '0x00']), UsageError);
  });

  it('compares several L1 base fees', () => {
    const output = runCompare(['--gas-used', '21000', '--base-fee', '1', '--l1-base-fees', '0,10,20']);
    assert.match(output, /l1BaseFee/);
    assert.equal(output.trim().split('\n').length, 4);
  });

  it('emits JSON for compare', () => {
    const parsed = JSON.parse(runCompare(['--gas-used', '21000', '--base-fee', '1', '--l1-base-fees', '0,20', '--json'])) as Array<
      Record<string, string>
    >;
    assert.equal(parsed.length, 2);
    assert.equal(parsed[0]?.l1DataFeeWei, '0');
  });

  it('requires --l1-base-fees for compare', () => {
    assert.throws(() => runCompare(['--gas-used', '21000', '--base-fee', '1']), UsageError);
  });
});

describe('units and gas limit', () => {
  it('converts gwei to wei, gwei and ether', () => {
    const output = runUnits(['gwei', '1.5']);
    assert.match(output, /wei   : 1500000000/);
    assert.match(output, /gwei  : 1\.5/);
    assert.match(output, /ether : 0\.0000000015/);
  });

  it('rejects unknown units and bad values', () => {
    assert.throws(() => runUnits(['nope', '1']), UsageError);
    assert.throws(() => runUnits(['gwei', 'abc']), UsageError);
    assert.throws(() => runUnits(['gwei']), UsageError);
  });

  it('emits JSON for units', () => {
    const parsed = JSON.parse(runUnits(['gwei', '1.5', '--json'])) as Record<string, string>;
    assert.deepEqual(parsed, { wei: '1500000000', gwei: '1.5', ether: '0.0000000015' });
  });

  it('warns when the gas limit is below the expected usage', () => {
    const output = runCli(['--gas-used', '21000', '--base-fee', '1', '--l1-base-fee', '20', '--gas-limit', '20000']);
    assert.match(output, /gas limit\s+: 20000 gas — gas-limit-below-usage/);
  });

  it('accepts an adequate gas limit', () => {
    const output = runCli(['--gas-used', '21000', '--base-fee', '1', '--l1-base-fee', '20', '--gas-limit', '30000']);
    assert.match(output, /gas limit\s+: 30000 gas — ok/);
  });

  it('checks the gas limit against a chain ceiling', () => {
    const output = runCli([
      '--gas-used',
      '21000',
      '--base-fee',
      '1',
      '--l1-base-fee',
      '20',
      '--gas-limit',
      '40000000',
      '--block-gas-limit',
      '30000000',
    ]);
    assert.match(output, /gas-limit-above-block-limit/);
  });
});

describe('runCli', () => {
  it('prints usage when no arguments are given', () => {
    assert.equal(runCli([]), USAGE);
  });

  it('prints usage for --help', () => {
    assert.equal(runCli(['--help']), USAGE);
  });

  it('renders an estimate report', () => {
    const output = runCli(['estimate', '--gas-used', '21000', '--base-fee', '1', '--l1-base-fee', '20', '--calldata', '0x0000ff']);
    assert.match(output, /calldata gas\s+: 24 gas/);
    assert.match(output, /calldata bytes\s+: 3 bytes \(2 zero, 1 non-zero\)/);
    assert.match(output, /L2 execution fee\s+: 0\.000021 ETH/);
    assert.match(output, /L1 data fee\s+: 0\.00000290016 ETH/);
    assert.match(output, /total\s+: 0\.00002390016 ETH/);
  });

  it('emits JSON with --json', () => {
    const output = runCli(['--gas-used', '21000', '--base-fee', '1', '--l1-base-fee', '20', '--calldata', '0x0000ff', '--json']);
    const parsed = JSON.parse(output) as Record<string, string>;
    assert.equal(parsed.calldataGas, '24');
    assert.equal(parsed.l2ExecutionFeeWei, '21000000000000');
    assert.equal(parsed.l1DataFeeWei, '2900160000000');
    assert.equal(parsed.totalWei, '23900160000000');
    assert.equal(parsed.totalEth, '0.00002390016');
  });

  it('prints the version', () => {
    assert.equal(runCli(['--version'], { version: '1.2.3' }), '1.2.3\n');
    assert.equal(runCli(['-v'], { version: '1.2.3' }), '1.2.3\n');
    assert.equal(runCli(['--version']), 'unknown\n');
  });

  it('surfaces invalid calldata', () => {
    assert.throws(() => runCli(['--gas-used', '1', '--base-fee', '1', '--l1-base-fee', '1', '--calldata', '0xzz']), UsageError);
  });
});
