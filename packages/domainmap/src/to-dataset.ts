// Converts an OECM 0.1 model back to a DomainMap 0.9 dataset: the reverse of toOecm. It reads the
// members that toOecm writes and fails on any other member, which DomainMap has no place for.

import { isSupportedVersion, SPEC_VERSION } from '@oecm/core';
import { compact, ConversionError, Reader, type Json } from './reader.ts';
import { DIRECTIONS, DOMAINMAP_VERSION, ORIGINS, TECHNOLOGY_KINDS } from './to-oecm.ts';

const ORIGIN_OF = Object.fromEntries(Object.entries(ORIGINS).map(([from, to]) => [to, from]));
const DIRECTION_OF: Json = Object.fromEntries(
  Object.entries(DIRECTIONS).map(([from, to]) => [to, from]),
);

/** Converts a model; throws ConversionError on a member that has no place in DomainMap. */
export function toDataset(model: Json): Json {
  return new ToDataset(model).run();
}

class ToDataset {
  readonly #root: Reader;
  readonly #dataset: Json = { specVersion: DOMAINMAP_VERSION };

  constructor(model: Json) {
    this.#root = new Reader(model, '');
  }

  run(): Json {
    const root = this.#root;
    if (!isSupportedVersion(String(root.need('oecm')))) {
      throw new ConversionError(`/oecm: not ${SPEC_VERSION}`);
    }
    root.get('$schema');
    const generator = root.get<Json>('generator');
    this.#dataset['dataset'] = compact({
      id: root.get('id'),
      name: root.get('name'),
      description: root.get('description'),
      revision: root.get('revision'),
      generatedAt: root.get('generatedAt'),
      generator: generator && closed(new Reader(generator, '/generator'), ['name', 'version']),
    });
    const topics = new Map<string, string>();
    for (const [id, topic] of this.#entities('topics')) {
      topics.set(id, topic.need('name'));
      topic.close();
    }
    this.#each('terms', 'glossary', (item) =>
      compact({
        term: item.get('name'),
        definition: item.get('definition'),
        synonyms: item.get('aliases'),
        relatedIds: item.get('about'),
        topics: item.get<string[]>('topics')?.map((id) => {
          const name = topics.get(id);
          if (name === undefined) throw new ConversionError(`${item.path}/topics: no "${id}"`);
          return name;
        }),
        scope: item.get('scope'),
        level: item.get('level'),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#each('domains', 'domains', (item) =>
      compact({
        name: item.get('name'),
        description: item.get('description'),
        parentId: item.get('parent'),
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
        purpose: item.get('summary'),
        description: item.get('description'),
        domainId: item.get('domain'),
        repositoryIds: item.get('repositories'),
        aliases: item.get('aliases'),
        sourceIds: sources(item),
        links: links(item),
        tags: item.get('tags'),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#each('components', 'components', (item) => component(item));
    this.#each('resources', 'deploymentResources', (item) =>
      compact({
        name: item.get('name'),
        kind: item.get('kind'),
        provider: item.get('provider'),
        parentId: item.get('parent'),
        environmentId: item.get('environment'),
        description: item.get('description'),
        infrastructureIds: item.get('infrastructureNames'),
        tags: item.get('tags'),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#each('deployments', 'deployments', (item) => {
      const resources = item.need<string[]>('resources');
      if (resources.length !== 1) {
        throw new ConversionError(`${item.path}/resources: DomainMap takes one resource`);
      }
      return compact({
        componentId: item.get('component'),
        resourceId: resources[0],
        environmentId: item.get('environment'),
        version: item.get('version'),
        description: item.get('description'),
      });
    });
    this.#each('logSources', 'logSources', (item) =>
      compact({
        system: item.get('platform'),
        kind: item.get('kind'),
        field: item.get('field'),
        writers: item
          .children('writers')
          .map((writer) =>
            close(writer, { componentId: writer.get('subject'), value: writer.get('value') }),
          ),
        names: item.children('locations').map((location) =>
          close(location, {
            name: location.get('name'),
            ...presence(location),
            url: location.get('url'),
          }),
        ),
        description: item.get('description'),
        links: links(item),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#each('interactions', 'interactions', (item) => interaction(item));
    this.#each('relationships', 'relationships', (item) =>
      compact({
        kind: item.get('type'),
        sourceId: item.get('source'),
        targetId: item.get('target'),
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
        steps: item.children('steps').map(step),
        phases: optional(item, 'phases', (phase) =>
          close(phase, {
            id: phase.get('id'),
            name: phase.get('name'),
            description: phase.get('description'),
            startStepId: phase.get('start'),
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
        documentVersion: item.get('version'),
        mediaType: item.get('mediaType'),
        content: item.get('content'),
        sourceId: single(sources(item), item.path),
        description: item.get('description'),
        formerIds: item.get('formerIds'),
      }),
    );
    this.#dataStores();
    this.#each('sources', 'sources', (item) =>
      compact({
        kind: item.get('kind'),
        repositoryId: item.get('repository'),
        commit: item.get('revision'),
        version: item.get('version'),
        path: item.get('path'),
        documentId: item.get('document'),
        url: item.get('url'),
        capturedAt: item.get('capturedAt'),
        description: item.get('description'),
      }),
    );
    Object.assign(this.#dataset['dataset'] as Json, root.done());
    return this.#dataset;
  }

  /** Readers of the entities of a model collection, by identifier. */
  #entities(collection: string): [string, Reader][] {
    const entities = this.#root.get<Record<string, Json>>(collection) ?? {};
    return Object.entries(entities).map(([id, entity]) => [
      id,
      new Reader(entity, `/${collection}/${id}`),
    ]);
  }

  #each(from: string, to: string, convert: (item: Reader, id: string) => Json): void {
    const items = this.#entities(from).map(([id, item]) => ({
      id,
      ...convert(item, id),
      ...item.done(),
    }));
    if (items.length > 0) this.#dataset[to] = items;
  }

  #dataStores(): void {
    const tables = this.#entities('tables');
    const snapshots = this.#entities('dataSnapshots');
    this.#each('dataStores', 'dataStores', (store, id) => {
      const entities = tables
        .filter(([, table]) => table.value['store'] === id)
        .map(([entityId, table]) => ({
          id: entityId,
          ...compact({
            name: table.get('name'),
            kind: table.get('kind'),
            namespace: table.get('schema'),
            description: table.get('description'),
            formerIds: table.get('formerIds'),
          }),
          ...(table.get('store'), table.done()),
        }));
      const ofStore = snapshots
        .filter(([, snapshot]) => snapshot.value['store'] === id)
        .map(([snapshotId, snapshot]) => ({
          id: snapshotId,
          ...dataSnapshot(snapshot),
          ...snapshot.done(),
        }));
      return compact({
        componentId: store.get('provider'),
        engine: store.get('engine'),
        engineVersion: store.get('engineVersion'),
        description: store.get('description'),
        entities,
        snapshots: ofStore.length > 0 ? ofStore : undefined,
        formerIds: store.get('formerIds'),
      });
    });
    for (const [, reader] of [...tables, ...snapshots]) {
      const store = reader.value['store'];
      if (!(this.#root.value['dataStores'] as Json | undefined)?.[store as string]) {
        throw new ConversionError(`${reader.path}/store: DomainMap keeps it in a data store`);
      }
    }
  }
}

function component(item: Reader): Json {
  const coverage = item.child('coverage');
  return compact({
    name: item.get('name'),
    kind: item.get('kind'),
    purpose: item.get('summary'),
    description: item.get('description'),
    responsibilities: item.get('responsibilities'),
    technology: technology(item),
    domainId: item.get('domain'),
    systemId: item.get('system'),
    parentId: item.get('parent'),
    repositoryIds: item.get('repositories'),
    aliases: item.get('aliases'),
    codenames: item.get('codenames'),
    infrastructureIds: item.get('infrastructureNames'),
    ...(coverage
      ? compact({
          coverage: coverage.get('level'),
          coverageNote: coverage.get('note'),
          ...(coverage.close(), {}),
        })
      : {}),
    lifecycle: item.get('lifecycle'),
    peripheral: item.get('peripheral'),
    ...presence(item),
    sourceIds: sources(item),
    documentation: optional(item, 'documentation', locator),
    links: links(item),
    tags: item.get('tags'),
    formerIds: item.get('formerIds'),
  });
}

function technology(item: Reader): Json | undefined {
  const items = item.children('technologies');
  if (item.value['technologies'] === undefined) return undefined;
  const result: Json = {};
  let version: unknown;
  for (const technology of items) {
    const kind = technology.need<string>('kind');
    if (!(TECHNOLOGY_KINDS as readonly string[]).includes(kind) || kind in result) {
      throw new ConversionError(`${technology.path}/kind: DomainMap has no second or "${kind}"`);
    }
    result[kind] = technology.need('name');
    const own = technology.get('version');
    if (own !== undefined) {
      if (version !== undefined) throw new ConversionError(`${technology.path}: a second version`);
      version = own;
    }
    technology.close();
  }
  return compact({ ...result, version });
}

function interaction(item: Reader): Json {
  const dataFlow = item.get<string>('dataFlow');
  const direction = dataFlow === undefined ? 'unknown' : DIRECTION_OF[dataFlow];
  if (direction === undefined) {
    throw new ConversionError(`${item.path}/dataFlow: DomainMap has no "${dataFlow}"`);
  }
  return compact({
    sourceId: item.get('source'),
    targetId: item.get('target'),
    name: item.get('name'),
    description: item.get('description'),
    protocol: item.get('protocol') ?? 'unknown',
    pattern: item.get('pattern') ?? 'unknown',
    direction,
    targets: optional(item, 'documentation', locator),
    ...presence(item),
    correlatesWith: item.get('correlatesWith'),
    dataAccess: optional(item, 'dataAccess', (access) =>
      close(access, {
        entityId: access.get('table'),
        mode: access.get('mode'),
        description: access.get('description'),
      }),
    ),
    tags: item.get('tags'),
    formerIds: item.get('formerIds'),
  });
}

function step(reader: Reader): Json {
  const type = reader.need<string>('kind');
  const failure = (key: string): Json | undefined => {
    const path = reader.child(key);
    return (
      path &&
      close(path, {
        description: path.get('description'),
        steps: path.children('steps').map(step),
      })
    );
  };
  const retry = (): Json | undefined => {
    const policy = reader.child('retry');
    return policy && closed(policy, ['maxAttempts', 'backoff', 'description']);
  };
  const common = { type, id: reader.get('id'), ...presence(reader) };
  const description = reader.get('description');
  let members: Json;
  switch (type) {
    case 'interaction':
      members = {
        interactionId: reader.get('interaction'),
        leg: reader.get('leg'),
        description,
        asyncBoundary: reader.get('asyncBoundary'),
        retry: retry(),
        onFailure: failure('onFailure'),
      };
      break;
    case 'action':
      members = {
        componentId: reader.get('performer'),
        description,
        asyncBoundary: reader.get('asyncBoundary'),
        retry: retry(),
        onFailure: failure('onFailure'),
      };
      break;
    case 'choice':
    case 'parallel':
      members = {
        description,
        branches: reader.children('branches').map((branch) =>
          close(branch, {
            [type === 'choice' ? 'condition' : 'name']: branch.get(
              type === 'choice' ? 'condition' : 'name',
            ),
            steps: branch.children('steps').map(step),
          }),
        ),
      };
      break;
    case 'wait':
      members = { description, timeout: reader.get('timeout'), onFailure: failure('onTimeout') };
      break;
    case 'subflow':
      members = { flowId: reader.get('flow'), description };
      break;
    case 'end':
      members = { outcome: reader.get('outcome'), description };
      break;
    default:
      throw new ConversionError(`${reader.path}/kind: unknown step kind "${type}"`);
  }
  return close(reader, { ...common, ...members });
}

function dataSnapshot(snapshot: Reader): Json {
  const origin = ORIGIN_OF[snapshot.need<string>('origin')];
  if (origin === undefined) throw new ConversionError(`${snapshot.path}/origin: not in DomainMap`);
  const structures = snapshot.children('tables').map(structure);
  let sourceId: unknown;
  for (const citation of snapshot.children('citations')) {
    const about = citation.get<string[]>('about');
    if (about === undefined) {
      if (sourceId !== undefined || citation.value['basis'] !== undefined) {
        throw new ConversionError(`${citation.path}: DomainMap takes one source, without basis`);
      }
      sourceId = citation.need('source');
      citation.close();
      continue;
    }
    const basis = citation.need('basis');
    const match =
      about.length === 1 ? /^\/tables\/(\d+)\/(columns|relations)\/(\d+)$/.exec(about[0]!) : null;
    const target = match
      ? (structures[Number(match[1])]?.[`_${match[2]}`] as Json[] | undefined)
      : undefined;
    const member = match ? target?.[Number(match[3])] : undefined;
    if (!member) throw new ConversionError(`${citation.path}/about: no field or relation`);
    member['basis'] = basis;
    citation.close();
  }
  for (const written of structures) {
    delete written['_columns'];
    delete written['_relations'];
  }
  return compact({
    origin,
    environmentId: snapshot.get('environment'),
    capturedAt: snapshot.get('capturedAt'),
    sourceId,
    description: snapshot.get('description'),
    structures,
    ...(snapshot.get('store'), {}),
  });
}

/**
 * The structure of one table. The columns and relations as written are kept under _columns and
 * _relations, by their position in the model, for the bases that the snapshot cites.
 */
function structure(reader: Reader): Json {
  const fields = optional(reader, 'columns', (column) => {
    const fallback = column.get('default');
    const expression = column.get('defaultExpression');
    if (fallback !== undefined && fallback !== '') {
      throw new ConversionError(`${column.path}/default: DomainMap states defaults as text`);
    }
    return close(column, {
      name: column.get('name'),
      type: column.get('type'),
      nullable: column.get('nullable'),
      default: expression ?? fallback,
      description: column.get('description'),
    });
  });
  const keys: Json[] = [];
  const primary = reader.child('primaryKey');
  if (primary) keys.push(key(primary, 'primary'));
  for (const unique of reader.children('uniqueKeys')) keys.push(key(unique, 'unique'));
  const relations: Json[] = [];
  const written: Json[] = [];
  for (const relation of reader.children('relations')) {
    const enforced = relation.get('enforced') !== false;
    const references = {
      entityId: relation.get('table'),
      fields: relation.need('targetColumns'),
    };
    const members = enforced
      ? close(relation, {
          name: relation.get('name'),
          kind: 'foreign',
          fields: relation.get('columns'),
          references,
          description: relation.get('description'),
        })
      : close(relation, {
          name: relation.get('name'),
          fields: relation.get('columns'),
          references,
          cardinality: relation.get('cardinality'),
          description: relation.get('description'),
        });
    (enforced ? keys : relations).push(members);
    written.push(members);
  }
  const result = close(reader, {
    entityId: reader.get('table'),
    fields,
    keys: keys.length > 0 ? keys : undefined,
    indexes: optional(reader, 'indexes', (index) =>
      close(index, {
        name: index.get('name'),
        fields: index.get('columns'),
        unique: index.get('unique'),
        method: index.get('type'),
        description: index.get('description'),
      }),
    ),
    relations: relations.length > 0 ? relations : undefined,
  });
  return Object.assign(result, { _columns: fields ?? [], _relations: written });
}

function key(reader: Reader, kind: string): Json {
  return close(reader, {
    name: reader.get('name'),
    kind,
    fields: reader.get('columns'),
    description: reader.get('description'),
  });
}

function close(reader: Reader, members: Json): Json {
  return { ...compact(members), ...reader.done() };
}

/** An object of the named members, after checking there are no others. */
function closed(reader: Reader, keys: string[]): Json {
  return close(reader, Object.fromEntries(keys.map((name) => [name, reader.get(name)])));
}

function optional(
  reader: Reader,
  key: string,
  convert: (item: Reader) => Json,
): Json[] | undefined {
  if (reader.value[key] === undefined) return undefined;
  return reader.children(key).map(convert);
}

function presence(item: Reader): Json {
  return compact({
    environmentIds: item.get('environments'),
    exceptEnvironmentIds: item.get('exceptEnvironments'),
  });
}

/** The sources of the citations of an entity, which DomainMap keeps without bases or members. */
function sources(item: Reader): string[] | undefined {
  if (item.value['citations'] === undefined) return undefined;
  return item.children('citations').map((citation) => {
    const source = citation.need<string>('source');
    citation.close();
    return source;
  });
}

function single(values: string[] | undefined, path: string): string | undefined {
  if (values !== undefined && values.length !== 1) {
    throw new ConversionError(`${path}/citations: DomainMap takes one source`);
  }
  return values?.[0];
}

function links(item: Reader): Json[] | undefined {
  return optional(item, 'links', (link) =>
    close(link, { label: link.get('title'), url: link.get('url') }),
  );
}

function locator(target: Reader): Json {
  return close(target, {
    documentId: target.get('document'),
    operationId: target.get('operationId'),
    method: target.get('method'),
    path: target.get('path'),
    channel: target.get('channel'),
    message: target.get('message'),
    pointer: target.get('pointer'),
    label: target.get('label'),
  });
}
