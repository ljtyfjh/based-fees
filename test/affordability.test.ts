import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { checkAffordability, maxTransactionCost } from '../src/fees';

describe('maxTransactionCost', () => {
  it('multiplies gas by the fee cap', () => {
    assert.equal(maxTransactionCost({ gasUsed: 21_000n, maxFeePerGas: 1_000_000_000n }), 21_000_000_000_000n);
  });

  it('adds the transferred value', () => {
    assert.equal(
      maxTransactionCost({ gasUsed: 21_000n, maxFeePerGas: 1_000_000_000n, value: 5n }),
      21_000_000_000_005n,
    );
  });

  it('is zero for a zero gas cap', () => {
    assert.equal(maxTransactionCost({ gasUsed: 21_000n, maxFeePerGas: 0n }), 0n);
  });

  it('rejects negative inputs', () => {
    assert.throws(() => maxTransactionCost({ gasUsed: -1n, maxFeePerGas: 1n }), RangeError);
    assert.throws(() => maxTransactionCost({ gasUsed: 1n, maxFeePerGas: 1n, value: -1n }), RangeError);
  });
});

describe('checkAffordability', () => {
  const params = { gasUsed: 21_000n, maxFeePerGas: 1_000_000_000n };

  it('accepts an exactly sufficient balance', () => {
    const result = checkAffordability({ ...params, balance: 21_000_000_000_000n });
    assert.deepEqual(result, { maxCost: 21_000_000_000_000n, affordable: true, shortfall: 0n });
  });

  it('reports the shortfall', () => {
    const result = checkAffordability({ ...params, balance: 1_000_000_000_000n, value: 0n });
    assert.equal(result.affordable, false);
    assert.equal(result.shortfall, 20_000_000_000_000n);
    assert.equal(result.maxCost, 21_000_000_000_000n);
  });

  it('accounts for the transferred value', () => {
    const result = checkAffordability({ ...params, balance: 21_000_000_000_005n, value: 10n });
    assert.equal(result.affordable, false);
    assert.equal(result.shortfall, 5n);
  });

  it('rejects a negative balance', () => {
    assert.throws(() => checkAffordability({ ...params, balance: -1n }), RangeError);
  });
});
