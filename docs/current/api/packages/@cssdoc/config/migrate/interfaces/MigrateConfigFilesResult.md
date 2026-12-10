# Interface: MigrateConfigFilesResult

Defined in: [packages/config/src/migration-runner.ts:87](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L87)

Result of applying or recovering a config migration run.

## Properties

### changedFiles

```ts
changedFiles: readonly string[];
```

Defined in: [packages/config/src/migration-runner.ts:91](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L91)

Paths whose file content changed during this invocation.

***

### report

```ts
report: CssDocConfigMigrationReport;
```

Defined in: [packages/config/src/migration-runner.ts:89](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L89)

Finalized report, including unselected prior report entries.
