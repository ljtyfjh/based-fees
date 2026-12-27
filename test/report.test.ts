import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createFeeReport, formatFeeReport, serializeFeeReport } from '../src/report';

const REPORT = createFeeReport({
  gasUsed: 21_000n,
  baseFeePerGas: 1_000_000_000n,
  maxPriorityFeePerGas: 0n,
  l1BaseFee: 20_000_000_000n,
  calldata: '0x0000ff',
});

describe('createFeeReport', () => {
  it('uses JSON-safe values with explicit units', () => {
    assert.equal(REPORT.totalWei, '23900160000000');
    assert.equal(REPORT.totalEth, '0.00002390016');
    assert.equal(REPORT.calldataBytes, 3);
    assert.equal(REPORT.nonZeroBytes, 1);
  });

  it('serializes consistently', () => {
    const parsed = JSON.parse(serializeFeeReport(REPORT)) as Record<string, unknown>;
    assert.equal(parsed.totalWei, REPORT.totalWei);
    assert.equal(parsed.calldataGas, '24');
  });

  it('renders a readable table', () => {
    const output = formatFeeReport(REPORT);
    assert.match(output, /calldata gas\s+: 24 gas/);
    assert.match(output, /total\s+: 0\.00002390016 ETH/);
  });
});
