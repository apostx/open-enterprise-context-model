# DBML

Identifier: `dbml`. Status: **partial**. Every construct of a DBML file that describes a database
has a place in the model, except the colours of references, groups and dependencies, sticky notes
and diagram views; architecture files (`diagram_type: arch`) do not yet.

- **Version:** DBML, as `@dbml/core` 13 parses it.
- **Parser:** the export tests compare the output with expected files, parse every file with
  `@dbml/core` 13.1 and read it back: the store, its enums, and every table, column, key, index,
  check, row, relation, table group and lineage edge that the exporter does not report as left out,
  and the structures of snapshots.
- **Output:** one file for each data store and one for each data snapshot,
  `<namespace>/<local identifier>.dbml`, or `<local identifier>.dbml` in the root namespace.

## Coverage matrix

### Files and projects

| DBML                                                  | Model                                                                                                                      |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| A file                                                | A [data store](../modules/data.md#data-stores) with its tables.                                                            |
| Front matter: `key: value` lines                      | The members of the store that DBML has no field for, such as `kind`, `owner`, `provider` and `tags`, and its `properties`. |
| Front matter `diagram_type: arch`, architecture files | Not covered yet: nodes, groups and links of architecture files come in a later version.                                    |
| `Project` name                                        | The store's `name`, else its local identifier.                                                                             |
| `Project` `database_type`                             | `engine`.                                                                                                                  |
| `Project` `Note`                                      | `description`, else `summary`.                                                                                             |
| Schemas: `schema.table`, `schema.enum`                | `schema` of tables and enums. Without it, DBML reads `public`.                                                             |
| `enum` and its values                                 | `enums` of the store: `name`, `schema`, and `values` with `name`.                                                          |
| `note` of an enum value                               | `description` of the value.                                                                                                |

### Tables and columns

| DBML                                                              | Model                                                                                                                                 |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `Table` name                                                      | A [table](../modules/data.md#tables) of the store: its `schema` and `name`, else its local identifier.                                |
| `note` and `Note` of a table                                      | `description`, else `summary`.                                                                                                        |
| Custom properties of a table                                      | Members that DBML has no setting for, such as `kind`, `owner`, `lifecycle`, `tags` and extensions, and `properties`.                  |
| Column name and type                                              | `columns`: `name` and `type`.                                                                                                         |
| `pk`, `primary key`                                               | `primaryKey` with one column and no other member.                                                                                     |
| `null`, `not null`                                                | `nullable`.                                                                                                                           |
| `unique`                                                          | `unique`.                                                                                                                             |
| `increment`                                                       | `autoIncrement`.                                                                                                                      |
| `default`: a string, number, `true`, `false`, `null`              | `default`.                                                                                                                            |
| `default`: an expression in backticks                             | `defaultExpression`.                                                                                                                  |
| `check`                                                           | `checks` of the column without `name`.                                                                                                |
| `note` of a column                                                | `description`.                                                                                                                        |
| Custom properties of a column                                     | `properties` and extensions of the column.                                                                                            |
| Inline `ref`                                                      | `relations` of the table; the exporter writes `Ref` statements.                                                                       |
| `indexes`: columns, expressions, `asc`, `desc`                    | `indexes`: `columns`, as column names, or `column` or `expression` with `order`.                                                      |
| `indexes`: `pk`                                                   | `primaryKey`, with `name`, `type` and `description`.                                                                                  |
| `indexes`: `unique`, `name`, `type`, `note`                       | `unique`, `name`, `type`, `description` of `indexes`; `uniqueKeys`, which DBML writes as unique indexes.                              |
| `checks`: expression and `name`                                   | `checks` of the table, and the named `checks` of its columns.                                                                         |
| `records`, in a table or outside it                               | `records`: `rows`, by column name.                                                                                                    |
| `records` values: strings, numbers, booleans, `null`, expressions | Values of rows; an expression is an object with `expression`.                                                                         |
| `records` `[example]`                                             | `example`.                                                                                                                            |
| `headercolor`                                                     | The `background` of the last element [style](../modules/views.md#styles), by identifier, whose tag is a tag or the kind of the table. |
| `as` aliases, `TablePartial` and `~partial`                       | Another way of writing a file: the exporter writes every table and column in full.                                                    |

### Snapshots

A [data snapshot](../modules/data.md#snapshots) becomes a file of its own, so that a viewer shows
the structure that one source gives, such as the database of one environment.

| DBML                       | Model                                                                                                                                                                                        |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A file of a snapshot       | A data snapshot: the structure that one source gives of a data store.                                                                                                                        |
| Front matter of a snapshot | The members of the snapshot that DBML has no field for: `store`, `origin`, `environment`, `capturedAt`, `revision` and the others.                                                           |
| `Project` of a snapshot    | The snapshot's `name`, else its local identifier; the `engine` of its store as `database_type`; its `description`, else `summary`, as `Note`.                                                |
| `enum` of a snapshot       | `enums` of the snapshot.                                                                                                                                                                     |
| `Table` of a snapshot      | A table structure with `columns`, written as a table is: its own members, with the `name`, `schema`, `description`, `summary`, `domain` and `kind` of the model's table where it gives none. |

### Between tables

| DBML                                                                              | Model                                                                                                                               |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `Ref`, in long, short or inline form                                              | A [relation](../modules/data.md#relations) of the referring table: `columns`, `table`, `targetColumns`.                             |
| `Ref` name                                                                        | `name`.                                                                                                                             |
| `>`, `<`                                                                          | `cardinality` many-to-one for `>`, one-to-many for `<`.                                                                             |
| `-`                                                                               | `cardinality` one-to-one; the referring end is the second.                                                                          |
| `<>`                                                                              | `cardinality` many-to-many.                                                                                                         |
| `?` at an end                                                                     | `optional`: `target` at the referenced end, `source` at the referring end, or `both`.                                               |
| Composite ends: `table.(a, b)`                                                    | Several `columns` and `targetColumns`.                                                                                              |
| `delete`, `update`: `cascade`, `restrict`, `set null`, `set default`, `no action` | `onDelete`, `onUpdate`: `cascade`, `restrict`, `set-null`, `set-default`, `no-action`.                                              |
| `note` of a `Ref`                                                                 | `description`.                                                                                                                      |
| Custom properties of a `Ref`                                                      | `properties` and extensions of the relation.                                                                                        |
| `color`                                                                           | Presentation.                                                                                                                       |
| `inactive` of a `Ref`                                                             | `enforced: false`: a relation that the database does not enforce.                                                                   |
| `TableGroup` and its tables                                                       | The `domain` of the tables: the group has the domain's `name`, else its local identifier.                                           |
| `note` of a `TableGroup`                                                          | The domain's `description`, else its `summary`.                                                                                     |
| Custom properties of a `TableGroup`                                               | Members of the domain that DBML has no setting for, such as `kind`, `owner` and `parent`, and its `properties`.                     |
| `color` of a `TableGroup`                                                         | Presentation.                                                                                                                       |
| `Dep`, in block or short form                                                     | A step of the [lineage](../modules/data.md#lineage) of the downstream table: `name`, `description`, `properties`.                   |
| `Dep` edges: `a -> b`, `a.x -> b.y`                                               | Items of `from`: `table`, with `sourceColumns` for upstream columns and `columns` for downstream columns.                           |
| `color` of a `Dep`                                                                | Presentation.                                                                                                                       |
| Sticky notes, `DiagramView`                                                       | Presentation.                                                                                                                       |
| `Metadata` blocks, imports                                                        | Another way of writing custom properties and of splitting files: the exporter writes custom properties inline, in one file a store. |

## Format block

DBML needs no format block: every construct above has a shared concept, or is presentation that
the [views module](../modules/views.md) does not hold.

## Export

Names are written as they are when they are plain identifiers (letters, digits and `_`, not
starting with a digit) and not DBML keywords; others are written in double quotes. Strings are
written in single quotes, with `\'`, `\\`, `\n`, `\r`, `\t` and `\u` escapes. Expressions are
written in backticks. A column type is written as it is when DBML reads it unchanged, such as
`varchar(255)` or `int[]`, and in double quotes otherwise, such as `"double precision"`.

- **Front matter:** values that are not strings are written as text: lists of strings joined with
  `, `, other values as JSON. A value that is empty, has spaces at its ends or starts with a quote
  is written in double quotes.
- **Custom properties:** keys are written with characters other than letters, digits and `_`
  turned into `_`, and with `_` before a leading digit; DBML reads them in lower case. Values that
  are not strings, numbers or booleans are written as text, as in the front matter.
- **Primary keys** with one column and no other member are written on the column; others as an
  index with `pk`.
- **Named checks of columns** are written in the table's `checks`, as DBML has no names for checks
  on a column.
- **Records:** a table gets the columns that any of its rows gives. A row that does not give one of
  them has an empty value there, which DBML reads as null.
- **Lineage:** each source column becomes an edge to each computed column. A step whose sources
  compute both the whole table and some of its columns becomes two `Dep` blocks with the same name,
  as DBML needs one level of downstream in a block.
- **Order:** front matter, project, enums, tables by identifier, relations, table groups by domain
  identifier, lineage. The tables of a snapshot file are in the order of the snapshot.
- **Snapshots:** a relation of a structure points to the structure that the snapshot gives for the
  other table; a relation to a table that the snapshot does not give is left out.

The exporter reports:

- `export-invalid-name` for two tables or two enums of a store that DBML reads as the same, as a
  table without `schema` is in `public`; the second is left out.
- `export-left-out` for two domains of a file with the same name, whose tables are left ungrouped; a
  custom property whose key DBML reads as a setting, such as `note`, or as the key of another one; a
  front matter key with `:`, a line break or spaces at its ends, a key that starts with `---`, the
  key `diagram_type`, or a value with a line break; an expression with a backtick; a table or table
  structure without columns, which DBML cannot hold; a relation or lineage source with a table of
  another store, with a table left out, or with a table that the snapshot does not give; a relation
  between the same columns as one written before; and lineage edges that an earlier step has.

### Not in the files

DBML has no place for groups, people, systems, components, actors, interfaces, interactions,
environments, resources, deployments, log sources, glossaries, topics, terms, documents, flows,
views, styles other than the header colours of tables, repositories, relationships, including
`reads` and `writes`, and the entities of the [contracts module](../modules/contracts.md), so the
exporter leaves them out; their identifiers can appear in front matter and custom properties, such
as `provider` and `owner`. It also leaves out the `description` of enums, and extensions of enums,
enum values, keys, indexes, checks and records, which DBML has no custom properties for.
