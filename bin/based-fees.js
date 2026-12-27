#!/usr/bin/env node
'use strict';

const { runCli } = require('../dist/src/cli');
const { cliExitCode, formatCliError } = require('../dist/src/cli-error');
const { version } = require('../package.json');
const fs = require('node:fs');

try {
  process.stdout.write(runCli(process.argv.slice(2), {
    version,
    readFile: (path) => fs.readFileSync(path === '-' ? 0 : path, 'utf8'),
  }));
} catch (error) {
  process.stderr.write(formatCliError(error));
  process.exitCode = cliExitCode(error);
}
