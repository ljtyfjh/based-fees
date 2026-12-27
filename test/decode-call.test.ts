import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { erc20Allowance, erc20Approve, erc20BalanceOf, erc20Transfer, erc20TransferFrom } from '../src/abi';
import { decodeErc20Call } from '../src/abi-decode';

const A = '0x1111111111111111111111111111111111111111';
const B = '0x2222222222222222222222222222222222222222';

describe('decodeErc20Call', () => {
  it('identifies transfer and approve', () => {
    assert.deepEqual(decodeErc20Call(erc20Transfer(A, 1n)), { type: 'transfer', to: A, amount: 1n });
    assert.deepEqual(decodeErc20Call(erc20Approve(B, 2n)), { type: 'approve', spender: B, amount: 2n });
  });

  it('decodes transferFrom', () => {
    assert.deepEqual(decodeErc20Call(erc20TransferFrom(A, B, 3n)), {
      type: 'transferFrom',
      from: A,
      to: B,
      amount: 3n,
    });
  });

  it('decodes read-only calls', () => {
    assert.deepEqual(decodeErc20Call(erc20BalanceOf(A)), { type: 'balanceOf', owner: A });
    assert.deepEqual(decodeErc20Call(erc20Allowance(A, B)), { type: 'allowance', owner: A, spender: B });
  });

  it('rejects unknown selectors and malformed calldata', () => {
    assert.throws(() => decodeErc20Call(`0x12345678${'0'.repeat(64)}`), /unsupported ERC-20 selector/);
    assert.throws(() => decodeErc20Call(`${erc20BalanceOf(A)}00`), RangeError);
    assert.throws(() => decodeErc20Call('0xzz'), RangeError);
  });
});
