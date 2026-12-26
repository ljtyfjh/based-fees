import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ERC20_SELECTORS, erc20Allowance, erc20Approve, erc20BalanceOf, erc20Transfer, erc20TransferFrom } from '../src/abi';

/**
 * Regression vectors: the ERC-20 selectors are part of the ABI and must never
 * change. Each vector is written as a literal so a refactor cannot silently
 * derive a different value.
 */
const VECTORS: Array<[keyof typeof ERC20_SELECTORS, string]> = [
  ['transfer', '0xa9059cbb'],
  ['transferFrom', '0x23b872dd'],
  ['approve', '0x095ea7b3'],
  ['balanceOf', '0x70a08231'],
  ['allowance', '0xdd62ed3e'],
];

describe('ERC-20 selector vectors', () => {
  it('matches the published selectors', () => {
    for (const [name, selector] of VECTORS) {
      assert.equal(ERC20_SELECTORS[name], selector, `${name} selector changed`);
    }
  });

  it('every encoder emits its selector as a prefix', () => {
    const owner = '0x1111111111111111111111111111111111111111';
    const spender = '0x2222222222222222222222222222222222222222';
    const samples: Array<[keyof typeof ERC20_SELECTORS, string]> = [
      ['transfer', erc20Transfer(spender, 1n)],
      ['transferFrom', erc20TransferFrom(owner, spender, 1n)],
      ['approve', erc20Approve(spender, 1n)],
      ['balanceOf', erc20BalanceOf(owner)],
      ['allowance', erc20Allowance(owner, spender)],
    ];
    for (const [name, calldata] of samples) {
      assert.ok(calldata.startsWith(VECTORS.find(([n]) => n === name)?.[1] ?? 'MISSING'));
      assert.equal((calldata.length - 10) % 64, 0, `${name} arguments must be whole words`);
    }
  });
});
