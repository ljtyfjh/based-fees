import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { erc20Transfer } from '../src/abi';
import { decodeErc20Transfer } from '../src/abi-decode';

const TO = '0x1111111111111111111111111111111111111111';

describe('decodeErc20Transfer', () => {
  it('round-trips transfer calldata', () => {
    assert.deepEqual(decodeErc20Transfer(erc20Transfer(TO, 1_000n)), { to: TO, amount: 1_000n });
  });

  it('accepts uppercase hex without a prefix', () => {
    const data = erc20Transfer(TO, 7n).slice(2).toUpperCase();
    assert.deepEqual(decodeErc20Transfer(data), { to: TO, amount: 7n });
  });

  it('rejects a different selector', () => {
    const data = `0x095ea7b3${erc20Transfer(TO, 1n).slice(10)}`;
    assert.throws(() => decodeErc20Transfer(data), RangeError);
  });

  it('rejects truncated and trailing calldata', () => {
    const data = erc20Transfer(TO, 1n);
    assert.throws(() => decodeErc20Transfer(data.slice(0, -2)), RangeError);
    assert.throws(() => decodeErc20Transfer(`${data}00`), RangeError);
  });
});
