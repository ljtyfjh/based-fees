import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { calldataGasBreakdown } from '../src/calldata';
import { computeFeeBreakdown, computeL1DataFee, computeL2ExecutionFee } from '../src/fees';

/** Deterministic pseudo-random generator so failures are reproducible. */
function makeRandom(seed: number): () => bigint {
  let state = BigInt(seed);
  return () => {
    state = (state * 6_364_136_223_846_793_005n + 1_442_695_040_888_963_407n) % 18_446_744_073_709_551_616n;
    return state;
  };
}

function randomBytes(random: () => bigint, length: number): Uint8Array {
  const out = new Uint8Array(length);
  for (let i = 0; i < length; i += 1) {
    out[i] = Number(random() % 256n);
  }
  return out;
}

describe('fee invariants', () => {
  it('total always equals the sum of its parts', () => {
    const random = makeRandom(42);
    for (let i = 0; i < 200; i += 1) {
      const breakdown = computeFeeBreakdown({
        gasUsed: random() % 10_000_000n,
        baseFeePerGas: random() % 500_000_000_000n,
        maxPriorityFeePerGas: random() % 10_000_000_000n,
        calldata: randomBytes(random, Number(random() % 64n)),
        l1BaseFee: random() % 200_000_000_000n,
      });
      assert.equal(breakdown.total, breakdown.l2ExecutionFee + breakdown.l1DataFee);
      assert.ok(breakdown.total >= 0n);
    }
  });

  it('calldata gas matches an independent byte count', () => {
    const random = makeRandom(7);
    for (let i = 0; i < 100; i += 1) {
      const bytes = randomBytes(random, Number(random() % 40n));
      let zeros = 0;
      for (const byte of bytes) if (byte === 0) zeros += 1;
      const expected = BigInt(zeros) * 4n + BigInt(bytes.length - zeros) * 16n;
      assert.equal(calldataGasBreakdown(bytes).calldataGas, expected);
    }
  });

  it('L1 data fee is monotonic in the L1 base fee', () => {
    let previous = -1n;
    for (const l1BaseFee of [0n, 1n, 1_000_000_000n, 25_000_000_000n, 10n ** 12n]) {
      const fee = computeL1DataFee({ calldataGas: 1_024n, l1BaseFee });
      assert.ok(fee >= previous);
      previous = fee;
    }
  });

  it('execution fee scales linearly with gas used', () => {
    const price = { baseFeePerGas: 1_000_000_000n, maxPriorityFeePerGas: 1_000_000n };
    const single = computeL2ExecutionFee({ gasUsed: 1n, ...price });
    assert.equal(computeL2ExecutionFee({ gasUsed: 21_000n, ...price }), single * 21_000n);
  });
});
