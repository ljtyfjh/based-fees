import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CLI_EXIT_CODES, cliExitCode, formatCliError } from '../src/cli-error';
import { UsageError } from '../src/cli';

describe('CLI errors', () => {
  it('uses exit code 2 for usage failures', () => {
    assert.equal(cliExitCode(new UsageError('bad flag')), 2);
    assert.equal(CLI_EXIT_CODES.success, 0);
  });

  it('uses exit code 1 for runtime failures', () => {
    assert.equal(cliExitCode(new Error('io failed')), 1);
    assert.equal(cliExitCode('unknown'), 1);
  });

  it('formats concise stderr messages', () => {
    assert.equal(formatCliError(new UsageError('bad flag')), 'usage error: bad flag\n');
    assert.equal(formatCliError(new Error('io failed')), 'error: io failed\n');
  });
});
