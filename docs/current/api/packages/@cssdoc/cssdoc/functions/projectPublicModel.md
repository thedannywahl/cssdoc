# Function: projectPublicModel()

```ts
function projectPublicModel(entries, options): CssDocEntry[];
```

Defined in: [packages/index/src/public-model.ts:487](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L487)

Project private content and private-target links without modifying the input model.

A caller should supply lookups for the original source of every prose field.
Missing, ambiguous, and unavailable references become literal labels without publishing targets.
The returned strings contain literal labels as plain text; they must not be interpreted as
Markdown without separately preserving and escaping literal fragments.

## Parameters

### entries

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Original records, including private reference targets.

### options

[`PublicModelOptions`](../interfaces/PublicModelOptions.md)

Source lookups and optional rendering of literal labels.

## Returns

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Public records with private content and target identities removed.

## Throws

If a field has conflicting possible prose interpretations.
