import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { MAX_UINT256 } from '../src/abi';
import { runApproveCheck, runCli, UsageError } from '../src/cli';

describe('approve-check command', () => {
  it('accepts a limited allowance', () => {
    const output = runApproveCheck(['--current', '0', '--next', '1000']);
    assert.match(output, /safe\s+: true/);
    assert.match(output, /findings\s+: none/);
  });

  it('warns about unlimited approvals in JSON', () => {
    const output = runApproveCheck(['--current', '0', '--next', MAX_UINT256.toString(), '--json']);
    const parsed = JSON.parse(output) as { safe: boolean; findings: Array<{ code: string }> };
    assert.equal(parsed.safe, false);
    assert.equal(parsed.findings[0]?.code, 'unlimited-approval');
  });

  it('supports reset-required and compact output', () => {
    const output = runCli(['approve-check', '--current', '10', '--next', '20', '--reset-required', '--json', '--compact']);
    const parsed = JSON.parse(output) as { findings: Array<{ code: string }> };
    assert.ok(parsed.findings.some((finding) => finding.code === 'reset-required'));
    assert.ok(!output.includes('\n  '));
  });

  it('requires both allowances', () => {
    assert.throws(() => runApproveCheck(['--current', '0']), UsageError);
    assert.throws(() => runApproveCheck(['--next', '0']), UsageError);
    assert.throws(() => runApproveCheck(['--current', '-1', '--next', '0']), UsageError);
  });
});
