# Operations module

The operations module holds what people need to run systems. Version 0.1 covers log sources.

Schema: [`modules/operations.schema.json`](../../schemas/0.1/modules/operations.schema.json).

## Log sources

Collection `logSources`, entity type `log-source`. A place where the logs of a component, deployment or resource can be found.

Members: the [common members](../core.md#every-entity), and:

| Member     | Type      | Description                                                                                    |
| ---------- | --------- | ---------------------------------------------------------------------------------------------- |
| `subject`  | reference | REQUIRED. What writes the logs. (`system`, `component`, `deployment`, `resource`)              |
| `kind`     | string    | What the logs record, such as application, access or audit. Other values are allowed.          |
| `format`   | string    | How entries are written, such as json, logfmt or text. Other values are allowed.               |
| `location` | string    | Where the logs are kept, such as an index, a log group or a path; links point to search pages. |

Links of a log source point to its search pages or dashboards.
