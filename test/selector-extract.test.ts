import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { erc20Allowance, erc20Approve, erc20Transfer } from '../src/abi';
import { functionSelector } from '../src/calldata';

const TO = '0x1111111111111111111111111111111111111111';

describe('functionSelector', () => {
  it('extracts the selector from ERC-20 calldata', () => {
    assert.equal(functionSelector(erc20Transfer(TO, 1n)), '0xa9059cbb');
    assert.equal(functionSelector(erc20Approve(TO, 1n)), '0x095ea7b3');
    assert.equal(functionSelector(erc20Allowance(TO, TO)), '0xdd62ed3e');
  });

  it('accepts hex without the 0x prefix and lowercases it', () => {
    assert.equal(functionSelector('A9059CBB0000'), '0xa9059cbb');
  });

  it('rejects calldata shorter than a selector', () => {
    assert.throws(() => functionSelector('0xa9'), RangeError);
    assert.throws(() => functionSelector('0x'), RangeError);
  });

  it('rejects non-hex input', () => {
    assert.throws(() => functionSelector('0xzzzzzzzz'), RangeError);
  });
});
