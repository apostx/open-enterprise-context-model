# Online Boutique

[Online Boutique](https://github.com/GoogleCloudPlatform/microservices-demo), the microservices
demo of Google Cloud, as a model kept in pieces: each service has a model next to its code, as a
team that owns a repository would keep it, and the shared protos have one of their own.

| Document                  | Holds                                                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------------------- |
| `oecm.yaml`               | The system, its repository, maintainers and cluster; aggregates the other models                     |
| `protos/oecm.yaml`        | The messages of `protos/demo.proto`, in the `hipstershop` namespace and protobuf package             |
| `src/<service>/oecm.yaml` | A service in its own namespace: its component, gRPC interface, the calls it makes and its deployment |

The facts come from the demo at commit `bf5eb82` (release v0.10.7): the services and their
languages from its README, the calls from their code, and the deployments from
`release/kubernetes-manifests.yaml`. The optional shopping assistant service is left out.

```sh
npm run oecm -- validate examples/online-boutique/oecm.yaml
npm run oecm -- validate --partial --root examples/online-boutique \
  examples/online-boutique/src/cartservice/oecm.yaml
npm run oecm -- export examples/online-boutique/oecm.yaml --format protobuf -o out
```

The [tests](../../packages/export/test/online-boutique.test.ts) check that:

- the whole model is valid, and each piece is valid on its own but for what the others define;
- the same model is read when each piece comes from a repository of its own at a pinned revision,
  and a piece that changed after it was pinned is refused;
- the Protocol Buffers export describes what the demo's own `protos/demo.proto` does: the same
  file, package, messages, fields, numbers, comments and services, compiled with buf. Only the
  order of the methods in a service differs: the export writes them by name;
- every export writes the model without errors.

Online Boutique is © Google LLC, under the Apache License 2.0;
[`demo.proto`](../../packages/export/test/fixtures/online-boutique/demo.proto) is a copy of its
file.
