import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';

const packageRoot = resolve(__dirname, '../..');
const executable = join(packageRoot, 'bin/based-fees.js');

function runBinary(args: string[]) {
  const result = spawnSync(process.execPath, [executable, ...args], {
    encoding: 'utf8',
  });
  assert.ifError(result.error);
  return result;
}

describe('based-fees executable', () => {
  it('reports the package version', () => {
    const manifest = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as { version: string };
    const result = runBinary(['--version']);

    assert.equal(result.status, 0);
    assert.equal(result.stdout, `${manifest.version}\n`);
    assert.equal(result.stderr, '');
  });

  it('runs approval assessments through the real Node entry point', () => {
    const result = runBinary([
      'approve-check',
      '--current', '10',
      '--next', '20',
      '--reset-required',
      '--json',
    ]);
    const assessment = JSON.parse(result.stdout) as {
      safe: boolean;
      findings: Array<{ code: string }>;
    };

    assert.equal(result.status, 0);
    assert.equal(assessment.safe, false);
    assert.ok(assessment.findings.some((finding) => finding.code === 'reset-required'));
  });

  it('returns a usage exit code and writes errors to stderr', () => {
    const result = runBinary(['approve-check', '--current', '0']);

    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^usage error:/);
  });
});
