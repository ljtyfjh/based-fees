import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { GAS_PRESETS } from '../src/gas';
import { computeFeeBreakdown } from '../src/fees';
import { parseGwei } from '../src/units';

/**
 * Golden fee vectors. Every expected value is written as an exact wei literal that
 * can be re-derived by hand, so a change in the formulas fails loudly.
 */
const VECTORS = [
  {
    name: 'native transfer, 1 gwei base fee, 20 gwei L1',
    params: {
      gasUsed: GAS_PRESETS.ethTransfer.gasUsed,
      baseFeePerGas: parseGwei('1'),
      maxPriorityFeePerGas: 0n,
      l1BaseFee: parseGwei('20'),
      calldata: '0x0000ff',
    },
    // 21000 * 1 gwei = 21000000000000
    // (24 + 188) * 20 gwei * 684000 / 1e6 = 2900160000000
    expected: 23_900_160_000_000n,
  },
  {
    name: 'swap, 2 gwei base fee, 0.001 gwei tip, 10 gwei L1',
    params: {
      gasUsed: GAS_PRESETS.swap.gasUsed,
      baseFeePerGas: parseGwei('2'),
      maxPriorityFeePerGas: parseGwei('0.001'),
      l1BaseFee: parseGwei('10'),
      calldata: '0x',
    },
    // 150000 * 2.001 gwei = 300150000000000
    // 188 * 10 gwei * 684000 / 1e6 = 1285920000000
    expected: 301_435_920_000_000n,
  },
  {
    name: 'erc20 transfer, 0.5 gwei base fee, zero L1 base fee',
    params: {
      gasUsed: GAS_PRESETS.erc20Transfer.gasUsed,
      baseFeePerGas: parseGwei('0.5'),
      maxPriorityFeePerGas: 0n,
      l1BaseFee: 0n,
      calldata: '0x',
    },
    // 51000 * 0.5 gwei = 25500000000000, L1 data fee is zero
    expected: 25_500_000_000_000n,
  },
];

describe('golden fee vectors', () => {
  for (const vector of VECTORS) {
    it(vector.name, () => {
      const breakdown = computeFeeBreakdown(vector.params);
      assert.equal(breakdown.total, vector.expected);
    });
  }

  it('breaks each total into the expected parts', () => {
    const [first] = VECTORS;
    assert.ok(first);
    const breakdown = computeFeeBreakdown(first.params);
    assert.equal(breakdown.l2ExecutionFee, 21_000_000_000_000n);
    assert.equal(breakdown.l1DataFee, 2_900_160_000_000n);
    assert.equal(breakdown.calldataGas, 24n);
  });
});
