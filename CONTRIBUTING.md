# Contributing

Thank you for helping to build the Open Enterprise Context Model. This repository is the
specification; changes to the software belong to the
[implementations](README.md#implementations).

## How changes are made

- **Specification first.** A change to the model starts here, in `spec/` and `schemas/`, with an
  architecture decision record in `docs/adr/` when it changes a principle. Tooling follows.
- **Text and schemas together.** A member that the text describes is in the schemas of the same
  version, and the other way round.
- **Formats through coverage matrices.** A new export format starts with its coverage matrix
  ([spec/formats](spec/formats/README.md)): every construct of the format, mapped to the model.
- **Examples are synthetic.** Use names and addresses from RFC 2606 (`example.com`) and made-up
  organisations. Never add data of real organisations or private documents.
- **English** in specification, documentation and commit messages.
- **Commits** follow [Conventional Commits](https://www.conventionalcommits.org/), such as
  `feat(spec): add log sources` or `docs(adr): record the split`.

## Checks

The tests of the [reference tooling](https://github.com/oecm-org/oecm-tools) check the
specification: the schemas on their own, the examples in the text, the example models, and each
coverage matrix against the official definition of its format and against what the exporter writes.
They read a copy of this repository. To check a change, commit it here, on any branch, and take
that commit into a checkout of the tooling:

```sh
cd ../oecm-tools
npm run spec:sync -- ../open-enterprise-context-model
npm test
```

A change that the tooling has to follow, such as a new member or format, then gets a pull request
in both repositories.

Markdown and JSON are formatted with Prettier, with the settings of this repository:

```sh
npx prettier@3 --check .
```

## Releases

Work happens on `main`, which can therefore hold a version that is not released yet: the changelog
lists it as unreleased, and the status in the README names the released one. For a release:

1. Add the version to [CHANGELOG.md](CHANGELOG.md), and set the status in
   [README.md](README.md) and [spec/README.md](spec/README.md).
2. Run the checks above with the tooling that implements the version.
3. Tag the commit `v<version>`.

A new version of the specification gets its own schema directory, such as `schemas/1.1`, and the
`oecm` member of models states it.
