import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { erc20Approve, erc20Transfer, MAX_UINT256 } from '../src/abi';
import { runCli, runInspect, UsageError } from '../src/cli';
import { inspectErc20Calldata } from '../src/inspect';

const TO = '0x1111111111111111111111111111111111111111';
const SPENDER = '0x2222222222222222222222222222222222222222';

describe('ERC-20 calldata inspection', () => {
  it('renders decoded transfer fields', () => {
    const output = runInspect([erc20Transfer(TO, 1_000n)]);
    assert.match(output, /selector\s+: 0xa9059cbb/);
    assert.match(output, /type\s+: transfer/);
    assert.match(output, /to\s+: 0x1111/);
    assert.match(output, /amount\s+: 1000/);
  });

  it('serializes unlimited amounts exactly', () => {
    const output = runInspect([erc20Approve(SPENDER, MAX_UINT256), '--json']);
    const parsed = JSON.parse(output) as { type: string; args: { amount: string } };
    assert.equal(parsed.type, 'approve');
    assert.equal(parsed.args.amount, MAX_UINT256.toString());
  });

  it('is available as a CLI subcommand including compact JSON', () => {
    const output = runCli(['inspect', erc20Transfer(TO, 1n), '--json', '--compact']);
    assert.equal(JSON.parse(output).type, 'transfer');
    assert.ok(!output.includes('\n  '));
  });

  it('rejects missing, extra and unsupported input', () => {
    assert.throws(() => runInspect([]), UsageError);
    assert.throws(() => runInspect(['0x00', '0x00']), UsageError);
    assert.throws(() => runInspect(['0x12345678']), UsageError);
  });

  it('includes byte statistics in the library result', () => {
    const inspection = inspectErc20Calldata(erc20Transfer(TO, 1n));
    assert.equal(inspection.calldataBytes, 68);
    assert.equal(BigInt(inspection.calldataGas) > 0n, true);
  });
});
