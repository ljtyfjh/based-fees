import { computeReceiptFee, type ReceiptFeeParams } from './receipt';

export interface FeeAllowanceParams extends ReceiptFeeParams {
  /** Gas limit used to reserve funds before submission. */
  gasLimit: bigint;
  /** Maximum gas price used for the reservation. */
  maxFeePerGas: bigint;
}

export interface FeeAllowanceReconciliation {
  /** gasLimit * maxFeePerGas. */
  reserved: bigint;
  /** Actual execution fee plus L1 fee. */
  actual: bigint;
  /** Reservation no longer needed after execution, excluding the optional L1 fee. */
  unusedExecutionAllowance: bigint;
  /** reserved - actual, including the L1 fee. */
  unspent: bigint;
}

function assertNonNegative(value: bigint, label: string): void {
  if (value < 0n) throw new RangeError(`${label} must be non-negative`);
}

/** Reconcile funds reserved for a transaction with its actual receipt cost. */
export function reconcileFeeAllowance(params: FeeAllowanceParams): FeeAllowanceReconciliation {
  assertNonNegative(params.gasLimit, 'gasLimit');
  assertNonNegative(params.maxFeePerGas, 'maxFeePerGas');
  if (params.gasUsed > params.gasLimit) throw new RangeError('gasUsed cannot exceed gasLimit');
  if (params.effectiveGasPrice > params.maxFeePerGas) {
    throw new RangeError('effectiveGasPrice cannot exceed maxFeePerGas');
  }
  const reserved = params.gasLimit * params.maxFeePerGas;
  const { l2ExecutionFee, total: actual } = computeReceiptFee(params);
  return {
    reserved,
    actual,
    unusedExecutionAllowance: reserved - l2ExecutionFee,
    unspent: reserved - actual,
  };
}
