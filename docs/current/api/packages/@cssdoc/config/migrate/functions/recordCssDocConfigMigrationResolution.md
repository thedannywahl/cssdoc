# Function: recordCssDocConfigMigrationResolution()

```ts
function recordCssDocConfigMigrationResolution(report, resolution): CssDocConfigMigrationReport;
```

Defined in: [packages/config/src/migration/report.ts:486](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L486)

Records an author's resolution without discarding other unresolved migration issues.

## Parameters

### report

[`CssDocConfigMigrationReport`](../interfaces/CssDocConfigMigrationReport.md)

Previously validated or generated migration report.

### resolution

[`CssDocConfigMigrationResolution`](../interfaces/CssDocConfigMigrationResolution.md)

Reviewed file contents, resolved IDs, and updated issue ranges.

## Returns

[`CssDocConfigMigrationReport`](../interfaces/CssDocConfigMigrationReport.md)

A new report with the file fingerprints updated to the reviewed contents.

## Throws

TypeError If the file, issue IDs, or supplied ranges don't match the report.
