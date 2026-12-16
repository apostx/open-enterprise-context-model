// Converts a DomainMap 0.9 dataset to an OECM 0.1 model. Every member of the dataset is placed in
// the model, and toDataset gives the dataset back; a member without a place fails the conversion.

import { SPEC_VERSION } from '@oecm/core';
import { compact, ConversionError, nonEmpty, Reader, type Json } from './reader.ts';

/** The DomainMap version the conversion reads. */
export const DOMAINMAP_VERSION = '0.9';

/** The kinds of technology a DomainMap technology names, in the order written. */
export const TECHNOLOGY_KINDS = ['language', 'runtime', 'framework', 'product'] as const;

/** DomainMap snapshot origins by OECM snapshot origin. */
export const ORIGINS = {
  migrations: 'expected',
  export: 'captured',
  documentation: 'documented',
  inferred: 'inferred',
} as const;

/** DomainMap interaction directions by OECM data flow; unknown has none. */
export const DIRECTIONS = { 'source-to-target': 'to-target', bidirectional: 'both' } as const;

/** Converts a dataset; throws ConversionError on a member that has no place in OECM. */
export function toOecm(dataset: Json): Json {
  return new ToOecm(dataset).run();
}

class ToOecm {
  readonly #root: Reader;
  readonly #model: Json = {};
  readonly #ids = new Set<string>();
  readonly #topics = new Map<string, string>();

  constructor(dataset: Json) {
    this.#root = new Reader(dataset, '');
  }

  run(): Json {
    const root = this.#root;
    const version = root.need('specVersion');
    if (version !== DOMAINMAP_VERSION) {
      throw new ConversionError(`/specVersion: ${String(version)} is not ${DOMAINMAP_VERSION}`);
    }
    root.get('$schema');
    this.#collectIds();
    this.#model['oecm'] = SPEC_VERSION;
    this.#dataset(root.child('dataset') ?? new Reader({}, '/dataset'));
    this.#glossary();
    this.#each('domains', 'domains', (item) =>
      compact({
        name: item.get('name'),
        description: item.get('description'),
        parent: item.get('parentId'),
        tags: item.get('tags'),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#each('environments', 'environments', (item) =>
      compact({
        name: item.get('name'),
        kind: item.get('kind'),
        description: item.get('description'),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#each('repositories', 'repositories', (item) =>
      compact({
        name: item.get('name'),
        url: item.get('url'),
        defaultBranch: item.get('defaultBranch'),
        description: item.get('description'),
        tags: item.get('tags'),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#each('systems', 'systems', (item) =>
      compact({
        name: item.get('name'),
        summary: item.get('purpose'),
        description: item.get('description'),
        domain: item.get('domainId'),
        repositories: item.get('repositoryIds'),
        aliases: item.get('aliases'),
        citations: citations(item.get('sourceIds')),
        links: links(item),
        tags: item.get('tags'),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#each('components', 'components', (item) => this.#component(item));
    this.#each('deploymentResources', 'resources', (item) =>
      compact({
        name: item.get('name'),
        kind: item.get('kind'),
        provider: item.get('provider'),
        parent: item.get('parentId'),
        environment: item.get('environmentId'),
        description: item.get('description'),
        infrastructureNames: item.get('infrastructureIds'),
        tags: item.get('tags'),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#each('deployments', 'deployments', (item) =>
      compact({
        component: item.get('componentId'),
        resources: [item.need('resourceId')],
        environment: item.get('environmentId'),
        version: item.get('version'),
        description: item.get('description'),
      }),
    );
    this.#each('logSources', 'logSources', (item) =>
      compact({
        platform: item.get('system'),
        kind: item.get('kind'),
        field: item.get('field'),
        writers: item
          .children('writers')
          .map((writer) =>
            close(writer, { subject: writer.get('componentId'), value: writer.get('value') }),
          ),
        locations: item.children('names').map((name) =>
          close(name, {
            name: name.get('name'),
            ...presence(name),
            url: name.get('url'),
          }),
        ),
        description: item.get('description'),
        links: links(item),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#each('interactions', 'interactions', (item) => this.#interaction(item));
    this.#each('relationships', 'relationships', (item) =>
      compact({
        type: item.get('kind'),
        source: item.get('sourceId'),
        target: item.get('targetId'),
        description: item.get('description'),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#each('flows', 'flows', (item) =>
      compact({
        name: item.get('name'),
        description: item.get('description'),
        trigger: item.get('trigger'),
        ...presence(item),
        steps: item.children('steps').map((step) => this.#step(step)),
        phases: optional(item, 'phases', (phase) =>
          close(phase, {
            id: phase.get('id'),
            name: phase.get('name'),
            description: phase.get('description'),
            start: phase.get('startStepId'),
          }),
        ),
        tags: item.get('tags'),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#each('documents', 'documents', (item) =>
      compact({
        name: item.get('name'),
        format: item.get('format'),
        formatVersion: item.get('formatVersion'),
        version: item.get('documentVersion'),
        mediaType: item.get('mediaType'),
        content: item.get('content'),
        citations: citations(single(item.get('sourceId'))),
        description: item.get('description'),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#dataStores();
    this.#each('sources', 'sources', (item) =>
      compact({
        kind: item.get('kind'),
        repository: item.get('repositoryId'),
        revision: item.get('commit'),
        version: item.get('version'),
        path: item.get('path'),
        document: item.get('documentId'),
        url: item.get('url'),
        capturedAt: item.get('capturedAt'),
        description: item.get('description'),
      }),
    );
    const extensions = root.done();
    const first = Object.keys(extensions)[0];
    if (first !== undefined) {
      throw new ConversionError(`/${first}: extensions of the dataset go in /dataset`);
    }
    return this.#model;
  }

  /** The identifiers of the dataset, which generated topic identifiers must not take. */
  #collectIds(): void {
    for (const value of Object.values(this.#root.value)) {
      if (!Array.isArray(value)) continue;
      for (const item of value as Json[]) {
        if (typeof item['id'] === 'string') this.#ids.add(item['id']);
        for (const key of ['entities', 'snapshots']) {
          for (const nested of (item[key] ?? []) as Json[]) {
            if (typeof nested['id'] === 'string') this.#ids.add(nested['id']);
          }
        }
      }
    }
  }

  #dataset(info: Reader): void {
    const generator = info.child('generator');
    Object.assign(
      this.#model,
      compact({
        id: info.get('id'),
        name: info.get('name'),
        description: info.get('description'),
        revision: info.get('revision'),
        generatedAt: info.get('generatedAt'),
        generator:
          generator &&
          close(generator, { name: generator.get('name'), version: generator.get('version') }),
      }),
      info.done(),
    );
  }

  /** Adds one entity of each item of a dataset collection to a model collection. */
  #each(from: string, to: string, convert: (item: Reader) => Json): void {
    for (const item of this.#root.children(from)) this.#add(to, item, convert(item));
  }

  #add(collection: string, item: Reader, entity: Json): void {
    const id = item.need<string>('id');
    const target = (this.#model[collection] ??= {}) as Json;
    if (id in target) throw new ConversionError(`${item.path}/id: "${id}" is defined twice`);
    target[id] = { ...entity, ...item.done() };
  }

  #glossary(): void {
    this.#each('glossary', 'terms', (item) =>
      compact({
        name: item.get('term'),
        definition: item.get('definition'),
        aliases: item.get('synonyms'),
        about: item.get('relatedIds'),
        topics: item.get<string[]>('topics')?.map((topic) => this.#topic(topic)),
        scope: item.get('scope'),
        level: item.get('level'),
        formerIds: item.get('formerIds'),
      }),
    );
  }

  /** The topic entity of a topic name, made on first use. */
  #topic(name: string): string {
    const known = this.#topics.get(name);
    if (known !== undefined) return known;
    const base =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'topic';
    let id = base.slice(0, 60);
    for (let suffix = 2; this.#ids.has(id); suffix++) id = `${base.slice(0, 56)}-${suffix}`;
    this.#ids.add(id);
    this.#topics.set(name, id);
    ((this.#model['topics'] ??= {}) as Json)[id] = { name };
    return id;
  }

  #component(item: Reader): Json {
    const coverage = item.get('coverage');
    const note = item.get('coverageNote');
    return compact({
      name: item.get('name'),
      kind: item.get('kind'),
      summary: item.get('purpose'),
      description: item.get('description'),
      responsibilities: item.get('responsibilities'),
      technologies: technologies(item.child('technology')),
      domain: item.get('domainId'),
      system: item.get('systemId'),
      parent: item.get('parentId'),
      repositories: item.get('repositoryIds'),
      aliases: item.get('aliases'),
      codenames: item.get('codenames'),
      infrastructureNames: item.get('infrastructureIds'),
      coverage:
        coverage === undefined && note === undefined
          ? undefined
          : compact({ level: coverage, note }),
      lifecycle: item.get('lifecycle'),
      peripheral: item.get('peripheral'),
      ...presence(item),
      citations: citations(item.get('sourceIds')),
      documentation: optional(item, 'documentation', locator),
      links: links(item),
      tags: item.get('tags'),
      formerIds: item.get('formerIds'),
    });
  }

  #interaction(item: Reader): Json {
    const direction = item.get<string>('direction') ?? 'source-to-target';
    const protocol = item.need<string>('protocol');
    const pattern = item.need<string>('pattern');
    return compact({
      source: item.get('sourceId'),
      target: item.get('targetId'),
      name: item.get('name'),
      description: item.get('description'),
      protocol: protocol === 'unknown' ? undefined : protocol,
      pattern: pattern === 'unknown' ? undefined : pattern,
      dataFlow: DIRECTIONS[direction as keyof typeof DIRECTIONS],
      documentation: optional(item, 'targets', locator),
      ...presence(item),
      correlatesWith: item.get('correlatesWith'),
      dataAccess: optional(item, 'dataAccess', (access) =>
        close(access, {
          table: access.get('entityId'),
          mode: access.get('mode'),
          description: access.get('description'),
        }),
      ),
      tags: item.get('tags'),
      formerIds: item.get('formerIds'),
    });
  }

  #step(step: Reader): Json {
    const kind = step.need<string>('type');
    const common = {
      kind,
      id: step.get('id'),
      ...presence(step),
      description: step.get('description'),
    };
    const failure = (key: string): Json | undefined => {
      const path = step.child(key);
      return (
        path &&
        close(path, {
          description: path.get('description'),
          steps: path.children('steps').map((nested) => this.#step(nested)),
        })
      );
    };
    const retry = (): Json | undefined => {
      const policy = step.child('retry');
      return (
        policy &&
        close(policy, {
          maxAttempts: policy.get('maxAttempts'),
          backoff: policy.get('backoff'),
          description: policy.get('description'),
        })
      );
    };
    let members: Json;
    switch (kind) {
      case 'interaction':
        members = {
          interaction: step.get('interactionId'),
          leg: step.get('leg'),
          asyncBoundary: step.get('asyncBoundary'),
          retry: retry(),
          onFailure: failure('onFailure'),
        };
        break;
      case 'action':
        members = {
          performer: step.get('componentId'),
          asyncBoundary: step.get('asyncBoundary'),
          retry: retry(),
          onFailure: failure('onFailure'),
        };
        break;
      case 'choice':
        members = {
          branches: step.children('branches').map((branch) =>
            close(branch, {
              condition: branch.get('condition'),
              steps: branch.children('steps').map((nested) => this.#step(nested)),
            }),
          ),
        };
        break;
      case 'parallel':
        members = {
          branches: step.children('branches').map((branch) =>
            close(branch, {
              name: branch.get('name'),
              steps: branch.children('steps').map((nested) => this.#step(nested)),
            }),
          ),
        };
        break;
      case 'wait':
        members = { timeout: step.get('timeout'), onTimeout: failure('onFailure') };
        break;
      case 'subflow':
        members = { flow: step.get('flowId') };
        break;
      case 'end':
        members = { outcome: step.get('outcome') };
        break;
      default:
        throw new ConversionError(`${step.path}/type: unknown step type "${kind}"`);
    }
    return close(step, { ...common, ...members });
  }

  #dataStores(): void {
    for (const store of this.#root.children('dataStores')) {
      const id = store.need<string>('id');
      for (const entity of store.children('entities')) {
        this.#add(
          'tables',
          entity,
          compact({
            name: entity.get('name'),
            store: id,
            kind: entity.get('kind'),
            schema: entity.get('namespace'),
            description: entity.get('description'),
            formerIds: entity.get('formerIds'),
          }),
        );
      }
      for (const snapshot of store.children('snapshots')) {
        this.#add('dataSnapshots', snapshot, this.#snapshot(snapshot, id));
      }
      this.#add(
        'dataStores',
        store,
        compact({
          provider: store.get('componentId'),
          engine: store.get('engine'),
          engineVersion: store.get('engineVersion'),
          description: store.get('description'),
          formerIds: store.get('formerIds'),
        }),
      );
    }
  }

  #snapshot(snapshot: Reader, store: string): Json {
    const origin = snapshot.need<keyof typeof ORIGINS>('origin');
    if (!(origin in ORIGINS)) {
      throw new ConversionError(`${snapshot.path}/origin: unknown origin "${origin}"`);
    }
    const bases: Json[] = [];
    const tables = snapshot
      .children('structures')
      .map((structure, index) => structureOf(structure, `/tables/${index}`, bases));
    return compact({
      store,
      origin: ORIGINS[origin],
      environment: snapshot.get('environmentId'),
      capturedAt: snapshot.get('capturedAt'),
      description: snapshot.get('description'),
      citations: nonEmpty([...(citations(single(snapshot.get('sourceId'))) ?? []), ...bases]),
      tables,
    });
  }
}

/** The structure of one entity. Bases of fields and relations become citations of the snapshot. */
function structureOf(structure: Reader, pointer: string, bases: Json[]): Json {
  const columns = optional(structure, 'fields', (field, index) => {
    const basis = field.get('basis');
    if (basis !== undefined) bases.push({ basis, about: [`${pointer}/columns/${index}`] });
    const value = field.get<string>('default');
    return close(field, {
      name: field.get('name'),
      type: field.get('type'),
      nullable: field.get('nullable'),
      ...(value === undefined ? {} : value === '' ? { default: '' } : { defaultExpression: value }),
      description: field.get('description'),
    });
  });
  let primaryKey: Json | undefined;
  const uniqueKeys: Json[] = [];
  const relations: Json[] = [];
  for (const key of structure.children('keys')) {
    const kind = key.need<string>('kind');
    const members = { columns: key.get('fields'), name: key.get('name') };
    if (kind === 'foreign') {
      const target = key.child('references');
      if (!target) throw new ConversionError(`${key.path}: a foreign key without references`);
      relations.push(
        close(key, {
          name: key.get('name'),
          columns: key.get('fields'),
          ...reference(target),
          description: key.get('description'),
        }),
      );
      continue;
    }
    if (key.get('references') !== undefined) {
      throw new ConversionError(`${key.path}/references: only foreign keys reference`);
    }
    const written = close(key, { ...members, description: key.get('description') });
    if (kind === 'unique') uniqueKeys.push(written);
    else if (kind !== 'primary') throw new ConversionError(`${key.path}/kind: unknown "${kind}"`);
    else if (primaryKey) throw new ConversionError(`${key.path}: a second primary key`);
    else primaryKey = written;
  }
  for (const relation of structure.children('relations')) {
    const basis = relation.get('basis');
    if (basis !== undefined) {
      bases.push({ basis, about: [`${pointer}/relations/${relations.length}`] });
    }
    relations.push(
      close(relation, {
        name: relation.get('name'),
        columns: relation.get('fields'),
        ...reference(relation.child('references')!),
        cardinality: relation.get('cardinality'),
        enforced: false,
        description: relation.get('description'),
      }),
    );
  }
  return close(structure, {
    table: structure.get('entityId'),
    columns,
    primaryKey,
    uniqueKeys: nonEmpty(uniqueKeys),
    indexes: optional(structure, 'indexes', (index) =>
      close(index, {
        name: index.get('name'),
        columns: index.get('fields'),
        unique: index.get('unique'),
        type: index.get('method'),
        description: index.get('description'),
      }),
    ),
    relations: nonEmpty(relations),
  });
}

function reference(target: Reader): Json {
  const members = { table: target.get('entityId'), targetColumns: target.get('fields') };
  target.close();
  return members;
}

/** The defined members, after checking that the reader placed every member and its extensions. */
function close(reader: Reader, members: Json): Json {
  return { ...compact(members), ...reader.done() };
}

/** The converted items of an array member, or undefined when the member is not there. */
function optional(
  reader: Reader,
  key: string,
  convert: (item: Reader, index: number) => Json,
): Json[] | undefined {
  if (reader.value[key] === undefined) return undefined;
  return reader.children(key).map(convert);
}

function presence(item: Reader): Json {
  return compact({
    environments: item.get('environmentIds'),
    exceptEnvironments: item.get('exceptEnvironmentIds'),
  });
}

function citations(sources: string[] | undefined): Json[] | undefined {
  return sources?.map((source) => ({ source }));
}

function single(value: string | undefined): string[] | undefined {
  return value === undefined ? undefined : [value];
}

function links(item: Reader): Json[] | undefined {
  return optional(item, 'links', (link) =>
    close(link, { title: link.get('label'), url: link.get('url') }),
  );
}

function locator(target: Reader): Json {
  return close(target, {
    document: target.get('documentId'),
    operationId: target.get('operationId'),
    method: target.get('method'),
    path: target.get('path'),
    channel: target.get('channel'),
    message: target.get('message'),
    pointer: target.get('pointer'),
    label: target.get('label'),
  });
}

/**
 * The technologies of a component: one item for each of language, runtime, framework and product,
 * with the version on the product, else on the runtime, as DomainMap reads it.
 */
function technologies(technology: Reader | undefined): Json[] | undefined {
  if (!technology) return undefined;
  const items = TECHNOLOGY_KINDS.flatMap((kind) => {
    const name = technology.get<string>(kind);
    return name === undefined ? [] : [{ name, kind } as Json];
  });
  const version = technology.get('version');
  technology.close();
  if (version !== undefined) {
    const holder =
      items.find((item) => item['kind'] === 'product') ??
      items.find((item) => item['kind'] === 'runtime') ??
      items[0];
    if (!holder) throw new ConversionError(`${technology.path}/version: a version of nothing`);
    holder['version'] = version;
  }
  return items;
}
