# Interface: MigrateCssDocHostConfigFilesOptions

Defined in: [packages/config/src/migration-runner.ts:81](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L81)

Options for migrating static or dynamic ESLint and Stylelint host configs.

## Extends

- [`MigrateConfigFilesOptions`](MigrateConfigFilesOptions.md)

## Properties

### files?

```ts
files?: readonly string[];
```

Defined in: [packages/config/src/migration-runner.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L64)

Project-relative config paths. Omit only when resuming an existing run.

#### Inherited from

[`MigrateConfigFilesOptions`](MigrateConfigFilesOptions.md).[`files`](MigrateConfigFilesOptions.md#files)

***

### host

```ts
host: "eslint" | "stylelint";
```

Defined in: [packages/config/src/migration-runner.ts:83](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L83)

Host whose static JSON/JSONC options are migrated; dynamic configs require manual review.

***

### journalPath?

```ts
journalPath?: string;
```

Defined in: [packages/config/src/migration-runner.ts:70](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L70)

Project-relative path for the pending journal.

#### Inherited from

[`MigrateConfigFilesOptions`](MigrateConfigFilesOptions.md).[`journalPath`](MigrateConfigFilesOptions.md#journalpath)

***

### reportPath?

```ts
reportPath?: string;
```

Defined in: [packages/config/src/migration-runner.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L68)

Project-relative path for the finalized report.

#### Inherited from

[`MigrateConfigFilesOptions`](MigrateConfigFilesOptions.md).[`reportPath`](MigrateConfigFilesOptions.md#reportpath)

***

### requireExactSelection?

```ts
requireExactSelection?: boolean;
```

Defined in: [packages/config/src/migration-runner.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L74)

Require saved report and journal paths to match the supplied selection exactly.

#### Inherited from

[`MigrateConfigFilesOptions`](MigrateConfigFilesOptions.md).[`requireExactSelection`](MigrateConfigFilesOptions.md#requireexactselection)

***

### resume?

```ts
resume?: boolean;
```

Defined in: [packages/config/src/migration-runner.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L72)

Required to consume an existing report or recover a pending journal.

#### Inherited from

[`MigrateConfigFilesOptions`](MigrateConfigFilesOptions.md).[`resume`](MigrateConfigFilesOptions.md#resume)

***

### root

```ts
root: string;
```

Defined in: [packages/config/src/migration-runner.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L62)

Project directory containing the files and migration state.

#### Inherited from

[`MigrateConfigFilesOptions`](MigrateConfigFilesOptions.md).[`root`](MigrateConfigFilesOptions.md#root)

***

### sourceVersion

```ts
sourceVersion: CssDocConfigSourceVersion;
```

Defined in: [packages/config/src/migration-runner.ts:66](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L66)

Explicitly identifies the config source version.

#### Inherited from

[`MigrateConfigFilesOptions`](MigrateConfigFilesOptions.md).[`sourceVersion`](MigrateConfigFilesOptions.md#sourceversion)
