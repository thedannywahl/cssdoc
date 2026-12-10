# Interface: CssDocConfigMigrationOptions

Defined in: [packages/config/src/migration/report.ts:111](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L111)

Options for migrating one config's source text.

## Extended by

- [`CssDocDirectiveMigrationOptions`](CssDocDirectiveMigrationOptions.md)
- [`CssDocHostConfigMigrationOptions`](CssDocHostConfigMigrationOptions.md)

## Properties

### dependencyStates?

```ts
dependencyStates?: ReadonlyMap<string, readonly string[]>;
```

Defined in: [packages/config/src/migration/report.ts:123](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L123)

Hashes authorized for selected dependencies by the migration journal.

***

### inheritedStructureIgnore?

```ts
inheritedStructureIgnore?: readonly string[];
```

Defined in: [packages/config/src/migration/report.ts:119](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L119)

Effective legacy structure-ignore list inherited by this file, when the extends chain is known.

***

### path

```ts
path: string;
```

Defined in: [packages/config/src/migration/report.ts:115](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L115)

Project-relative path used in the migration report and issue IDs.

***

### previousFile?

```ts
previousFile?: CssDocConfigMigrationFile;
```

Defined in: [packages/config/src/migration/report.ts:117](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L117)

Prior outcome for this file, used to preserve and resume migration state.

***

### sourceVersion

```ts
sourceVersion: CssDocConfigSourceVersion;
```

Defined in: [packages/config/src/migration/report.ts:113](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L113)

Explicitly identifies the config's source version.

***

### structureIgnoreContextError?

```ts
structureIgnoreContextError?: string;
```

Defined in: [packages/config/src/migration/report.ts:121](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L121)

Reason the inherited list could not be resolved, when available.
