# Function: resolveMigrationProjectPath()

```ts
function resolveMigrationProjectPath(
   root, 
   value, 
   allowMissingParents?
): object;
```

Defined in: [packages/config/src/migration/preflight.ts:48](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/migration/preflight.ts#L48)

Validate and normalize a project-relative migration path without writing to disk.
The final path may not exist; callers must check the type of input they require.

## Parameters

### root

`string`

Project root, resolved to its real path before validation.

### value

`string`

Project-relative POSIX path.

### allowMissingParents?

`boolean` = `false`

Permit missing parents when validating a glob's literal prefix.

## Returns

`object`

Absolute and normalized project-relative paths.

### absolute

```ts
absolute: string;
```

### relative

```ts
relative: string;
```

## Throws

If the root or any path component is unsafe.
