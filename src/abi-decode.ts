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

export type DecodedErc20Call =
  | ({ type: 'transfer' } & DecodedErc20Transfer)
  | ({ type: 'approve' } & DecodedErc20Approval)
  | { type: 'transferFrom'; from: string; to: string; amount: bigint }
  | { type: 'balanceOf'; owner: string }
  | { type: 'allowance'; owner: string; spender: string };

/** Identify and decode every ERC-20 call supported by this package. */
export function decodeErc20Call(data: string): DecodedErc20Call {
  const normalized = normalizeHex(data);
  const selector = normalized.slice(0, 10);
  switch (selector) {
    case ERC20_SELECTORS.transfer:
      return { type: 'transfer', ...decodeErc20Transfer(normalized) };
    case ERC20_SELECTORS.approve:
      return { type: 'approve', ...decodeErc20Approve(normalized) };
    case ERC20_SELECTORS.transferFrom: {
      const words = decodeCall(normalized, selector, 3);
      return {
        type: 'transferFrom',
        from: decodeAddress(words[0] ?? ''),
        to: decodeAddress(words[1] ?? ''),
        amount: decodeUint256(words[2] ?? ''),
      };
    }
    case ERC20_SELECTORS.balanceOf: {
      const words = decodeCall(normalized, selector, 1);
      return { type: 'balanceOf', owner: decodeAddress(words[0] ?? '') };
    }
    case ERC20_SELECTORS.allowance: {
      const words = decodeCall(normalized, selector, 2);
      return {
        type: 'allowance',
        owner: decodeAddress(words[0] ?? ''),
        spender: decodeAddress(words[1] ?? ''),
      };
    }
    default:
      throw new RangeError(`unsupported ERC-20 selector: ${selector}`);
  }
}
