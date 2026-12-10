# Interface: InspectMigrationPhaseOptions

Defined in: [packages/config/src/migration/phase-state.ts:18](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/phase-state.ts#L18)

Phase inputs and reserved state locations to inspect without mutating files.

## Properties

### files

```ts
files: readonly string[];
```

Defined in: [packages/config/src/migration/phase-state.ts:22](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/phase-state.ts#L22)

Frozen project-relative paths selected for this phase.

***

### journalPath

```ts
journalPath: string;
```

Defined in: [packages/config/src/migration/phase-state.ts:28](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/phase-state.ts#L28)

Project-relative pending journal path.

***

### reportPath

```ts
reportPath: string;
```

Defined in: [packages/config/src/migration/phase-state.ts:26](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/phase-state.ts#L26)

Project-relative report path.

***

### root

```ts
root: string;
```

Defined in: [packages/config/src/migration/phase-state.ts:20](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/phase-state.ts#L20)

Project directory containing the migration state.

***

### sourceVersion

```ts
sourceVersion: CssDocConfigSourceVersion;
```

Defined in: [packages/config/src/migration/phase-state.ts:24](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/phase-state.ts#L24)

Legacy version expected in saved state.
