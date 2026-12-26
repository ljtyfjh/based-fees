import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { MAX_UINT256, UNLIMITED_APPROVAL_THRESHOLD, isUnlimitedApproval } from '../src/abi';

describe('isUnlimitedApproval', () => {
  it('treats the uint256 maximum as unlimited', () => {
    assert.equal(isUnlimitedApproval(MAX_UINT256), true);
  });

  it('treats 2^255 and above as unlimited', () => {
    assert.equal(isUnlimitedApproval(UNLIMITED_APPROVAL_THRESHOLD), true);
    assert.equal(isUnlimitedApproval(UNLIMITED_APPROVAL_THRESHOLD - 1n), false);
  });

  it('treats ordinary allowances as limited', () => {
    assert.equal(isUnlimitedApproval(0n), false);
    assert.equal(isUnlimitedApproval(1_000_000n * 10n ** 18n), false);
  });

  it('rejects negative allowances', () => {
    assert.throws(() => isUnlimitedApproval(-1n), RangeError);
  });
});
