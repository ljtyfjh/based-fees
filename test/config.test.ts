import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { computeFeeBreakdown } from '../src/fees';
import { parseEstimateConfig } from '../src/config';

const VALID = JSON.stringify({
  gasUsed: '21000',
  baseFeePerGas: '1000000000',
  maxPriorityFeePerGas: 0,
  l1BaseFee: '20000000000',
  calldata: '0000FF',
});

describe('parseEstimateConfig', () => {
  it('parses decimal strings and normalizes calldata', () => {
    const config = parseEstimateConfig(VALID);
    assert.equal(config.gasUsed, 21_000n);
    assert.equal(config.calldata, '0x0000ff');
    assert.equal(computeFeeBreakdown(config).total, 23_900_160_000_000n);
  });

  it('preserves optional fee parameters', () => {
    const config = parseEstimateConfig(JSON.stringify({ ...JSON.parse(VALID), overhead: '200', scalar: '700000' }));
    assert.equal(config.overhead, 200n);
    assert.equal(config.scalar, 700000n);
  });

  it('rejects missing and malformed numbers', () => {
    assert.throws(() => parseEstimateConfig('{}'), /gasUsed/);
    assert.throws(() => parseEstimateConfig(JSON.stringify({ ...JSON.parse(VALID), gasUsed: '2.5' })), TypeError);
    assert.throws(() => parseEstimateConfig(JSON.stringify({ ...JSON.parse(VALID), gasUsed: -1 })), TypeError);
  });

  it('rejects unknown fields and invalid calldata', () => {
    assert.throws(() => parseEstimateConfig(JSON.stringify({ ...JSON.parse(VALID), gasUsd: 1 })), /unknown estimate/);
    assert.throws(() => parseEstimateConfig(JSON.stringify({ ...JSON.parse(VALID), calldata: '0xzz' })), TypeError);
  });
});
