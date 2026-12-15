# Formats

Export targets of the model. A format is officially supported, for a version of it, only when the
requirements of [Conformance](../conformance.md#format-support) are met.

| Format                            | Identifier    | Knowledge exported                                           | Status                                           |
| --------------------------------- | ------------- | ------------------------------------------------------------ | ------------------------------------------------ |
| [Backstage Catalog](backstage.md) | `backstage`   | Domains, systems, components, APIs, resources, groups, users | partial: no AI resources                         |
| [FINOS CALM](calm.md)             | `calm`        | Architecture, deployment, flows                              | partial: no data stores, tables or contracts     |
| [Structurizr](structurizr.md)     | `structurizr` | Architecture (C4), deployment, flows                         | partial: no custom elements or deployment groups |
| [DBML](dbml.md)                   | `dbml`        | Database structure                                           | partial: no architecture files                   |
| [JSON Schema](json-schema.md)     | `json-schema` | Data types                                                   | supported                                        |
| [OpenAPI](openapi.md)             | `openapi`     | HTTP APIs                                                    | supported                                        |
| [AsyncAPI](asyncapi.md)           | `asyncapi`    | Messaging                                                    | supported                                        |
| [Protocol Buffers](protobuf.md)   | `protobuf`    | gRPC services and messages                                   | supported                                        |
| [GraphQL](graphql.md)             | `graphql`     | GraphQL schemas                                              | supported                                        |
| [Apache Avro](avro.md)            | `avro`        | Data types and protocols                                     | supported                                        |
| [SKOS](skos.md)                   | `skos`        | Glossaries, topics and terms                                 | partial: no SKOS-XL, no ordered collections      |

Exporters write the knowledge of a model, not the knowledge about it: sources, citations,
alternatives and reliabilities ([Knowledge](../modules/knowledge.md)), former identifiers, the
revision of the model and the [snapshots](../modules/data.md#snapshots) of data stores are in no
format.

## Page of a format

Each format gets a page with:

1. the versions it covers and the official validator or parser used by the tests;
2. the **coverage matrix**: one row per construct of the format, naming the shared concept or the
   format block member that holds it. A row of a construct that the exporter does not write starts
   with its reason, one of:
   - **Presentation**: how a tool draws the knowledge, beyond what the views module holds;
   - **Not model data**: such as settings of a tool or rules for other documents;
   - **Derived by** a tool, such as an inverse relation that the catalog adds;
   - **Deprecated by** the format;
   - **Another way of writing** what other rows write, such as aliases or traits;
   - **Outside the document**: knowledge that the model holds and other documents carry;
   - **Not covered yet**: a gap of this version, which makes the format partial.

   A row is either written or not: a written row does not leave out part of its construct. A test
   checks that the expected files of the format's tests have every row that the exporter writes;

3. the schema of its **format block**, if the format needs one;
4. how the exporter maps the model, including what it generates (such as default views) and what it
   reports when required data is missing.
