import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, it } from 'node:test';

const packageRoot = resolve(__dirname, '../..');
const manifest = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as {
  main: string;
  types: string;
  bin: Record<string, string>;
  files: string[];
  dependencies?: Record<string, string>;
};

describe('package publication manifest', () => {
  it('points to library and type declarations produced by the build', () => {
    assert.ok(existsSync(join(packageRoot, manifest.main)), 'main entry point must exist');
    assert.ok(existsSync(join(packageRoot, manifest.types)), 'type declarations must exist');
    assert.ok(manifest.files.includes('dist/src'));
  });

  it('ships an executable CLI entry point', () => {
    const binary = manifest.bin['based-fees'];
    assert.ok(binary);
    const binaryPath = join(packageRoot, binary);
    assert.ok(existsSync(binaryPath));
    assert.equal(readFileSync(binaryPath, 'utf8').split('\n')[0], '#!/usr/bin/env node');
    assert.ok(manifest.files.includes('bin'));
  });

  it('keeps the published library free of runtime dependencies', () => {
    assert.equal(manifest.dependencies, undefined);
  });
});
