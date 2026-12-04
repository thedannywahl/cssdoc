<script setup>
import { data } from "../../../.vitepress/data/lint-rule-reference.data";

const severityBadge = { off: "info", warn: "warning", error: "danger" };
</script>

# Lint rules and diagnostics

Use [Set up linting](/guide/setup/linting) to enable checks in your project. To change severity or scope,
see [lint settings](/reference/project/config#lint-rules).

## Rule index

Defaults apply when you enable the relevant checks and leave the rule severity unset. Some rules
also need project settings, such as a naming convention or custom-property namespaces.

<section v-for="group in data" :key="group.id">
  <h3 :id="group.id">{{ group.title }}</h3>
  <p>{{ group.description }}</p>
  <table :aria-labelledby="group.id" :class="$style.rules">
    <thead>
      <tr>
        <th scope="col">Rule</th>
        <th scope="col">Default</th>
        <th scope="col">Applies to</th>
        <th scope="col">Triggers when</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="rule in group.rules" :key="rule.name" :id="rule.name">
        <th scope="row"><code>{{ rule.name }}</code></th>
        <td><Badge :type="severityBadge[rule.severity]" :text="rule.severity" /></td>
        <td>{{ rule.applicability }}</td>
        <td v-html="rule.descriptionHtml" />
      </tr>
    </tbody>
  </table>
  <details v-for="rule in group.rules" :key="`${rule.name}-examples`" :id="`${rule.name}-examples`" :class="$style.examples">
    <summary><code>{{ rule.name }}</code> examples</summary>
    <div v-html="rule.examplesHtml" />
  </details>
</section>

## Worked examples

### Class usage

The ESLint plugin's `cssdoc/valid-class-usage` rule checks how HTML and JSX use documented
classes. It reports unknown and deprecated modifiers and checks allowed host elements declared with
[`@element`](/reference/authoring/doc-comment-tags#allowed-html-elements). The rule uses the nearest CSSDoc
project's sources and providers, or reports no class usage diagnostics without a configuration.

The JSX check also runs through oxlint's `jsPlugins`. Use Stylelint alongside oxlint for CSS
doc-comment checks. See the [ESLint plugin setup](https://github.com/thedannywahl/cssdoc/tree/main/plugins/eslint)
for class usage configuration, including HTML and oxlint.

For the [documented button](/guide/write/authoring), the class usage check accepts `button--quiet`
and flags `button--loud`.

::: code-group

<<< ../../../../examples/button/button.css#component{css} [button.css]

<!-- prettier-ignore -->
```html [index.html] diagnostic-warning="button--loud"
<button class="button button--quiet">Cancel</button>
<button class="button button--loud">Save</button> <!-- [!code warning] -->
Warning: unknown-modifier - ".button--loud" is not a documented  <!-- [!code warning] -->
modifier of "button". <!-- [!code warning] -->
```

:::

### Resolve an ambiguous structure reference

If a component and a utility share the ID `badge`, cssdoc reports
[`ambiguous-reference`](#ambiguous-reference) for the untyped `@badge` reference:

<!-- prettier-ignore -->
```css diagnostic-warning="@badge" invalid=ambiguous-reference,duplicate-record-id-cross-kind
/**
 * @component shell
 * @structure
 * .shell {
 *   @badge {}
 * }
 */

.shell {
  display: flex;
}

/** @component badge */ /* [!code warning] */
/* Warning: duplicate-record-id-cross-kind - Record id "badge" is shared */ /* [!code warning] */
/* across kinds (component, utility); use typed structure refs like @component badge. */ /* [!code warning] */
.badge {
  display: inline-block;
}

/** @utility badge */ /* [!code warning] */
/* Warning: duplicate-record-id-cross-kind - Record id "badge" is shared */ /* [!code warning] */
/* across kinds (component, utility); use typed structure refs like @component badge. */ /* [!code warning] */
.badge-utility {
  font-weight: bold;
}
```

Use `@component badge {}` inside the structure tree to select the component. The shared ID still
triggers [`duplicate-record-id-cross-kind`](#duplicate-record-id-cross-kind).

### Registered custom properties

cssdoc checks registered `@property` values against the property's `syntax` descriptor. It can
report an invalid initial value, assignment, or `var()` fallback. The diagnostics are
`invalid-default-value`, `invalid-property-value`, and `invalid-fallback-value`. It skips runtime
substitutions such as `var()` and `env()` and properties declared with universal syntax (`*`).

Set [`invalid-fallback-value`](#invalid-fallback-value) to `error` in `cssdoc.jsonc`, and document
the registered property with `@declaration` so cssdoc can use its syntax. This property expects a
length. Replacing the fallback `red` with `0.5rem` clears
[`invalid-fallback-value`](#invalid-fallback-value):

::: code-group

```jsonc [cssdoc.jsonc]
{
  "configVersion": 1,
  "rules": {
    "invalid-fallback-value": "error",
  },
}
```

<!-- prettier-ignore -->
```css [card.css] diagnostic-error="var(--card-gap, red)" invalid=invalid-fallback-value
/** @declaration card-gap */
@property --card-gap {
  syntax: "<length>";
  inherits: false;
  initial-value: 1rem;
}

.card {
  padding: var(--card-gap, red); /* [!code error] */
  /* Error: invalid-fallback-value - `var(--card-gap, …)` fallback `red` */ /* [!code error] */
  /* doesn't match the declared syntax `<length>`. */ /* [!code error] */
}
```

:::

### Suppress diagnostics

Use `cssdoc-disable` and `cssdoc-enable` to mark a region, `cssdoc-disable-line` for the current
line, or `cssdoc-disable-next-line` for the next one. An omitted rule list applies the directive
to all rules. Separate multiple names with spaces or commas. Use a space, hyphen, and space
before an optional reason.
For rules that report on specific tags, add a parenthesized tag list to restrict suppression:
`undocumented-surface(modifier, part)`. Tag names can include `@`, and aliases such as `@name`
resolve to their canonical name. Unknown tags and tags that don't apply to the selected rule
produce a `cssdoc-directive` diagnostic without broadening the suppression.
For example, `invalid-surface-subject(property)` leaves invalid subjects on other tags visible.

The directive suppresses the missing description on the next rule. Compare the warning without the
directive with the suppressed example:

::: code-group

<!-- prettier-ignore -->
```css [Without suppression] diagnostic-warning=".button--quiet" invalid=undocumented-surface
/** @component button */
.button {
  padding: 0.5rem;
}

.button--quiet { /* [!code warning] */
  /* Warning: undocumented-surface - Modifier ".button--quiet" of "button" */ /* [!code warning] */
  /* has no @modifier description. */ /* [!code warning] */
  background: transparent;
}
```

```css [With suppression]
/** @component button */
.button {
  padding: 0.5rem;
}

/* cssdoc-disable-next-line undocumented-surface - documented by the upstream package */
.button--quiet {
  background: transparent;
}
```

:::

Use `cssdoc-expect-error` to require and suppress a matching diagnostic on the next line. If none
matches, cssdoc reports [`cssdoc-directive`](#cssdoc-directive).
Its configured severity controls that report, and directives can suppress it by rule ID.
Unknown rule names and rules that don't apply to CSS authoring also produce `cssdoc-directive`
diagnostics. Valid names in the same directive keep their scope; invalid names never suppress
unrelated rules.
The migration command rewrites legacy rule names to their equivalent scoped directives.
The `surface-not-found` rule also checks documented `@pseudo` descriptions against CSS selectors.

<style module>
.examples {
  margin-block: 0.5rem;
}

.rules th,
.rules td {
  padding: 0.375rem 0.625rem;
}

.rules th[scope="row"] {
  text-align: start;
  overflow-wrap: anywhere;
  font-weight: normal;
}
</style>
