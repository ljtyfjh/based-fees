export interface AffordableGasParams {
  /** Balance available for gas, the transferred value and any L1 data fee. */
  balance: bigint;
  /** Gas price used for the estimate, in wei. Must be positive. */
  gasPrice: bigint;
  /** ETH sent with the transaction, in wei. */
  value?: bigint;
  /** Fixed L1 data fee, in wei. */
  l1Fee?: bigint;
}

function assertNonNegative(value: bigint, label: string): void {
  if (value < 0n) throw new RangeError(`${label} must be non-negative`);
}

/**
 * Largest whole gas unit affordable after the transferred value and L1 fee.
 * Returns 0 when the fixed costs already exceed the balance.
 */
export function maxAffordableGas(params: AffordableGasParams): bigint {
  assertNonNegative(params.balance, 'balance');
  assertNonNegative(params.gasPrice, 'gasPrice');
  if (params.gasPrice === 0n) throw new RangeError('gasPrice must be positive');
  const value = params.value ?? 0n;
  const l1Fee = params.l1Fee ?? 0n;
  assertNonNegative(value, 'value');
  assertNonNegative(l1Fee, 'l1Fee');
  const fixedCost = value + l1Fee;
  if (params.balance <= fixedCost) return 0n;
  return (params.balance - fixedCost) / params.gasPrice;
}
