import { UsageError } from './cli';

export const CLI_EXIT_CODES = Object.freeze({ success: 0, runtime: 1, usage: 2 });

/** Map CLI failures to conventional process exit codes. */
export function cliExitCode(error: unknown): number {
  return error instanceof UsageError ? CLI_EXIT_CODES.usage : CLI_EXIT_CODES.runtime;
}

/** Format a concise error suitable for stderr. */
export function formatCliError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return `${error instanceof UsageError ? 'usage error' : 'error'}: ${message}\n`;
}
