# Changelog

All notable changes to the specification and its schemas; up to version 1.0.0 also those of the
reference tooling, which has [a changelog of its own](https://github.com/oecm-org/oecm-tools/blob/main/CHANGELOG.md) since. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow
[Semantic Versioning](https://semver.org/); [Compatibility](spec/compatibility.md) says what stays the
same within a major version.

## [Unreleased]

The repository is at [oecm-org/open-enterprise-context-model](https://github.com/oecm-org/open-enterprise-context-model).
The addresses that identify the schemas and the vocabulary do not change.

### Added

- ArchiMate holds more of the model: flows as business processes, with what starts them and takes
  part in them; the views of the model, or generated ones, as diagrams with a layout and the colours
  of the styles; what runs on a resource as a relationship between the two; and the properties that
  tools group and colour elements by ([ArchiMate](spec/formats/archimate.md)).
- ArchiMate has the technologies: a `SystemSoftware` element for each language, framework and product
  with its version, which serves what is built with it or runs on it
  ([ArchiMate](spec/formats/archimate.md#technologies)).
- Backstage has the contracts that a model keeps as documents: APIs, with the components that provide
  and consume them ([Backstage](spec/formats/backstage.md#contracts-kept-as-documents)); and the
  technologies, as tags.
- BPMN says with whom a step is performed, by its name, and where the names of events, gateways and
  branches are ([BPMN](spec/formats/bpmn.md#diagrams)).

### Changed

- ArchiMate writes documents as `Representation` instead of `Artifact`, so that tools do not list the
  contracts of APIs among the technologies.

### Fixed

- Structurizr has a place for every element that a view names: a landscape of components becomes a
  container or component view, and elsewhere the element that holds one shows instead
  ([Structurizr](spec/formats/structurizr.md#views)).
- Structurizr shows every deployment that has resources: in the environment that it names, also when its
  resources name none, with the resources that these are in
  ([Structurizr](spec/formats/structurizr.md#resources-of-an-environment)). Before, such a deployment
  was left out.

## [1.1.0] - 2026-12-22

It only adds to 1.0: a model of 1.0 is a model of 1.1 with the same meaning, and stays at 1.0 unless
it needs something new. The additions support SKOS, Backstage and DBML, and describe AI resources,
such as skills and rules. From this version on, the schemas of 1.1 do not change
([Compatibility](spec/compatibility.md#schemas-and-vocabularies)).

### Added

- Version 1.1 of the specification, in `schemas/1.1`. A model is checked with the schemas of the
  version it states, so that a model of 1.0 cannot use what 1.1 adds.
- SKOS is supported: glossaries, topics and terms have `notes` (`skos:note`) and `translations`
  (labels and notes in further languages); a topic's `memberOrder` makes it an ordered collection;
  the `labels` of the `skos` block are SKOS-XL labels with their notes and relations.
- Backstage is supported: the [AI module](spec/modules/ai.md) with `aiResources` (skills, rules,
  plugins, marketplaces) becomes `AiResource` entities; interfaces of protocol `mcp` become APIs of
  type `mcp-server` with the endpoints of their deployments as remotes; endpoints have a `command`
  instead of a URL, and a `transport`; the `locations` of the model's `backstage` block become
  Location entities. ArchiMate writes AI resources as artifacts.
- DBML is supported: an architecture file (`diagram_type: arch`) with the actors, systems,
  components and data stores as elements, systems with components as groups, and interactions and
  relationships as links, with the `role` and `type` of the new `dbml` block; views of kind `data`
  with `notes`, written as sticky notes and diagram views; the colours of references, table groups,
  dependencies and sticky notes from styles, with `background: none`, and the style members
  `labelPosition` and `stacked` for groups; relations and lineage steps have `tags`.
- The OECM export (`--format oecm`) writes the normalized form of a model in one JSON file, which
  browser-based viewers read as it is. `--query` takes a selection set, such as
  `{ systems { name owner } }`, and keeps only those members, so that a viewer reads a much
  smaller file of the same structure ([OECM](spec/formats/oecm.md)).
- The migration from 1.0 to 1.1, which changes only the version
  ([Compatibility](spec/compatibility.md#migration)), and a
  [plan](docs/migrating-to-1.1.md) for a model in use, with what to look for in the systems it
  describes.

### Fixed

- The model schema of 1.0 stated `"0.1"` in `oecm`, so that a JSON Schema validator on its own
  refused every model of 1.0
  ([issue 1](https://github.com/oecm-org/open-enterprise-context-model/issues/1)). It states `"1.0"`
  now, corrected in place as [Compatibility](spec/compatibility.md) allows for such an error; the
  1.1 schema states `"1.0"` and `"1.1"`, and the titles of the model and index schemas name their
  version. A test reads each version's schemas with Ajv alone. The tools were not affected.
- The [list of modules](spec/modules/README.md) called every module a draft, though they are stable
  since 1.0.

### Changed

- This repository holds the specification only: the text, the schemas and the examples. The
  reference tooling moved to [oecm-tools](https://github.com/oecm-org/oecm-tools), with its history, tests and the coverage report
  ([ADR 0011](docs/adr/0011-specification-and-tooling-apart.md)). The `oecm` command works as before,
  from a checkout of that repository. Models, schemas and their `$id`s did not change.
- The [coverage report](https://github.com/oecm-org/oecm-tools/blob/main/docs/coverage-report.md#outstanding-a-supported-format-for-each-area)
  keeps a supported format for each knowledge area as an open requirement: five areas have one.

## [1.0.0] - 2026-12-16

The first stable version. It covers enterprise and software architecture, the service catalog,
flows, relational and NoSQL data, lineage, provenance, contracts and documents, and glossaries,
each with a format that holds all of its data and a free viewer
([coverage report](https://github.com/oecm-org/oecm-tools/blob/main/docs/coverage-report.md)). Models of 0.1 are migrated with `oecm migrate`.

### Added

- [Compatibility](spec/compatibility.md): what stays the same within a major version, for models,
  schemas, tools, their files and exports, and the migration from 0.1.
- `oecm migrate`, which rewrites a model of 0.1 for 1.0 in place, keeping comments and layout: the
  versions, and `dataFlow: to-target` on interactions without a data flow.
- Nested fields of columns: `fields` for the members of a document, object or map, and `items`
  for the values of an array or list, at any depth; indexes name nested fields by their path.
- [ArchiMate](spec/formats/archimate.md) export: the ArchiMate 3.1 Model Exchange File Format, which
  Archi imports, with domains, teams, systems, components, interfaces, data, environments,
  resources, deployments, repositories and documents as elements, and containment, ownership,
  interactions, data access and deployment as relationships.
- [BPMN](spec/formats/bpmn.md) export: a BPMN 2.0 file for each flow, which bpmn.io and Camunda
  Modeler open, with its steps as tasks and events, choices and parallel branches as gateways, waits
  as catch events, failure paths on boundary events, subflows as call activities, phases as groups,
  and a diagram.
- [SQL DDL](spec/formats/sql.md) export: a script for each relational data store and data
  snapshot, for PostgreSQL or MySQL by the engine of the store, with schemas, enums, tables,
  columns, keys, checks, indexes, rows, foreign keys and comments.
- [MongoDB](spec/formats/mongodb.md) export: a mongosh script for each document store of MongoDB
  and data snapshot of one, with its collections, a `$jsonSchema` validator for each from the
  columns and their nested fields, indexes, and documents with the BSON types of their columns.
- [Elasticsearch](spec/formats/elasticsearch.md) export: requests for the Console of Kibana Dev
  Tools for each search store of Elasticsearch or OpenSearch and data snapshot of one, with an
  index for each table, the mapping of its fields and nested fields, its texts in `_meta`, and its
  documents in a bulk request.
- [DynamoDB](spec/formats/dynamodb.md) export: an AWS CloudFormation template for each store of
  DynamoDB and data snapshot of one, with the keys and secondary indexes of each table and its
  attributes and texts in `Metadata`, and its items as requests of BatchWriteItem.
- [OpenLineage](spec/formats/openlineage.md) export: the static lineage of a model as OpenLineage
  events for Marquez, with the data stores and tables as datasets with their schemas, and the
  derivations of tables, with the lineage of their columns, and what reads and writes data as jobs.
- [Documents](spec/formats/documents.md) export: the content of each document of the model,
  unchanged, in a file named for its format, such as `.openapi.yaml`, for the viewers of the
  format.
- The `owner` of the model's `backstage` block owns, in the Backstage catalog, the entities that
  have no owner of their own.
- [PROV-O](spec/formats/prov.md) export: the knowledge about a model in Turtle, with its sources,
  the citations of its entities as derivations, the values that sources disagree on, the
  reliabilities as measurements of the Data Quality Vocabulary, coverage, former identifiers, and
  the identifier, revision and generator of its models.

- A test that each area of the model has a format that holds all of its data, on a model with every
  member of the areas: [coverage report](https://github.com/oecm-org/oecm-tools/blob/main/docs/coverage-report.md#where-each-area-is-kept-whole).
- [ArchiMate](spec/formats/archimate.md) export: data snapshots, as data objects.
- [Online Boutique](examples/online-boutique/README.md) example: the microservices demo of Google
  Cloud with a model next to the code of each service, tested when read from pinned repositories
  and against the demo's own `demo.proto`.
- Tests that open the files in the viewers of their formats: bpmn.io, Swagger UI, the AsyncAPI React
  component, Marquez, Kibana and the CALM command line:
  [coverage report](https://github.com/oecm-org/oecm-tools/blob/main/docs/coverage-report.md#viewers).

### Changed

- Version 1.0, the first stable version: models state `oecm: '1.0'`, the schemas are in
  `schemas/1.0`, and the vocabulary of the RDF and XML exports is `vocab/1/`. A tool reads the
  earlier minor versions of its major version; `schemas/0.1` stays as it was released.
- [ArchiMate](spec/formats/archimate.md) export: the documents of interactions and relationships,
  which were left out, are properties.
- [BPMN](spec/formats/bpmn.md) export: the `language` of a flow, which was left out, is a property.
- [OpenLineage](spec/formats/openlineage.md) export: the `dataSource` facet of a dataset gives a
  `uri`, `urn:oecm:` and the identifier of the store, which Marquez needs to load the event.
- Models have a stable `id`, and `generator` gives the `name` and `version` of the tool.
- Technologies can give their `kind` and `version`, such as `{ name: JVM, kind: runtime, version:
'21' }`.
- Components name their own `domain`, `codenames` and `repositories`; systems name their
  `repositories`; resources name their `provider` and `infrastructureNames`.
- A component can name both its `system` and its `parent`, and a resource both its `environment`
  and its `parent`.
- Repositories need no `url`.
- Tables have `uniqueKeys`; relations say whether the database `enforced` them, which DBML writes as
  inactive references; relations can be `one-to-many`; data stores give their `engineVersion`.
- `dataFlow` of an interaction is left out when it is not known, rather than meaning `to-target`.
- Citations can give a basis without a source; entities can say how well they are known, in
  `coverage`; sources give the `version` of what was read and the `document` they are.
- Local identifiers can have up to 100 characters; Backstage reports those longer than its names.
- Dates and times can be a date alone, or leave out the seconds.
- DBML writes a file for each data snapshot, with the structure it gives.
- Structurizr writes a component outside any system as a software system, with the components
  inside it as its containers.

## [0.1.0] - 2026-12-15

The first draft of the specification, with its schemas and reference tooling.

### Specification

- [Core](spec/core.md): documents, models and versions; collections, identifiers and namespaces;
  references and typed relationships; common members, such as owner, lifecycle, title and an
  inherited language; presence in environments; format blocks and extensions.
- [Composition](spec/composition.md): `$include` and `$includeText` on any node, aggregated models
  with one owner for each entity, pinned remote content with a lock file, safe resolution
  (allowed directories and hosts, same-origin redirects, size and time limits) and the normalized
  form, which keeps what nested models say about themselves; the index of a model, through which
  tools read some entities, or parts of them, without resolving the whole model, and which is
  checked against its schema and kept to its own directory.
- [Conformance](spec/conformance.md): conforming models and tools, format support and the
  diagnostic codes.
- [Modules](spec/modules/README.md): business, architecture, deployment, operations, source, data
  (with snapshots of data stores), contracts, knowledge (sources, citations, alternatives and
  a reliability that counts each underlying source once), glossary, documents, flows and views.
- Normative JSON Schemas (draft 2020-12) in [`schemas/0.1`](schemas/0.1/).
- [Decision records](docs/adr/README.md) 0001 to 0010, and the [requirements](docs/requirements.md).

### Tooling

- `@oecm/core`: parsing, include resolution, validation, the normalized and canonical forms, and
  the computation of reliabilities.
- `@oecm/export`: exporters to the Backstage catalog, FINOS CALM 1.3, the Structurizr DSL, DBML,
  JSON Schema, OpenAPI 3.1, AsyncAPI 3.0, Protocol Buffers, GraphQL SDL, Apache Avro and SKOS, each
  with its [coverage matrix](spec/formats/README.md). AsyncAPI writes the payloads of Avro messages
  as Avro schemas, and those of Protocol Buffers messages as Protocol Buffers sources. OpenAPI
  writes the parameters and responses that operations share once, in components, with references
  that give their own descriptions. Structurizr dynamic views have the summary of their flow as
  their description. Tests check that the expected files have every row of the matrices that the
  exporters write, that a row not written gives one of a fixed set of reasons, and that every text
  of the test models is written, reported or named on its format's page as having no place.
  Further tests check the matrix of each format against the format's official definition, read
  every output back and compare its values with the model, and check that a model split over files
  and its bundle give the same files. A format whose matrix has presentation or constructs that are
  not model data is partial; the [coverage report](https://github.com/oecm-org/oecm-tools/blob/main/docs/coverage-report.md) sums up every format.
  OpenAPI, AsyncAPI and GraphQL documents can hold types that nothing in them refers to, listed in
  `types` of the interface's format block.
- `@oecm/cli`: the `oecm` command, with `validate`, `resolve`, `bundle`, `lock`, `export`,
  `reliability`, `index` and `get` (with `--select` for parts of entities).

[Unreleased]: https://github.com/oecm-org/open-enterprise-context-model/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/oecm-org/open-enterprise-context-model/releases/tag/v1.1.0
[1.0.0]: https://github.com/oecm-org/open-enterprise-context-model/releases/tag/v1.0.0
[0.1.0]: https://github.com/oecm-org/open-enterprise-context-model/releases/tag/v0.1.0
