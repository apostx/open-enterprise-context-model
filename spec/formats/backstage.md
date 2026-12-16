# Backstage Software Catalog

Identifier: `backstage`. Status: **partial**. Every construct has a place in the model, except AI
resources, the remote endpoints of MCP servers and locations; the matrix names each gap.

- **Version:** `backstage.io/v1alpha1` entities, as `@backstage/catalog-model` 1.10 defines them.
- **Validator:** the export tests check every entity with the entity policies of
  `@backstage/catalog-model` (default namespace, no foreign root fields, field formats, schema) and
  with the validator of its kind.
- **Output:** one file, `catalog-info.yaml`, with one YAML document per entity.

## Coverage matrix

### Every entity

| Backstage                                              | Model                                                                                                   |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `apiVersion`                                           | Always `backstage.io/v1alpha1`.                                                                         |
| `kind`                                                 | The entity type: see [Kinds](#kinds).                                                                   |
| `metadata.name`                                        | The local identifier.                                                                                   |
| `metadata.namespace`                                   | The namespace, with `.` and `_` turned into `-`. The root namespace is Backstage's `default`, left out. |
| `metadata.title`                                       | `title`, else `name`                                                                                    |
| `metadata.description`                                 | `summary`, else `description`.                                                                          |
| `metadata.labels`                                      | `formats.backstage.labels`                                                                              |
| `metadata.annotations`                                 | `formats.backstage.annotations`, plus `backstage.io/source-location` from the `source` of a component.  |
| `metadata.tags`                                        | `tags`, in lowercase, with every run of other characters than `a-z0-9:+#` turned into `-`.              |
| `metadata.links[]` `url`, `title`, `type`              | `links[]` `url`, `title`, `type`                                                                        |
| `metadata.links[].icon`                                | `links[].formats.backstage.icon`                                                                        |
| `metadata.uid`, `metadata.etag`, `relations`, `status` | Derived by the catalog, which sets them; catalog files do not have them.                                |

### Kinds

| Backstage kind                             | Model                                                                                     |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `Domain`                                   | `domains`                                                                                 |
| `System`                                   | `systems`                                                                                 |
| `Component`                                | `components`                                                                              |
| `Resource`                                 | `resources`                                                                               |
| `Group`                                    | `groups`                                                                                  |
| `User`                                     | `people`                                                                                  |
| `API`                                      | `interfaces`, with the definitions that the contract exporters write.                     |
| `Location`                                 | Not model data: it tells a catalog where to read catalog files, such as the exported one. |
| `AiResource`                               | Not covered yet: skills, rules and plugins of AI coding tools come in a later version.    |
| `API` of type `mcp-server`: `spec.remotes` | Not covered yet: the remote endpoints of MCP servers come in a later version.             |

### Domain

| Backstage          | Model                                                 |
| ------------------ | ----------------------------------------------------- |
| `spec.owner`       | `owner`, else the owner of the nearest parent domain. |
| `spec.subdomainOf` | `parent`                                              |
| `spec.type`        | `kind`                                                |

### System

| Backstage     | Model                                                 |
| ------------- | ----------------------------------------------------- |
| `spec.owner`  | `owner`, else the owner of the nearest parent system. |
| `spec.domain` | `domain`                                              |
| `spec.type`   | `kind`                                                |

### Component

| Backstage             | Model                                                                                                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `spec.type`           | `kind`                                                                                                                                                                  |
| `spec.lifecycle`      | `lifecycle`; `active`, also when left out, becomes `production`. Other values are written as they are.                                                                  |
| `spec.owner`          | `owner`, else the owner of the nearest parent component or of the system.                                                                                               |
| `spec.system`         | `system`, else the system of the nearest parent component.                                                                                                              |
| `spec.subcomponentOf` | `parent`                                                                                                                                                                |
| `spec.providesApis`   | The interfaces that the component provides.                                                                                                                             |
| `spec.consumesApis`   | The interfaces that the component's interactions target, and those whose operations the interactions use, or whose operations carry the messages and channels they use. |
| `spec.dependsOn`      | The targets of the component's interactions (the provider of a target interface; never actors), the resources of its deployments, and `depends-on` relationships.       |
| `spec.dependencyOf`   | Derived by Backstage from `spec.dependsOn` of the other end.                                                                                                            |

### Resource

| Backstage           | Model                                                                    |
| ------------------- | ------------------------------------------------------------------------ |
| `spec.type`         | `kind`                                                                   |
| `spec.owner`        | `owner`, else the owner of the nearest parent resource or of the system. |
| `spec.system`       | `system`                                                                 |
| `spec.dependsOn`    | `parent`, the resource it runs in, and `depends-on` relationships.       |
| `spec.dependencyOf` | Derived by Backstage from `spec.dependsOn` of the other end.             |

### API

| Backstage         | Model                                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| `spec.type`       | `openapi`, `asyncapi`, `graphql` or `grpc`: the format of the definition.                                         |
| `spec.lifecycle`  | `lifecycle`, as for components.                                                                                   |
| `spec.owner`      | `owner`, else the owner of the provider.                                                                          |
| `spec.system`     | The system of the provider: the provider itself, or the system of a provider component.                           |
| `spec.definition` | The definition, as text: what the contract exporters write for the interface, else a document of `documentation`. |

The definition of an interface is the document that the [OpenAPI](openapi.md), the
[AsyncAPI](asyncapi.md) or the [GraphQL](graphql.md) exporter writes for it, or the file that the
[Protocol Buffers](protobuf.md) exporter writes its service in, in that order; `apiType` of the
interface's block chooses one when there are several. An interface for which they write nothing
takes the content of the first [document](../modules/documents.md) in its `documentation` whose
`format` is openapi, asyncapi, graphql, protobuf or grpc. Check a definition with its own format:
the Backstage export does not repeat the diagnostics of the other exporters.

### Group

| Backstage                                        | Model                                        |
| ------------------------------------------------ | -------------------------------------------- |
| `spec.type`                                      | `kind`                                       |
| `spec.profile` `displayName`, `email`, `picture` | `name`, `email`, `picture`                   |
| `spec.parent`                                    | `parent`                                     |
| `spec.children`                                  | The groups whose `parent` is the group.      |
| `spec.members`                                   | The people whose `memberOf` names the group. |

### User

| Backstage                                        | Model                      |
| ------------------------------------------------ | -------------------------- |
| `spec.profile` `displayName`, `email`, `picture` | `name`, `email`, `picture` |
| `spec.memberOf`                                  | `memberOf`                 |

## Format block

Schema: [`formats/backstage.schema.json`](../../schemas/1.0/formats/backstage.schema.json). The
model's block has one member, `owner`: the owner of the entities that have none of their own and
inherit none, as a reference to a Backstage entity, such as `group:default/guests`. Backstage
needs an owner for every entity, and a model may record none. An entity's block:

| Member        | Type   | Description                                                                                                                                                             |
| ------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `labels`      | map    | Labels of the catalog entity. Keys are names of at most 63 letters, digits, `-`, `_` and `.`, optionally after a DNS subdomain and `/`; values are such names or empty. |
| `annotations` | map    | Annotations of the catalog entity, such as `backstage.io/techdocs-ref`, with keys like labels. They are added to the ones the exporter writes, and win over them.       |
| `apiType`     | string | Interfaces: the definition the API holds, when there are several: `openapi`, `asyncapi`, `graphql` or `grpc`.                                                           |

A link's block has one member, `icon`: the key of the icon that Backstage shows with the link,
such as `dashboard`.

```yaml
components:
  orders-api:
    name: Orders API
    kind: service
    links:
      - url: https://grafana.example.com/d/orders
        title: Dashboard
        formats:
          backstage: { icon: dashboard }
    formats:
      backstage:
        annotations:
          backstage.io/techdocs-ref: dir:.
```

## Export

References become entity references with kind and namespace, such as
`component:orders/orders-api`. Entities are sorted by kind (in the order of the kinds table), then
by namespace and name.

The exporter reports:

- `export-missing-member` when an entity has no owner, not even an inherited one or the `owner`
  of the model's block, or when a component, resource or group has no `kind`, which Backstage
  requires as its type;
- `export-invalid-name` when two namespaces become the same Backstage namespace, or a namespace
  becomes `default`, and for an identifier longer than the 63 characters of a Backstage name;
- `export-left-out` for a tag without characters that Backstage allows, and a label or annotation
  whose key or value Backstage does not allow, such as one longer than it allows; for an interface
  without a definition, which is left out; and for the definitions of an interface other than the
  one written, when `apiType` does not choose;
- `export-ignored-member` for an `apiType` that the interface has no definition of.

### Not in the catalog

Backstage has no place for the following, so the exporter leaves them out: actors, the style,
protocol and technologies of interactions, environments, the versions, instances, endpoints and
health checks of deployments, log sources, data snapshots, glossaries, topics, terms, documents,
flows, views, styles, repositories other than as the source location of components, `aliases`,
`properties`, `technologies`, `external`, `codenames`, `infrastructureNames`, the `responsibilities`
and `peripheral` of components, the `domain` of components other than through their system, the
`repositories` of systems and components, and the `provider` and `instances` of resources. It also
leaves out relationships of other types than `depends-on`, and `depends-on` relationships whose
source is not a component or a resource: only those entities have `spec.dependsOn`. The exporter
does not write data stores and tables yet, nor the `reads` and `writes` relationships of the data
module. The entities of the [contracts module](../modules/contracts.md) are in the definitions of
APIs, and the `protocol` and `version` of interfaces where the definitions have them.
