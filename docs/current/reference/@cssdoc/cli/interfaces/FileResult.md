# Interface: FileResult

Defined in: [packages/cli/src/index.ts:16](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L16)

One file's lint results.

## Properties

### file

```ts
file: string;
```

Defined in: [packages/cli/src/index.ts:18](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L18)

Path relative to the lint run's working directory.

***

### violations

```ts
violations: Violation[];
```

Defined in: [packages/cli/src/index.ts:20](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/cli/src/index.ts#L20)

Violations reported for this file.
