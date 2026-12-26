#!/usr/bin/env node
'use strict';

const { runCli } = require('../dist/src/cli');

try {
  process.stdout.write(runCli(process.argv.slice(2)));
} catch (error) {
  process.stderr.write(`${error && error.message ? error.message : error}\n`);
  process.exit(1);
}
