# Function: parseCssDocConfigMigrationReport()

```ts
function parseCssDocConfigMigrationReport(source): CssDocConfigMigrationReport;
```

Defined in: [packages/config/src/migration/report.ts:465](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L465)

Parses and validates a saved version 1 migration report.

## Parameters

### source

`string`

JSON-serialized report contents.

## Returns

[`CssDocConfigMigrationReport`](../interfaces/CssDocConfigMigrationReport.md)

A validated report with no untrusted fields retained.

## Throws

SyntaxError If the report isn't valid JSON.

## Throws

TypeError If the report shape or its status/hash invariants are invalid.
