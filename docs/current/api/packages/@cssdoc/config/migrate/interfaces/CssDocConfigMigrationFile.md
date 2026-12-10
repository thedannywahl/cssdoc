# Interface: CssDocConfigMigrationFile

Defined in: [packages/config/src/migration/report.ts:68](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L68)

Per-file outcome returned by the config migration API.

## Properties

### afterSha256

```ts
afterSha256: string;
```

Defined in: [packages/config/src/migration/report.ts:76](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L76)

SHA-256 of the proposed file contents.

***

### beforeSha256

```ts
beforeSha256: string;
```

Defined in: [packages/config/src/migration/report.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L74)

SHA-256 of the original file contents.

***

### changes?

```ts
changes?: readonly string[];
```

Defined in: [packages/config/src/migration/report.ts:80](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L80)

Descriptions of deterministic rewrites applied to the file.

***

### issues

```ts
issues: readonly CssDocConfigMigrationIssue[];
```

Defined in: [packages/config/src/migration/report.ts:78](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L78)

Unresolved conversions that need author review.

***

### legacyStructureIgnore?

```ts
legacyStructureIgnore?: 
  | {
  kind: "none" | "reset";
}
  | {
  kind: "add";
  patterns: readonly string[];
};
```

Defined in: [packages/config/src/migration/report.ts:87](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L87)

Original additive structure-ignore operation, used when a later run migrates dependents.

***

### path

```ts
path: string;
```

Defined in: [packages/config/src/migration/report.ts:70](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L70)

Project-relative path supplied by the caller.

***

### status

```ts
status: "migrated" | "unchanged" | "needs-review";
```

Defined in: [packages/config/src/migration/report.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L72)

Final migration status for this file.

***

### structureIgnoreContext?

```ts
structureIgnoreContext?: object;
```

Defined in: [packages/config/src/migration/report.ts:82](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L82)

Snapshot of inherited structure policy used to reproduce a pending migration.

#### dependencies

```ts
dependencies: readonly object[];
```

#### inherited

```ts
inherited: readonly string[];
```
