import { calldataGas } from './calldata';
import { erc20BatchTransfer, type Erc20TransferRequest } from './abi';

export interface Erc20BatchSummary {
  count: number;
  /** Sum of every transfer amount, in the token's smallest unit. */
  totalAmount: bigint;
  calldata: string[];
  totalCalldataBytes: number;
  totalCalldataGas: bigint;
}

/** Encode and summarize a multisend batch without losing per-call calldata. */
export function summarizeErc20Batch(transfers: readonly Erc20TransferRequest[]): Erc20BatchSummary {
  const calldata = erc20BatchTransfer(transfers);
  let totalAmount = 0n;
  let totalCalldataBytes = 0;
  let totalCalldataGas = 0n;
  for (let index = 0; index < transfers.length; index += 1) {
    totalAmount += transfers[index]?.amount ?? 0n;
    const data = calldata[index] ?? '0x';
    totalCalldataBytes += (data.length - 2) / 2;
    totalCalldataGas += calldataGas(data);
  }
  return { count: transfers.length, totalAmount, calldata, totalCalldataBytes, totalCalldataGas };
}
