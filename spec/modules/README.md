# Modules

Each module covers one knowledge area. It defines collections, the entity types they hold, their
members, and the rules beyond the schema. A model may use any combination of modules.

| Module                           | Collections                                         | Status  |
| -------------------------------- | --------------------------------------------------- | ------- |
| [Core](../core.md#relationships) | `relationships`                                     | draft   |
| [Business](business.md)          | `domains`, `groups`, `people`                       | draft   |
| Architecture                     | systems, components, interactions, actors, …        | planned |
| Deployment                       | environments, infrastructure resources, deployments | planned |
| Operations                       | log sources                                         | planned |
| Source code                      | repositories                                        | planned |
| Data                             | data stores and their structure                     | planned |
| Contracts                        | types, operations, messages, channels, bindings     | planned |
| Flows                            | business flows                                      | planned |

Every module starts from the coverage matrices of the [formats](../formats/README.md) that export
its knowledge, so that each construct of those formats has a place in the model.
