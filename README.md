# Open Enterprise Context Model (OECM)

An open, tool-independent data model of enterprise IT knowledge, with reference tooling.

Knowledge about a system is spread over catalogs, diagrams, API contracts, database schemas and
deployment files, each in its own format. OECM describes it once: business domains and teams,
systems and components, their interactions, contracts, data stores, flows and deployments. Every
supported format and viewer is then produced from that one model.

> **Status:** version 1.0.0, the first stable version ([changelog](CHANGELOG.md)). Within 1.x,
> versions only add: see [Compatibility](spec/compatibility.md).

## Principles

- **Superset, export only.** Every construct of every supported format can be expressed in the
  model. Formats are generated from the model; the model is not restored from them.
  ([ADR 0001](docs/adr/0001-superset-model-export-only.md))
- **Shared concepts, format blocks.** What several formats can say is modelled once; what only one
  format needs lives in that format's block.
  ([ADR 0002](docs/adr/0002-shared-concepts-and-format-blocks.md))
- **Presentation is optional.** A model may hold views and styles; without them, exporters generate
  their own. ([ADR 0010](docs/adr/0010-optional-presentation.md))
- **One contract model.** Types, operations, messages and channels are described independently of
  protocols; OpenAPI, AsyncAPI, protobuf, GraphQL, JSON Schema and Avro are generated from them.
  ([ADR 0003](docs/adr/0003-one-contract-model.md))
- **Stable identity, any layout.** Entities have location-independent identifiers, optionally
  namespaced. A model can be one file or split down to single values with `$include`, and teams
  can own their parts. ([ADR 0004](docs/adr/0004-identifiers-and-relationships.md),
  [ADR 0005](docs/adr/0005-structural-composition.md))
- **Facts first.** The model describes the systems; where a fact came from, how far it can be
  relied on and which sources disagree are optional knowledge about it.
  ([ADR 0009](docs/adr/0009-knowledge-about-the-model.md))

## A first model

```yaml
# oecm.yaml
oecm: '1.0'
name: Example shop
groups:
  checkout-team:
    name: Checkout team
    kind: team
domains:
  sales:
    name: Sales
    owner: checkout-team
  checkout:
    name: Checkout
    parent: sales
    owner: checkout-team
    description: { $includeText: ./docs/checkout.md }
```

## Using the tooling

Requirements: Node.js 22.18 or newer and npm.

```sh
npm install
npm run oecm -- validate path/to/oecm.yaml   # report problems as file:line:column
npm run oecm -- resolve path/to/oecm.yaml    # print the normalized form
npm run oecm -- bundle path/to/oecm.yaml     # write one self-contained document
npm run oecm -- lock path/to/oecm.yaml       # pin included https content in oecm.lock.json
npm run oecm -- export path/to/oecm.yaml --format backstage -o out   # write catalog-info.yaml
npm run oecm -- export path/to/oecm.yaml --format structurizr        # print workspace.dsl
npm run oecm -- export path/to/oecm.yaml --format archimate -o out   # model.xml for Archi
npm run oecm -- export path/to/oecm.yaml --format bpmn -o out        # one .bpmn file a flow, for bpmn.io
npm run oecm -- export path/to/oecm.yaml --format dbml -o out        # one .dbml file a data store
npm run oecm -- export path/to/oecm.yaml --format sql -o out         # one .sql script a data store
npm run oecm -- export path/to/oecm.yaml --format dynamodb -o out    # one CloudFormation template a DynamoDB store, and its items
npm run oecm -- export path/to/oecm.yaml --format elasticsearch -o out # one file of Console requests a search store
npm run oecm -- export path/to/oecm.yaml --format mongodb -o out     # one .mongodb.js script a document store, for mongosh
npm run oecm -- export path/to/oecm.yaml --format json-schema -o out # one .schema.json file a type
npm run oecm -- export path/to/oecm.yaml --format documents -o out   # the content of each document, in its own format
npm run oecm -- export path/to/oecm.yaml --format openapi -o out     # one .openapi.yaml file an HTTP interface
npm run oecm -- export path/to/oecm.yaml --format asyncapi -o out    # one .asyncapi.yaml file a messaging interface
npm run oecm -- export path/to/oecm.yaml --format openlineage -o out # openlineage.json, the lineage for Marquez
npm run oecm -- export path/to/oecm.yaml --format protobuf -o out    # one .proto file a package
npm run oecm -- export path/to/oecm.yaml --format prov -o out        # provenance.ttl, the sources and knowledge about the model
npm run oecm -- export path/to/oecm.yaml --format graphql -o out     # one .graphql file a GraphQL interface
npm run oecm -- export path/to/oecm.yaml --format avro -o out        # one .avsc file a type, one .avpr file a protocol
npm run oecm -- export path/to/oecm.yaml --format skos               # print glossary.ttl, the glossary as SKOS
npm run oecm -- reliability path/to/oecm.yaml # how far entities can be relied on, and contradictions
npm run oecm -- index path/to/oecm.yaml -o path/to/oecm.index.json # where each entity is written
npm run oecm -- get path/to/oecm.index.json orders/orders-api --depth 1 # read some entities alone
npm run oecm -- get path/to/oecm.index.json orders/orders-api --select /description # a part of one
npm run oecm -- migrate path/to/oecm.yaml # rewrite a model of version 0.1 for 1.0, in place
```

`oecm validate --partial` checks a team's model on its own, reporting references to entities that
other models define as warnings. Includes read local files only inside the model's directory, or
the directories that `--root` names, and remote content only when it is pinned, and only from the
hosts that `--allow-host` names when it is given. An export writes
what the format can hold, and warns about what it writes another way or leaves out; with
`--strict`, as in CI, it then writes nothing.
[`examples/platform`](examples/platform/README.md) shows a model split over several documents.
[`examples/online-boutique`](examples/online-boutique/README.md) models a real microservices demo,
with a model next to the code of each service.
The [formats](spec/formats/README.md) page lists the export formats.

## Repository layout

| Path                                           | Content                                           |
| ---------------------------------------------- | ------------------------------------------------- |
| [`spec/`](spec/README.md)                      | The specification                                 |
| [`schemas/`](schemas/1.1/)                     | Normative JSON Schemas (draft 2020-12)            |
| [`docs/requirements.md`](docs/requirements.md) | Requirements                                      |
| [`docs/adr/`](docs/adr/README.md)              | Architecture decision records                     |
| `packages/core`                                | Parsing, composition, validation, normalized form |
| `packages/export`                              | Exporters                                         |
| `packages/cli`                                 | The `oecm` command                                |
| `examples/`                                    | Example models                                    |

## Development

```sh
npm test            # unit and fixture tests
npm run typecheck   # TypeScript checks
npm run format      # Prettier
```

## License

Apache License 2.0; see [LICENSE](LICENSE).
