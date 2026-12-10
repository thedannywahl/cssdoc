# Interface: CssElementProfile

Defined in: [packages/core/src/model.ts:296](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L296)

The resolved element constraints for one `@element` declaration profile.

- `any=true` means unrestricted elements.
- `allowed` is the effective allow-set after group expansion and negation.

## Properties

### allowed

```ts
allowed: string[];
```

Defined in: [packages/core/src/model.ts:300](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L300)

The normalized effective allow-set (sorted, de-duplicated).

***

### any

```ts
any: boolean;
```

Defined in: [packages/core/src/model.ts:298](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L298)

Whether this profile allows any HTML element.

***

### exclude

```ts
exclude: string[];
```

Defined in: [packages/core/src/model.ts:304](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L304)

Negated element names after normalization (sorted, de-duplicated).

***

### excludedGroups

```ts
excludedGroups: string[];
```

Defined in: [packages/core/src/model.ts:308](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L308)

Negated MDN-style group aliases (sorted, de-duplicated).

***

### groups

```ts
groups: string[];
```

Defined in: [packages/core/src/model.ts:306](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L306)

Positively authored MDN-style group aliases (sorted, de-duplicated).

***

### include

```ts
include: string[];
```

Defined in: [packages/core/src/model.ts:302](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L302)

Positively authored element names after normalization (sorted, de-duplicated).
