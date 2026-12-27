export interface BudgetAllocationParams {
  /** Total amount to distribute, in wei or any other integer unit. */
  budget: bigint;
  /** Relative weights for each recipient. */
  weights: readonly bigint[];
}

/**
 * Allocate a budget proportionally using largest remainders.
 * Every unit is assigned exactly once and ties are resolved by input order.
 */
export function allocateBudget(params: BudgetAllocationParams): bigint[] {
  if (params.budget < 0n) throw new RangeError('budget must be non-negative');
  const totalWeight = params.weights.reduce((sum, weight) => {
    if (weight < 0n) throw new RangeError('weights must be non-negative');
    return sum + weight;
  }, 0n);
  if (totalWeight === 0n) {
    if (params.budget > 0n) throw new RangeError('at least one weight must be positive');
    return params.weights.map(() => 0n);
  }

  const parts = params.weights.map((weight, index) => {
    const numerator = params.budget * weight;
    return { index, amount: numerator / totalWeight, remainder: numerator % totalWeight };
  });
  let assigned = parts.reduce((sum, part) => sum + part.amount, 0n);
  const order = [...parts].sort((a, b) => {
    if (a.remainder !== b.remainder) return a.remainder > b.remainder ? -1 : 1;
    return a.index - b.index;
  });
  const allocations = parts.map((part) => part.amount);
  for (const part of order) {
    if (assigned >= params.budget) break;
    allocations[part.index] = (allocations[part.index] ?? 0n) + 1n;
    assigned += 1n;
  }
  return allocations;
}
