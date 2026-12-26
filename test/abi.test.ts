import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  encodeAddress,
  encodeUint256,
  erc20Allowance,
  erc20Approve,
  erc20BalanceOf,
  erc20Transfer,
  erc20TransferFrom,
} from '../src/abi';

const ALICE = '0x1111111111111111111111111111111111111111';
const BOB = '0x2222222222222222222222222222222222222222';
const PADDED_ALICE = `${'0'.repeat(24)}${ALICE.slice(2)}`;

describe('encodeUint256', () => {
  it('left pads to 32 bytes', () => {
    assert.equal(encodeUint256(0n), '0'.repeat(64));
    assert.equal(encodeUint256(1n), `${'0'.repeat(63)}1`);
    assert.equal(encodeUint256(1_000n), `${'0'.repeat(61)}3e8`);
  });

  it('accepts the maximum value', () => {
    assert.equal(encodeUint256((1n << 256n) - 1n), 'f'.repeat(64));
  });

  it('rejects negative and overflowing values', () => {
    assert.throws(() => encodeUint256(-1n), RangeError);
    assert.throws(() => encodeUint256(1n << 256n), RangeError);
  });
});

describe('encodeAddress', () => {
  it('left pads and lowercases the address', () => {
    assert.equal(encodeAddress(ALICE), PADDED_ALICE);
    assert.equal(encodeAddress(ALICE.toUpperCase().replace('0X', '0x')), PADDED_ALICE);
  });

  it('accepts addresses without the 0x prefix', () => {
    assert.equal(encodeAddress(ALICE.slice(2)), PADDED_ALICE);
  });

  it('rejects malformed addresses', () => {
    assert.throws(() => encodeAddress('0x1234'), RangeError);
    assert.throws(() => encodeAddress(`${ALICE}ff`), RangeError);
    assert.throws(() => encodeAddress('0xzz11111111111111111111111111111111111111'), RangeError);
  });
});

describe('ERC-20 calldata', () => {
  it('encodes transfer', () => {
    const data = erc20Transfer(BOB, 1_000n);
    assert.equal(data, `0xa9059cbb${'0'.repeat(24)}${BOB.slice(2)}${'0'.repeat(61)}3e8`);
    assert.equal(data.length, 2 + 8 + 64 + 64);
  });

  it('encodes transferFrom', () => {
    const data = erc20TransferFrom(ALICE, BOB, 1n);
    assert.equal(data.slice(0, 10), '0x23b872dd');
    assert.equal(data.length, 2 + 8 + 64 * 3);
  });

  it('encodes approve', () => {
    assert.equal(erc20Approve(BOB, 0n), `0x095ea7b3${'0'.repeat(24)}${BOB.slice(2)}${'0'.repeat(64)}`);
  });

  it('encodes balanceOf and allowance', () => {
    assert.equal(erc20BalanceOf(ALICE), `0x70a08231${PADDED_ALICE}`);
    assert.equal(erc20Allowance(ALICE, BOB), `0xdd62ed3e${PADDED_ALICE}${'0'.repeat(24)}${BOB.slice(2)}`);
  });
});
