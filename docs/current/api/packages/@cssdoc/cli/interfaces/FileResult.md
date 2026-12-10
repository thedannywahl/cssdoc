# Interface: FileResult

Defined in: [packages/cli/src/index.ts:17](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L17)

One file's lint results.

## Properties

### file

```ts
file: string;
```

Defined in: [packages/cli/src/index.ts:19](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L19)

Path relative to the lint run's working directory.

***

### violations

```ts
violations: Violation[];
```

Defined in: [packages/cli/src/index.ts:21](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/cli/src/index.ts#L21)

Violations reported for this file.
