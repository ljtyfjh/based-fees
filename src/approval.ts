import { isUnlimitedApproval } from './abi';

export type ApprovalFindingCode = 'unlimited-approval' | 'reset-required' | 'allowance-increase';

export interface ApprovalFinding {
  code: ApprovalFindingCode;
  severity: 'info' | 'warning';
  message: string;
}

export interface ApprovalAssessmentParams {
  currentAllowance: bigint;
  nextAllowance: bigint;
  /** Whether the token rejects direct nonzero-to-nonzero allowance changes. */
  resetRequired?: boolean;
}

export interface ApprovalAssessment {
  safe: boolean;
  unlimitedCurrent: boolean;
  unlimitedNext: boolean;
  findings: ApprovalFinding[];
}

/** Assess common ERC-20 approval risks before signing. */
export function assessErc20Approval(params: ApprovalAssessmentParams): ApprovalAssessment {
  if (params.currentAllowance < 0n || params.nextAllowance < 0n) {
    throw new RangeError('allowances must be non-negative');
  }
  const unlimitedCurrent = isUnlimitedApproval(params.currentAllowance);
  const unlimitedNext = isUnlimitedApproval(params.nextAllowance);
  const findings: ApprovalFinding[] = [];
  if (unlimitedNext) {
    findings.push({
      code: 'unlimited-approval',
      severity: 'warning',
      message: 'the new allowance is effectively unlimited',
    });
  }
  if ((params.resetRequired ?? false) && params.currentAllowance > 0n && params.nextAllowance > 0n) {
    findings.push({
      code: 'reset-required',
      severity: 'warning',
      message: 'set the allowance to zero before changing it for this token',
    });
  }
  if (params.nextAllowance > params.currentAllowance && params.currentAllowance > 0n && !unlimitedNext) {
    findings.push({
      code: 'allowance-increase',
      severity: 'info',
      message: 'the new allowance increases the spender’s existing permission',
    });
  }
  return {
    safe: !findings.some((finding) => finding.severity === 'warning'),
    unlimitedCurrent,
    unlimitedNext,
    findings,
  };
}
