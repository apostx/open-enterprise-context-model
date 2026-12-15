# Backstage Software Catalog

Identifier: `backstage`. Status: **partial**. Every construct has a place in the model, except API
entities, which come with the contracts module, and AI resources, which are outside version 0.1.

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
| `metadata.uid`, `metadata.etag`, `relations`, `status` | Set by the catalog, not written in catalog files.                                                       |

### Kinds

| Backstage kind | Model                                                                                     |
| -------------- | ----------------------------------------------------------------------------------------- |
| `Domain`       | `domains`                                                                                 |
| `System`       | `systems`                                                                                 |
| `Component`    | `components`                                                                              |
| `Resource`     | `resources`                                                                               |
| `Group`        | `groups`                                                                                  |
| `User`         | `people`                                                                                  |
| `API`          | Interfaces with their contracts: the contracts module (planned).                          |
| `Location`     | Not model data: it tells a catalog where to read catalog files, such as the exported one. |
| `AiResource`   | Skills, rules and plugins of AI coding tools: outside version 0.1.                        |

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

| Backstage                           | Model                                                                                                                                                             |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `spec.type`                         | `kind`                                                                                                                                                            |
| `spec.lifecycle`                    | `lifecycle`; `active`, also when left out, becomes `production`. Other values are written as they are.                                                            |
| `spec.owner`                        | `owner`, else the owner of the nearest parent component or of the system.                                                                                         |
| `spec.system`                       | `system`, else the system of the nearest parent component.                                                                                                        |
| `spec.subcomponentOf`               | `parent`                                                                                                                                                          |
| `spec.providesApis`, `consumesApis` | Interfaces with their contracts: the contracts module (planned).                                                                                                  |
| `spec.dependsOn`                    | The targets of the component's interactions (the provider of a target interface; never actors), the resources of its deployments, and `depends-on` relationships. |
| `spec.dependencyOf`                 | The same links, seen from their target; Backstage adds the inverse relation itself.                                                                               |

### Resource

| Backstage           | Model                                                                    |
| ------------------- | ------------------------------------------------------------------------ |
| `spec.type`         | `kind`                                                                   |
| `spec.owner`        | `owner`, else the owner of the nearest parent resource or of the system. |
| `spec.system`       | `system`                                                                 |
| `spec.dependsOn`    | `parent`, the resource it runs in, and `depends-on` relationships.       |
| `spec.dependencyOf` | The same links, seen from their target.                                  |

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

Schema: [`formats/backstage.schema.json`](../../schemas/0.1/formats/backstage.schema.json). An
entity's block:

| Member        | Type | Description                                                                                                                                                             |
| ------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `labels`      | map  | Labels of the catalog entity. Keys are names of at most 63 letters, digits, `-`, `_` and `.`, optionally after a DNS subdomain and `/`; values are such names or empty. |
| `annotations` | map  | Annotations of the catalog entity, such as `backstage.io/techdocs-ref`, with keys like labels. They are added to the ones the exporter writes, and win over them.       |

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

- `export-missing-member` when an entity has no owner, not even an inherited one, or when a
  component, resource or group has no `kind`, which Backstage requires as its type;
- `export-invalid-name` when two namespaces become the same Backstage namespace, or a namespace
  becomes `default`;
- `export-left-out` for a tag without characters that Backstage allows, and a label or annotation
  whose key or value Backstage does not allow, such as one longer than it allows.

### Not in the catalog

Backstage has no place for the following, so the exporter leaves them out: actors, interfaces, the
style, protocol and technologies of interactions, environments, the versions, instances, endpoints
and health checks of deployments, log sources, data snapshots, glossaries, topics, terms, documents,
repositories other than as the source location of components, `aliases`, `properties`,
`technologies` and `external`. The exporter does not write data stores and tables yet, nor the
`reads` and `writes` relationships of the data module, nor the entities of the
[contracts module](../modules/contracts.md).
