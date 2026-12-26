import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ERC20_SELECTORS, erc20BatchTransfer, erc20Transfer } from '../src/abi';

const A = '0x1111111111111111111111111111111111111111';
const B = '0x2222222222222222222222222222222222222222';

describe('erc20BatchTransfer', () => {
  it('encodes one transfer per request', () => {
    const batch = erc20BatchTransfer([
      { to: A, amount: 1n },
      { to: B, amount: 2n },
    ]);
    assert.equal(batch.length, 2);
    assert.equal(batch[0], erc20Transfer(A, 1n));
    assert.equal(batch[1], erc20Transfer(B, 2n));
    for (const data of batch) assert.ok(data.startsWith(ERC20_SELECTORS.transfer));
  });

  it('handles an empty batch', () => {
    assert.deepEqual(erc20BatchTransfer([]), []);
  });

  it('propagates encoding errors', () => {
    assert.throws(() => erc20BatchTransfer([{ to: '0x1234', amount: 1n }]), RangeError);
  });
});
