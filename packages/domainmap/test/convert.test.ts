// Converts the DomainMap 0.9 examples and a dataset that uses every DomainMap member to OECM, and
// checks that the model is valid, that every exporter takes it, and that converting it back gives
// the dataset again.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { MemoryLoader, resolveRoot, validateResolved, type ModelResult } from '@oecm/core';
import { EXPORTERS } from '@oecm/export';
import { describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import { ConversionError, toDataset, toOecm, type Json } from '../src/index.ts';

const fixtures = fileURLToPath(new URL('fixtures/', import.meta.url));
const schema = JSON.parse(readFileSync(join(fixtures, 'dataset.schema.json'), 'utf8')) as Json;
const ajv = new Ajv2020({ strict: false, allErrors: true });
const validDataset = ajv.compile(schema);

const DATASETS = [
  ...readdirSync(join(fixtures, 'examples')).map((name) => join('examples', name)),
  'every-member.dataset.yaml',
];

function read(name: string): Json {
  return parse(readFileSync(join(fixtures, name), 'utf8')) as Json;
}

function expectDataset(dataset: Json): void {
  validDataset(dataset);
  expect(validDataset.errors ?? []).toEqual([]);
}

async function load(model: Json): Promise<ModelResult> {
  const uri = 'file:///models/oecm.yaml';
  const loader = new MemoryLoader({ [uri]: stringify(model) });
  return validateResolved(await resolveRoot(uri, { loader }));
}

const KEY_ORDER = ['primary', 'unique', 'foreign'];

/**
 * The dataset as the conversion gives it back: with the default direction of interactions written,
 * and with the keys of each structure in the order primary, unique, foreign, which OECM keeps
 * apart. Neither changes what the dataset says.
 */
function normalized(dataset: Json): Json {
  const copy = structuredClone(dataset);
  delete copy['$schema'];
  for (const interaction of (copy['interactions'] ?? []) as Json[]) {
    interaction['direction'] ??= 'source-to-target';
  }
  for (const store of (copy['dataStores'] ?? []) as Json[]) {
    for (const snapshot of (store['snapshots'] ?? []) as Json[]) {
      for (const structure of snapshot['structures'] as Json[]) {
        const keys = structure['keys'] as Json[] | undefined;
        keys?.sort(
          (a, b) => KEY_ORDER.indexOf(a['kind'] as string) - KEY_ORDER.indexOf(b['kind'] as string),
        );
      }
    }
  }
  return copy;
}

describe.each(DATASETS)('%s', (name) => {
  const dataset = read(name);

  it('is a valid DomainMap dataset', () => {
    expectDataset(dataset);
  });

  it('converts to a valid OECM model that every exporter takes', async () => {
    const result = await load(toOecm(dataset));
    expect(result.diagnostics).toEqual([]);
    expect(result.normalized).toBeDefined();
    for (const exporter of Object.values(EXPORTERS)) {
      expect(() => exporter.export(result), exporter.id).not.toThrow();
    }
  });

  it('converts back to the same dataset', () => {
    const back = toDataset(toOecm(dataset));
    expectDataset(back);
    expect(back).toEqual(normalized(dataset));
  });
});

describe('every-member dataset', () => {
  it('uses every member that the DomainMap schema defines', () => {
    const used = new Set<string>();
    const walk = (value: unknown): void => {
      if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object') {
        for (const [key, member] of Object.entries(value)) {
          used.add(key);
          walk(member);
        }
      }
    };
    walk(read('every-member.dataset.yaml'));
    const missing: string[] = [];
    const definitions = { root: schema, ...(schema['$defs'] as Record<string, Json>) };
    for (const [definition, value] of Object.entries(definitions)) {
      for (const key of Object.keys((value['properties'] ?? {}) as Json)) {
        if (!used.has(key)) missing.push(`${definition}.${key}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe('members without a place', () => {
  const base = { specVersion: '0.9', dataset: { id: 'd', name: 'D' } };

  it('fails on a member that DomainMap does not define', () => {
    expect(() => toOecm({ ...base, domains: [{ id: 'a', name: 'A', owner: 'x' }] })).toThrow(
      new ConversionError('/domains/0/owner: has no place in the other format'),
    );
  });

  it('fails on an OECM member that DomainMap has no place for', () => {
    const model = toOecm({ ...base, domains: [{ id: 'a', name: 'A' }] });
    (model['domains'] as Json)['a'] = { name: 'A', owner: 'team' };
    expect(() => toDataset(model)).toThrow(
      new ConversionError('/domains/a/owner: has no place in the other format'),
    );
  });

  it('keeps extensions', () => {
    const dataset = {
      ...base,
      dataset: { ...base.dataset, 'x-acme': { a: 1 } },
      systems: [
        {
          id: 's',
          name: 'S',
          'x-acme-tier': 1,
          links: [{ label: 'L', url: 'https://example.com', 'x-acme': true }],
        },
      ],
    };
    const model = toOecm(dataset);
    expect(model['x-acme']).toEqual({ a: 1 });
    expect((model['systems'] as Json)['s']).toEqual({
      name: 'S',
      links: [{ title: 'L', url: 'https://example.com', 'x-acme': true }],
      'x-acme-tier': 1,
    });
    expect(toDataset(model)).toEqual(dataset);
  });
});
