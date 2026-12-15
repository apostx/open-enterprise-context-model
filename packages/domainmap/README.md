# DomainMap converter

Converts DomainMap 0.9 datasets to OECM 0.1 models and back. It is a proof that OECM holds
everything a DomainMap dataset says: the conversion fails on any member it has no place for, and
converting the model back gives the dataset again.

```bash
node packages/domainmap/src/main.ts shop.dataset.yaml > oecm.yaml
node packages/domainmap/src/main.ts oecm.yaml --reverse > shop.dataset.yaml
```

The tests in `test/convert.test.ts` take the seven DomainMap examples and a dataset that uses every
member of the DomainMap schema (`test/fixtures/every-member.dataset.yaml`). For each dataset they
check that:

- the dataset is valid against the DomainMap 0.9 schema;
- the OECM model has no diagnostics, and every exporter takes it;
- the model converts back to a valid dataset equal to the original.

The fixtures under `test/fixtures/examples` and `dataset.schema.json` are copies from DomainMap.

## Mapping

| DomainMap                                 | OECM                                                                                            |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `dataset`                                 | the model's `id`, `name`, `description`, `revision`, `generatedAt`, `generator`                 |
| `glossary`                                | `terms`: `term` as `name`, `synonyms` as `aliases`, `relatedIds` as `about`                     |
| glossary `topics`                         | `topics` entities, named by the topic; their identifiers are made from the name                 |
| `domains`, `environments`, `repositories` | the same collections; `parentId` as `parent`                                                    |
| `systems`                                 | `systems`: `purpose` as `summary`, `sourceIds` as `citations`                                   |
| `components`                              | `components`; `technology` as `technologies` with their `kind`; `coverage` and its note         |
| `deploymentResources`, `deployments`      | `resources`, `deployments` (`resourceId` as `resources`)                                        |
| `logSources`                              | `logSources`: `system` as `platform`, `names` as `locations`, writers by `subject`              |
| `interactions`                            | `interactions`: `direction` as `dataFlow`, `targets` as `documentation`                         |
| `relationships`                           | `relationships`: `kind` as `type`                                                               |
| `flows`                                   | `flows`: step `type` as `kind`, `onFailure` of a wait as `onTimeout`                            |
| `documents`                               | `documents`: `documentVersion` as `version`, `sourceId` as `citations`                          |
| `dataStores`                              | `dataStores` with the component as `provider`                                                   |
| data store `entities`                     | `tables` of the store, `namespace` as `schema`                                                  |
| data store `snapshots`                    | `dataSnapshots`; origins migrations, export and documentation as expected, captured, documented |
| structure `fields`                        | `columns`; a `default` as `defaultExpression`, as the store states it                           |
| structure `keys`                          | `primaryKey`, `uniqueKeys`, and foreign keys as `relations`                                     |
| structure `relations`                     | `relations` with `enforced: false`                                                              |
| `basis` of fields and relations           | `citations` of the snapshot, with the member in `about`                                         |
| `sources`                                 | `sources`: `commit` as `revision`, `repositoryId` as `repository`                               |
| `environmentIds`, `exceptEnvironmentIds`  | `environments`, `exceptEnvironments`                                                            |
| `x-` extensions                           | the same extensions, on the same object                                                         |

The protocol and pattern `unknown`, and the direction `unknown`, are left out in OECM. Converting
back writes the default direction `source-to-target`, and the keys of a structure in the order
primary, unique, foreign; neither changes what the dataset says.

## What the exporters report

Every exporter takes the converted examples. Some report what their format cannot show:

- Backstage needs an owner, which DomainMap does not record.
- Structurizr has no place for components outside a system, which DomainMap allows.
- DBML writes the columns of tables, and DomainMap gives columns only in data store snapshots.
