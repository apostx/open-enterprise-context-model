# Contributing

Thank you for helping to build the Open Enterprise Context Model.

## How changes are made

- **Specification first.** A change to the model starts in `spec/` and `schemas/`, with an
  architecture decision record in `docs/adr/` when it changes a principle. Tooling follows.
- **Formats through coverage matrices.** A new export format starts with its coverage matrix
  ([spec/formats](spec/formats/README.md)): every construct of the format, mapped to the model.
- **Examples are synthetic.** Use names and addresses from RFC 2606 (`example.com`) and made-up
  organisations. Never add data of real organisations or private documents.
- **English** in code, specification, documentation and commit messages.
- **Commits** follow [Conventional Commits](https://www.conventionalcommits.org/), such as
  `feat(core): resolve includes` or `docs(spec): define namespaces`.

## Checks

```sh
npm test
npm run typecheck
npm run format:check
```

The Structurizr export tests also parse their output with the official Structurizr DSL parser when
it is at hand. It needs Java 21 or later and Maven:

```sh
mvn -q -f packages/export/test/parsers/structurizr/pom.xml dependency:copy-dependencies
OECM_STRUCTURIZR_CLASSPATH="$PWD/packages/export/test/parsers/structurizr/target/dependency/*" npm test
```

Every diagnostic code has a test that triggers it.
