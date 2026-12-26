import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEFAULT_BASE_FEE_MARGIN_BPS, suggestMaxFeePerGas, validateFeeCaps } from '../src/fees';

describe('suggestMaxFeePerGas', () => {
  it('applies the default 12% margin', () => {
    assert.equal(DEFAULT_BASE_FEE_MARGIN_BPS, 1200n);
    const suggested = suggestMaxFeePerGas({ baseFeePerGas: 1_000_000_000n, maxPriorityFeePerGas: 1_000_000n });
    assert.equal(suggested, 1_121_000_000n);
  });

  it('honours a custom margin', () => {
    const suggested = suggestMaxFeePerGas({
      baseFeePerGas: 1_000_000_000n,
      maxPriorityFeePerGas: 0n,
      baseFeeMarginBps: 5_000n,
    });
    assert.equal(suggested, 1_500_000_000n);
  });

  it('rounds the padded base fee down', () => {
    const suggested = suggestMaxFeePerGas({ baseFeePerGas: 3n, maxPriorityFeePerGas: 0n, baseFeeMarginBps: 1_200n });
    assert.equal(suggested, 3n);
  });

  it('produces caps that validate against the same base fee', () => {
    const baseFeePerGas = 25_000_000_000n;
    const maxPriorityFeePerGas = 10_000_000n;
    const suggested = suggestMaxFeePerGas({ baseFeePerGas, maxPriorityFeePerGas });
    const validation = validateFeeCaps({
      maxFeePerGas: suggested,
      maxPriorityFeePerGas,
      baseFeePerGas,
    });
    assert.equal(validation.ok, true);
    assert.equal(validation.clampedGasPrice, baseFeePerGas + maxPriorityFeePerGas);
  });

  it('rejects an out of range margin', () => {
    assert.throws(
      () => suggestMaxFeePerGas({ baseFeePerGas: 1n, maxPriorityFeePerGas: 0n, baseFeeMarginBps: 10_001n }),
      RangeError,
    );
  });
});
