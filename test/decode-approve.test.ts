import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { erc20Approve, erc20Transfer, MAX_UINT256 } from '../src/abi';
import { decodeErc20Approve } from '../src/abi-decode';

const SPENDER = '0x2222222222222222222222222222222222222222';
const TO = '0x1111111111111111111111111111111111111111';

describe('decodeErc20Approve', () => {
  it('decodes limited and unlimited approvals', () => {
    assert.deepEqual(decodeErc20Approve(erc20Approve(SPENDER, 1n)), { spender: SPENDER, amount: 1n });
    assert.equal(decodeErc20Approve(erc20Approve(SPENDER, MAX_UINT256)).amount, MAX_UINT256);
  });

  it('rejects transfer calldata', () => {
    assert.throws(() => decodeErc20Approve(erc20Transfer(TO, 1n)), RangeError);
  });

  it('rejects malformed words and extra data', () => {
    assert.throws(() => decodeErc20Approve(`0x095ea7b3${'0'.repeat(128)}00`), RangeError);
    assert.throws(() => decodeErc20Approve('0x095ea7b3'), RangeError);
  });
});
