# Interface: CssDocConfigMigrationResult

Defined in: [packages/config/src/migration/report.ts:103](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L103)

Result of migrating one config's source text.

## Properties

### content

```ts
content: string;
```

Defined in: [packages/config/src/migration/report.ts:105](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L105)

Proposed JSONC contents; unresolved issues do not discard safe edits.

***

### report

```ts
report: CssDocConfigMigrationReport;
```

Defined in: [packages/config/src/migration/report.ts:107](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L107)

Structured migration report for the input config.
