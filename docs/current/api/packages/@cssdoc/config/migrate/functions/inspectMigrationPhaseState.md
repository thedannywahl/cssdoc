# Function: inspectMigrationPhaseState()

```ts
function inspectMigrationPhaseState(options): object;
```

Defined in: [packages/config/src/migration/phase-state.ts:79](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/phase-state.ts#L79)

Validate a phase's saved state, selection, version, and input hashes without writing.
A pending journal is authoritative for input hashes when a report is also present.

## Parameters

### options

[`InspectMigrationPhaseOptions`](../interfaces/InspectMigrationPhaseOptions.md)

## Returns

`object`

### hasJournal

```ts
hasJournal: boolean;
```

### hasReport

```ts
hasReport: boolean;
```
