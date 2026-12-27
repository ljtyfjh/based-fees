import { decodeAddress, decodeUint256, ERC20_SELECTORS } from './abi';
import { normalizeHex } from './calldata';

export interface DecodedErc20Transfer {
  to: string;
  amount: bigint;
}

function decodeCall(data: string, selector: string, words: number): string[] {
  const normalized = normalizeHex(data);
  const expectedLength = 10 + words * 64;
  if (normalized.length !== expectedLength || !normalized.startsWith(selector)) {
    throw new RangeError(`expected ${selector} calldata with ${words} argument word(s)`);
  }
  return Array.from({ length: words }, (_, index) => normalized.slice(10 + index * 64, 10 + (index + 1) * 64));
}

/** Decode `transfer(address,uint256)` calldata and reject trailing data. */
export function decodeErc20Transfer(data: string): DecodedErc20Transfer {
  const words = decodeCall(data, ERC20_SELECTORS.transfer, 2);
  return { to: decodeAddress(words[0] ?? ''), amount: decodeUint256(words[1] ?? '') };
}

export interface DecodedErc20Approval {
  spender: string;
  amount: bigint;
}

/** Decode `approve(address,uint256)` calldata. */
export function decodeErc20Approve(data: string): DecodedErc20Approval {
  const words = decodeCall(data, ERC20_SELECTORS.approve, 2);
  return { spender: decodeAddress(words[0] ?? ''), amount: decodeUint256(words[1] ?? '') };
}
