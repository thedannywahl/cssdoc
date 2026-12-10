# Interface: RecordMigrationResolutionOptions

Defined in: [packages/config/src/migration-runner.ts:95](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L95)

Options for recording a reviewed migration file in its saved report.

## Properties

### journalPath?

```ts
journalPath?: string;
```

Defined in: [packages/config/src/migration-runner.ts:103](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L103)

Project-relative pending journal; resolution requires no journal.

***

### reportPath?

```ts
reportPath?: string;
```

Defined in: [packages/config/src/migration-runner.ts:101](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L101)

Project-relative saved migration report.

***

### resolutionPath

```ts
resolutionPath: string;
```

Defined in: [packages/config/src/migration-runner.ts:99](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L99)

Project-relative JSON file with path, resolvedIssueIds, and remaining issueRanges.

***

### root

```ts
root: string;
```

Defined in: [packages/config/src/migration-runner.ts:97](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration-runner.ts#L97)

Project directory containing the migration state.
