#!/usr/bin/env node
// Usage: domainmap-to-oecm <dataset.yaml> [--reverse]
// Writes the OECM model of a DomainMap dataset as YAML; with --reverse, the dataset of a model.

import { readFile } from 'node:fs/promises';
import { parse, stringify } from 'yaml';
import { ConversionError, toDataset, toOecm, type Json } from './index.ts';

const args = process.argv.slice(2);
const reverse = args.includes('--reverse');
const file = args.find((arg) => !arg.startsWith('--'));
if (file === undefined) {
  process.stderr.write('usage: domainmap-to-oecm <file> [--reverse]\n');
  process.exit(2);
}
try {
  const input = parse(await readFile(file, 'utf8')) as Json;
  process.stdout.write(stringify(reverse ? toDataset(input) : toOecm(input), { lineWidth: 0 }));
} catch (error) {
  if (!(error instanceof ConversionError)) throw error;
  process.stderr.write(`${file}: ${error.message}\n`);
  process.exit(1);
}
