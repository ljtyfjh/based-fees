import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { erc20Allowance, erc20Approve, erc20BalanceOf, erc20Transfer, erc20TransferFrom } from '../src/abi';
import { decodeErc20Call } from '../src/abi-decode';

function makeRandom(seed: bigint): () => bigint {
  let state = seed;
  return () => {
    state = (state * 6_364_136_223_846_793_005n + 1n) & ((1n << 64n) - 1n);
    return state;
  };
}

function randomAddress(random: () => bigint): string {
  return `0x${(random() & ((1n << 160n) - 1n)).toString(16).padStart(40, '0')}`;
}

describe('ERC-20 codec round trips', () => {
  it('round-trips randomized calls and amounts', () => {
    const random = makeRandom(0xbadf00dn);
    for (let i = 0; i < 150; i += 1) {
      const from = randomAddress(random);
      const to = randomAddress(random);
      const amount = random() * random();
      assert.deepEqual(decodeErc20Call(erc20Transfer(to, amount)), { type: 'transfer', to, amount });
      assert.deepEqual(decodeErc20Call(erc20Approve(to, amount)), { type: 'approve', spender: to, amount });
      assert.deepEqual(decodeErc20Call(erc20TransferFrom(from, to, amount)), {
        type: 'transferFrom',
        from,
        to,
        amount,
      });
      assert.deepEqual(decodeErc20Call(erc20BalanceOf(from)), { type: 'balanceOf', owner: from });
      assert.deepEqual(decodeErc20Call(erc20Allowance(from, to)), { type: 'allowance', owner: from, spender: to });
    }
  });

  it('rejects a single-bit mutation in the selector', () => {
    const random = makeRandom(7n);
    const data = erc20Transfer(randomAddress(random), 1n);
    const mutated = `0x${(BigInt(`0x${data.slice(2, 10)}`) ^ 1n).toString(16).padStart(8, '0')}${data.slice(10)}`;
    assert.throws(() => decodeErc20Call(mutated), RangeError);
  });
});
