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

The Protocol Buffers export tests compile their output with buf, a development dependency. When
`OECM_PROTOC` names a protoc, such as one from the
[protobuf releases](https://github.com/protocolbuffers/protobuf/releases), they compile it with
protoc too and check that both give the same descriptors; they were written with protoc 37.0:

```sh
OECM_PROTOC=/path/to/protoc npm test
```

The Avro export tests parse their output with avro-js, a development dependency, and with the Java
library of Avro when it is at hand. It needs Java and Maven; the check was written with Java 21:

```sh
mvn -q -f packages/export/test/parsers/avro/pom.xml dependency:copy-dependencies
OECM_AVRO_CLASSPATH="$PWD/packages/export/test/parsers/avro/target/dependency/*" npm test
```

The ArchiMate export tests read their output with fast-xml-parser, a development dependency. When
`OECM_ARCHIMATE_SCHEMAS` names a directory with the XML schemas of the exchange format and Archi's
table of allowed relationships, they validate the output with xmllint and check every relationship
against the table. The script fetches both from the Archi repository at a pinned commit:

```sh
packages/export/test/parsers/archimate/fetch.sh
OECM_ARCHIMATE_SCHEMAS="$PWD/packages/export/test/parsers/archimate/target" npm test
```

The BPMN export tests read their output with bpmn-moddle, the parser of bpmn.io, a development
dependency. When xmllint is installed, they also validate the output with the XML schema of BPMN
2.0 that bpmn-moddle ships.

The SQL export tests run every script on PostgreSQL and MySQL when `OECM_POSTGRES_URL` and
`OECM_MYSQL_URL` name servers, and read back from the catalog of the database what it holds. Each
script runs in a new database, which the test drops afterwards, as it does the MySQL databases of
the schemas of tables, so use servers that hold nothing else. With Docker:

```sh
docker run -d --name oecm-postgres -p 5432:5432 -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16
docker run -d --name oecm-mysql -p 3306:3306 -e MYSQL_ALLOW_EMPTY_PASSWORD=yes mysql:8.0
OECM_POSTGRES_URL=postgresql://postgres@localhost:5432/postgres \
  OECM_MYSQL_URL=mysql://root@127.0.0.1:3306 npm test
```

The MongoDB export tests run every script with mongosh when `OECM_MONGODB_URL` names a server and
`OECM_MONGOSH` the shell, and read back the collections, validators, indexes and documents. Each
script runs in a new database, which the test drops afterwards with the databases of the schemas
of tables. With Docker and npm:

```sh
docker run -d --name oecm-mongo -p 27017:27017 mongo:8.0
npm install --prefix /tmp/mongosh mongosh@2
OECM_MONGODB_URL=mongodb://127.0.0.1:27017 \
  OECM_MONGOSH=/tmp/mongosh/node_modules/.bin/mongosh npm test
```

The Elasticsearch export tests send every request to the server that `OECM_ELASTICSEARCH_URL`
names, with indexes under names of their own, read back the mappings and documents, and delete the
indexes. With Docker:

```sh
docker run -d --name oecm-elasticsearch -p 9200:9200 -e discovery.type=single-node \
  -e xpack.security.enabled=false docker.elastic.co/elasticsearch/elasticsearch:8.17.0
OECM_ELASTICSEARCH_URL=http://127.0.0.1:9200 npm test
```

The DynamoDB export tests check every template with cfn-lint when `OECM_CFN_LINT` names it, and
create the tables and write the items in DynamoDB Local when `OECM_DYNAMODB_URL` names it, each
table under a name of its own, which the test deletes afterwards. With pip and Docker:

```sh
python3 -m venv /tmp/cfn && /tmp/cfn/bin/pip install cfn-lint
docker run -d --name oecm-dynamodb -p 8000:8000 amazon/dynamodb-local
OECM_CFN_LINT=/tmp/cfn/bin/cfn-lint OECM_DYNAMODB_URL=http://127.0.0.1:8000 npm test
```

Some tests open the files in the viewers of their formats:

- With `OECM_BROWSER=1`, they open the BPMN files in bpmn.io and the OpenAPI and AsyncAPI documents
  in Swagger UI and the AsyncAPI React component, development dependencies, in the Chromium of
  Playwright (`npx playwright install chromium`).
- When `OECM_MARQUEZ_URL` names a Marquez server, they send it the OpenLineage events and read back
  the jobs, datasets and lineage graph.
- When `OECM_KIBANA_URL` names a Kibana that reads the Elasticsearch server of the tests, they send
  the requests through its Console and read the indexes through data views.
- When `OECM_CALM` names the CALM command line, they run `calm validate --strict` and
  `calm docify` on the CALM architecture.

```sh
docker run -d --name oecm-kibana -p 5601:5601 \
  -e ELASTICSEARCH_HOSTS=http://host.docker.internal:9200 docker.elastic.co/kibana/kibana:8.17.0
npm install --prefix /tmp/calm @finos/calm-cli@1.76.0
OECM_BROWSER=1 OECM_MARQUEZ_URL=http://127.0.0.1:5000 OECM_KIBANA_URL=http://127.0.0.1:5601 \
  OECM_CALM=/tmp/calm/node_modules/.bin/calm npm test
```

[Marquez](https://github.com/MarquezProject/marquez) runs with its own Docker Compose file.

Every diagnostic code has a test that triggers it.

## Releases

Work happens on `develop`; `main` receives released versions. For a release:

1. Set the version in every `package.json` and run `npm install --package-lock-only`.
2. Add the version to [CHANGELOG.md](CHANGELOG.md), and set the status in
   [README.md](README.md) and [spec/README.md](spec/README.md).
3. Run every check above, the official parsers included.
4. Merge `develop` into `main` and tag the merge `v<version>`.

A new version of the specification gets its own schema directory, such as `schemas/0.2`, and the
`oecm` member of models states it.
