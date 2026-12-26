import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { suggestedGasLimit, validateGasLimit } from '../src/gas';

describe('validateGasLimit', () => {
  it('accepts a limit above the expected usage', () => {
    assert.deepEqual(validateGasLimit({ gasUsed: 21_000n, gasLimit: 30_000n }), { ok: true, issues: [] });
  });

  it('flags a limit below the expected usage', () => {
    assert.deepEqual(validateGasLimit({ gasUsed: 21_000n, gasLimit: 20_000n }), {
      ok: false,
      issues: ['gas-limit-below-usage'],
    });
  });

  it('flags a limit above the block ceiling', () => {
    assert.deepEqual(validateGasLimit({ gasUsed: 21_000n, gasLimit: 40_000_000n, blockGasLimit: 30_000_000n }), {
      ok: false,
      issues: ['gas-limit-above-block-limit'],
    });
  });

  it('can report both issues', () => {
    const result = validateGasLimit({ gasUsed: 100n, gasLimit: 50n, blockGasLimit: 10n });
    assert.deepEqual(result.issues, ['gas-limit-below-usage', 'gas-limit-above-block-limit']);
  });

  it('rejects negative values', () => {
    assert.throws(() => validateGasLimit({ gasUsed: -1n, gasLimit: 1n }), RangeError);
  });
});

describe('suggestedGasLimit', () => {
  it('adds 10% headroom and rounds up', () => {
    assert.equal(suggestedGasLimit(21_000n), 23_100n);
    assert.equal(suggestedGasLimit(0n), 0n);
    assert.equal(suggestedGasLimit(1_001n), 1_102n);
  });

  it('honours a custom margin', () => {
    assert.equal(suggestedGasLimit(21_000n, 0n), 21_000n);
    assert.equal(suggestedGasLimit(21_000n, 5_000n), 31_500n);
  });

  it('rejects bad input', () => {
    assert.throws(() => suggestedGasLimit(-1n), RangeError);
    assert.throws(() => suggestedGasLimit(1n, 10_001n), RangeError);
  });
});
