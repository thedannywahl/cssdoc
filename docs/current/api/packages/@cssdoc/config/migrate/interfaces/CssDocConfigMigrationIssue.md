# Interface: CssDocConfigMigrationIssue

Defined in: [packages/config/src/migration/report.ts:56](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L56)

An unresolved config migration decision.

## Properties

### code

```ts
code: 
  | "ambiguous-legacy-syntax"
  | "unsupported-legacy-syntax"
  | "conflicting-declarations"
  | "unsupported-config-setting"
  | "ambiguous-rule-mapping"
  | "dynamic-host-config"
  | "manual-integration-update"
  | "file-changed"
  | "file-missing"
  | "file-moved"
  | "file-read-failed"
  | "file-write-failed"
  | "report-missing"
  | "report-invalid"
  | "report-version-unsupported"
  | "report-write-failed"
  | "journal-invalid"
  | "journal-write-failed";
```

Defined in: [packages/config/src/migration/report.ts:60](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L60)

Broad issue category.

***

### id

```ts
id: string;
```

Defined in: [packages/config/src/migration/report.ts:58](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L58)

Stable identifier derived from the file, code, range, and reason.

***

### range?

```ts
range?: CssDocConfigMigrationRange;
```

Defined in: [packages/config/src/migration/report.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L62)

Source range when the issue maps to authored JSONC.

***

### reason

```ts
reason: string;
```

Defined in: [packages/config/src/migration/report.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L64)

Actionable explanation of the unresolved conversion.
