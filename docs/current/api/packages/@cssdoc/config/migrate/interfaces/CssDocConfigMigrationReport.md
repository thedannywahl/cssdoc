# Interface: CssDocConfigMigrationReport

Defined in: [packages/config/src/migration/report.ts:91](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L91)

Versioned report data for one config migration.

## Properties

### files

```ts
files: readonly CssDocConfigMigrationFile[];
```

Defined in: [packages/config/src/migration/report.ts:99](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L99)

Config file migration outcome.

***

### reportVersion

```ts
reportVersion: 1;
```

Defined in: [packages/config/src/migration/report.ts:93](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L93)

Independent migration report format version.

***

### sourceVersion

```ts
sourceVersion: CssDocConfigSourceVersion;
```

Defined in: [packages/config/src/migration/report.ts:95](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L95)

Explicit legacy config version being migrated.

***

### targetVersion

```ts
targetVersion: "1.0";
```

Defined in: [packages/config/src/migration/report.ts:97](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/report.ts#L97)

Target config version.
