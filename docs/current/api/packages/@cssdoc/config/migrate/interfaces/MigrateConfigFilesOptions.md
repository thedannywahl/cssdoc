# Interface: MigrateConfigFilesOptions

Defined in: [packages/config/src/migration-runner.ts:60](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L60)

Options for migrating config files beneath one project root.

## Extended by

- [`MigrateCssDocHostConfigFilesOptions`](MigrateCssDocHostConfigFilesOptions.md)

## Properties

### files?

```ts
files?: readonly string[];
```

Defined in: [packages/config/src/migration-runner.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L64)

Project-relative config paths. Omit only when resuming an existing run.

***

### journalPath?

```ts
journalPath?: string;
```

Defined in: [packages/config/src/migration-runner.ts:70](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L70)

Project-relative path for the pending journal.

***

### reportPath?

```ts
reportPath?: string;
```

Defined in: [packages/config/src/migration-runner.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L68)

Project-relative path for the finalized report.

***

### requireExactSelection?

```ts
requireExactSelection?: boolean;
```

Defined in: [packages/config/src/migration-runner.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L74)

Require saved report and journal paths to match the supplied selection exactly.

***

### resume?

```ts
resume?: boolean;
```

Defined in: [packages/config/src/migration-runner.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L72)

Required to consume an existing report or recover a pending journal.

***

### root

```ts
root: string;
```

Defined in: [packages/config/src/migration-runner.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L62)

Project directory containing the files and migration state.

***

### sourceVersion

```ts
sourceVersion: CssDocConfigSourceVersion;
```

Defined in: [packages/config/src/migration-runner.ts:66](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L66)

Explicitly identifies the config source version.
