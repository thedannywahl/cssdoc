# Interface: ProjectLintContext

Defined in: [packages/config/src/project/load.ts:30](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L30)

Project inputs used to lint one source against its siblings and providers.

## Properties

### currentSourceKey?

```ts
currentSourceKey?: string;
```

Defined in: [packages/config/src/project/load.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L34)

Portable key of the current source when it is included in the project lookup.

***

### providerEntries

```ts
providerEntries: readonly CssDocEntry[];
```

Defined in: [packages/config/src/project/load.ts:38](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L38)

Provider records visible to relationship checks.

***

### referenceLookup

```ts
referenceLookup: ReferenceLookup;
```

Defined in: [packages/config/src/project/load.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L32)

Source and provider scopes used for reference resolution.

***

### referenceScopeComplete

```ts
referenceScopeComplete: boolean;
```

Defined in: [packages/config/src/project/load.ts:40](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L40)

False when the current source isn't fully represented in the project lookup.

***

### siblingEntries

```ts
siblingEntries: readonly CssDocEntry[];
```

Defined in: [packages/config/src/project/load.ts:36](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L36)

Other project records visible to relationship checks.
