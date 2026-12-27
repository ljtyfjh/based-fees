import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { computeReceiptFee } from '../src/receipt';

describe('computeReceiptFee', () => {
  it('uses actual receipt gas and price', () => {
    assert.deepEqual(computeReceiptFee({ gasUsed: 21_000n, effectiveGasPrice: 1_000_000_000n }), {
      l2ExecutionFee: 21_000_000_000_000n,
      l1Fee: 0n,
      total: 21_000_000_000_000n,
    });
  });

  it('includes the OP Stack L1 fee', () => {
    const result = computeReceiptFee({ gasUsed: 21_000n, effectiveGasPrice: 100n, l1Fee: 7n });
    assert.equal(result.total, 2_100_007n);
    assert.equal(result.l1Fee, 7n);
  });

  it('handles a free transaction', () => {
    assert.equal(computeReceiptFee({ gasUsed: 0n, effectiveGasPrice: 0n }).total, 0n);
  });

  it('rejects negative receipt fields', () => {
    assert.throws(() => computeReceiptFee({ gasUsed: -1n, effectiveGasPrice: 1n }), RangeError);
    assert.throws(() => computeReceiptFee({ gasUsed: 1n, effectiveGasPrice: 1n, l1Fee: -1n }), RangeError);
  });
});
