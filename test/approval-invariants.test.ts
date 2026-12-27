import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { MAX_UINT256 } from '../src/abi';
import { assessErc20Approval } from '../src/approval';

function randomSequence(seed: bigint): () => bigint {
  let state = seed;
  return () => {
    state = (state * 2_862_933_555_777_941_757n + 3n) & ((1n << 60n) - 1n);
    return state;
  };
}

describe('approval safety invariants', () => {
  it('zeroing an allowance never introduces a warning', () => {
    const random = randomSequence(131n);
    for (let i = 0; i < 100; i += 1) {
      const result = assessErc20Approval({ currentAllowance: random(), nextAllowance: 0n, resetRequired: true });
      assert.equal(result.safe, true);
      assert.equal(result.findings.some((finding) => finding.severity === 'warning'), false);
    }
  });

  it('unlimited approvals always produce a warning', () => {
    for (const currentAllowance of [0n, 1n, MAX_UINT256]) {
      const result = assessErc20Approval({ currentAllowance, nextAllowance: MAX_UINT256 });
      assert.equal(result.safe, false);
      assert.ok(result.findings.some((finding) => finding.code === 'unlimited-approval'));
    }
  });

  it('reset-required tokens reject direct positive allowance changes', () => {
    const random = randomSequence(137n);
    for (let i = 0; i < 100; i += 1) {
      const currentAllowance = (random() % 1_000n) + 1n;
      const nextAllowance = (random() % 1_000n) + 1n;
      const result = assessErc20Approval({ currentAllowance, nextAllowance, resetRequired: true });
      assert.equal(result.safe, false);
      assert.ok(result.findings.some((finding) => finding.code === 'reset-required'));
    }
  });
});
