# Function: scanClassUsages()

```ts
function scanClassUsages(source): ClassUsageSite[];
```

Defined in: [packages/embedded/src/class-usage.ts:153](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/class-usage.ts#L153)

Scan a host document (HTML, JSX, Vue, Svelte, …) for the places component classes are **used**, so
the consumer-usage rules (unknown-modifier/part/state) can run in templates. Returns one site per
element with every class token and its source offset. Dynamic expressions are best-effort — only
string/template **literals** are read (a `:class="{ active: x }"` object key or a computed name is
not), which is enough for the common `class="…"`, `:class="[ '…' ]"`, and `class:name` forms. A
template literal's `${…}` interpolations are masked out before tokenizing, so an `-icon-` prefix
reads as the static prefix `-icon-` rather than the raw (unmatchable) expression text.

## Parameters

### source

`string`

The complete host-language source to scan.

## Returns

[`ClassUsageSite`](../interfaces/ClassUsageSite.md)[]

Class usage sites in source order, with offsets into the original source.
