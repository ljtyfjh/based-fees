#!/usr/bin/env node
'use strict';

const { runCli } = require('../dist/src/cli');
const { version } = require('../package.json');
const fs = require('node:fs');

try {
  process.stdout.write(runCli(process.argv.slice(2), {
    version,
    readFile: (path) => fs.readFileSync(path === '-' ? 0 : path, 'utf8'),
  }));
} catch (error) {
  process.stderr.write(`${error && error.message ? error.message : error}\n`);
  process.exit(1);
}
