import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { MAX_UINT256 } from '../src/abi';
import { assessErc20Approval } from '../src/approval';

describe('assessErc20Approval', () => {
  it('accepts a limited first-time approval', () => {
    const result = assessErc20Approval({ currentAllowance: 0n, nextAllowance: 1_000n });
    assert.equal(result.safe, true);
    assert.deepEqual(result.findings, []);
  });

  it('warns about unlimited approvals', () => {
    const result = assessErc20Approval({ currentAllowance: 0n, nextAllowance: MAX_UINT256 });
    assert.equal(result.safe, false);
    assert.equal(result.unlimitedNext, true);
    assert.equal(result.findings[0]?.code, 'unlimited-approval');
  });

  it('warns when a token requires a zero reset', () => {
    const result = assessErc20Approval({ currentAllowance: 10n, nextAllowance: 20n, resetRequired: true });
    assert.equal(result.safe, false);
    assert.ok(result.findings.some((finding) => finding.code === 'reset-required'));
    assert.equal(assessErc20Approval({ currentAllowance: 10n, nextAllowance: 0n, resetRequired: true }).safe, true);
  });

  it('marks ordinary increases as informational', () => {
    const result = assessErc20Approval({ currentAllowance: 10n, nextAllowance: 20n });
    assert.equal(result.safe, true);
    assert.equal(result.findings[0]?.severity, 'info');
  });

  it('rejects negative allowances', () => {
    assert.throws(() => assessErc20Approval({ currentAllowance: -1n, nextAllowance: 0n }), RangeError);
  });
});
