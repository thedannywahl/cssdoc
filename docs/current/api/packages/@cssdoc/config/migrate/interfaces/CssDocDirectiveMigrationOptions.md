# Interface: CssDocDirectiveMigrationOptions

Defined in: [packages/config/src/migration/report.ts:127](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L127)

Options for migrating CSS suppression directives.

## Extends

- [`CssDocConfigMigrationOptions`](CssDocConfigMigrationOptions.md)

## Properties

### configuration?

```ts
configuration?: CssDocConfiguration;
```

Defined in: [packages/config/src/migration/report.ts:129](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L129)

Effective grammar for this source, including custom record definitions.

***

### configurationError?

```ts
configurationError?: string;
```

Defined in: [packages/config/src/migration/report.ts:131](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L131)

A failed governing configuration lookup; prevents an issue-free fallback migration.

***

### dependencyStates?

```ts
dependencyStates?: ReadonlyMap<string, readonly string[]>;
```

Defined in: [packages/config/src/migration/report.ts:123](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L123)

Hashes authorized for selected dependencies by the migration journal.

#### Inherited from

[`CssDocConfigMigrationOptions`](CssDocConfigMigrationOptions.md).[`dependencyStates`](CssDocConfigMigrationOptions.md#dependencystates)

***

### inheritedStructureIgnore?

```ts
inheritedStructureIgnore?: readonly string[];
```

Defined in: [packages/config/src/migration/report.ts:119](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L119)

Effective legacy structure-ignore list inherited by this file, when the extends chain is known.

#### Inherited from

[`CssDocConfigMigrationOptions`](CssDocConfigMigrationOptions.md).[`inheritedStructureIgnore`](CssDocConfigMigrationOptions.md#inheritedstructureignore)

***

### path

```ts
path: string;
```

Defined in: [packages/config/src/migration/report.ts:115](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L115)

Project-relative path used in the migration report and issue IDs.

#### Inherited from

[`CssDocConfigMigrationOptions`](CssDocConfigMigrationOptions.md).[`path`](CssDocConfigMigrationOptions.md#path)

***

### previousFile?

```ts
previousFile?: CssDocConfigMigrationFile;
```

Defined in: [packages/config/src/migration/report.ts:117](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L117)

Prior outcome for this file, used to preserve and resume migration state.

#### Inherited from

[`CssDocConfigMigrationOptions`](CssDocConfigMigrationOptions.md).[`previousFile`](CssDocConfigMigrationOptions.md#previousfile)

***

### sourceVersion

```ts
sourceVersion: CssDocConfigSourceVersion;
```

Defined in: [packages/config/src/migration/report.ts:113](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L113)

Explicitly identifies the config's source version.

#### Inherited from

[`CssDocConfigMigrationOptions`](CssDocConfigMigrationOptions.md).[`sourceVersion`](CssDocConfigMigrationOptions.md#sourceversion)

***

### structureIgnoreContextError?

```ts
structureIgnoreContextError?: string;
```

Defined in: [packages/config/src/migration/report.ts:121](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L121)

Reason the inherited list could not be resolved, when available.

#### Inherited from

[`CssDocConfigMigrationOptions`](CssDocConfigMigrationOptions.md).[`structureIgnoreContextError`](CssDocConfigMigrationOptions.md#structureignorecontexterror)
