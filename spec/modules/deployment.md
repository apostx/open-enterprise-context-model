# Deployment module

The deployment module describes where systems run: environments, the infrastructure resources in
them, and the deployments of systems and components onto those resources, with the versions that
run.

Schema: [`modules/deployment.schema.json`](../../schemas/0.1/modules/deployment.schema.json).

## Environments

Collection `environments`, entity type `environment`. A deployment environment, such as production or staging.

Members: the [common members](../core.md#every-entity), and:

| Member | Type   | Description                                                                                                 |
| ------ | ------ | ----------------------------------------------------------------------------------------------------------- |
| `kind` | string | What kind of environment it is, such as production, staging, test or development. Other values are allowed. |

## Resources

Collection `resources`, entity type `resource`. An infrastructure resource: a cluster, a namespace, a virtual machine, a managed database, a bucket, a load balancer, a network.

Members: the [common members](../core.md#every-entity), the [members of owned entities](../core.md#owned-entities), and:

| Member         | Type            | Description                                                                                                                                                       |
| -------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kind`         | string          | What kind of resource it is, such as kubernetes-cluster, namespace, virtual-machine, database-server, bucket, load-balancer or network. Other values are allowed. |
| `environment`  | reference       | The environment the resource is in. Nested resources name their parent instead. (`environment`) Containment.                                                      |
| `parent`       | reference       | The resource this one is part of or runs in. (`resource`) Containment.                                                                                            |
| `system`       | reference       | The system the resource belongs to, when it serves one system. (`system`)                                                                                         |
| `technologies` | list of strings | Technologies the element is built with or runs on, such as languages, frameworks and products.                                                                    |
| `instances`    | integer         | How many identical instances of the resource there are.                                                                                                           |

A resource names its `environment`, or, when it is part of or runs in another resource, its `parent`, but not both: it is in the environment of its parent.

## Deployments

Collection `deployments`, entity type `deployment`. A system or component deployed to an environment, on resources.

Members: the [common members](../core.md#every-entity), the [members of owned entities](../core.md#owned-entities), and:

| Member         | Type                 | Description                                                                              |
| -------------- | -------------------- | ---------------------------------------------------------------------------------------- |
| `component`    | reference            | The component that is deployed. (`component`)                                            |
| `system`       | reference            | The system that is deployed, when it is deployed as a whole. (`system`)                  |
| `environment`  | reference            | The environment. Tools derive it from the resources when it is left out. (`environment`) |
| `resources`    | list of references   | The resources the deployment runs on. (`resource`)                                       |
| `version`      | string               | The version that runs, such as a release number or a commit.                             |
| `instances`    | integer              | How many instances run, on each resource.                                                |
| `endpoints`    | list of endpoints    | Where the deployment can be reached.                                                     |
| `healthChecks` | list of healthChecks | How the health of the deployment is checked.                                             |

A deployment names exactly one of `component` and `system`. When `environment` is left out, it is
the environment of the resources; a deployment SHOULD NOT name resources of other environments
than its own.

### Endpoints

| Member      | Type      | Description                                                |
| ----------- | --------- | ---------------------------------------------------------- |
| `url`       | URI       | REQUIRED. The URL, such as https://api.example.com/orders. |
| `interface` | reference | The interface reached at this address. (`interface`)       |

### Health checks

| Member     | Type    | Description                             |
| ---------- | ------- | --------------------------------------- |
| `name`     | string  | REQUIRED.                               |
| `url`      | URI     | REQUIRED. The URL that is checked.      |
| `interval` | integer | Seconds between checks.                 |
| `timeout`  | integer | Milliseconds after which a check fails. |
