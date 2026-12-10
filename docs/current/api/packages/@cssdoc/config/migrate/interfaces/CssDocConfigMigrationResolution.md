# Interface: CssDocConfigMigrationResolution

Defined in: [packages/config/src/migration/report.ts:141](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L141)

Author-confirmed edits and updated source locations for one report entry.

## Properties

### content

```ts
content: string;
```

Defined in: [packages/config/src/migration/report.ts:145](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L145)

Current file contents after the author applied the reviewed resolution.

***

### issueRanges

```ts
issueRanges: Readonly<Record<string, CssDocConfigMigrationRange | null>>;
```

Defined in: [packages/config/src/migration/report.ts:149](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L149)

New range, or null when no range applies, for every issue that remains unresolved.

***

### path

```ts
path: string;
```

Defined in: [packages/config/src/migration/report.ts:143](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L143)

Project-relative path of the reviewed config.

***

### resolvedIssueIds

```ts
resolvedIssueIds: readonly string[];
```

Defined in: [packages/config/src/migration/report.ts:147](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L147)

Issue IDs explicitly resolved by the author.
