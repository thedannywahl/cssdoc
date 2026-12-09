---
outline: 2
---

<script setup lang="ts">
import { data } from "../../../.vitepress/data/pattern-reference.data";

function formatInput(input: string): string {
  return JSON.stringify(input).replace(/[^\S ]/gu, (character) => {
    return "\\u" + character.charCodeAt(0).toString(16).padStart(4, "0");
  });
}
</script>

# Regex patterns

These patterns come from `@cssdoc/regex`. **Actual** shows the TypeScript expression as written,
including any calls that compose other patterns. **Resolved** shows the resulting regex source.
Sources are unanchored unless shown otherwise. Callers may add anchors, flags, or surrounding
context. See the [grammar](./grammar) for the doc-comment productions.

## Using patterns

Patterns are native `RegExp` literals. Import them directly and use their `.source` and `.flags`
when composing patterns. Clone a pattern before adding a global or sticky flag so its `lastIndex`
remains independent. For example, ``new RegExp(CSS_IDENTIFIER.source, `${CSS_IDENTIFIER.flags}g`)``
creates a global copy of `CSS_IDENTIFIER`.

Patterns with named captures expose a `NamedRegExp` contract: `.exec()` returns typed groups or
`null`, and each group can be `undefined`. `match[0]` is always a string. Use `.test()` when you
only need a boolean. `String.match()`, `matchAll()`, and registry lookups keep their native types.
Global and sticky flags and `lastIndex` behave as they do on any `RegExp`.

Escape literal runtime input with `RegExp.escape`; don't escape input authored as regex syntax.
It requires Node 24 or a current browser; cssdoc doesn't include a polyfill.
Shared source fragments spell out case branches instead of relying on `i`, because composing
another pattern's `.source` doesn't inherit its flags.

`PATTERN_DEFINITIONS` maps each export to its tier, source, flags, description, named captures,
passing/failing fixtures, and optional grammar association. To validate a complete string, anchor
the source: ``new RegExp(`^(?:${CSS_IDENTIFIER.source})$`, CSS_IDENTIFIER.flags)``. Many patterns
are host-scanning heuristics rather than validators; check each pattern's description.

Scanner contracts include:

- Modifier attributes require a non-whitespace value; empty unquoted class values still match.
- Function and custom-element scanners start at token boundaries rather than the end of an invalid name.
- Bracketed selector scanners reject unquoted nested openers and keep quoted and escaped brackets.
- Fences start on their own line and accept carriage-return whitespace.

For maintaining definitions and tests, see the
[contributor workflow](https://github.com/thedannywahl/cssdoc/blob/main/.agents/regex-patterns.md).

## Registry

An **exact** association matches a whole production when anchored. A **fragment** covers part of a
production. A **related** pattern is a heuristic, not an equivalent grammar rule. CSS grammar names
refer to CSS specifications, not the cssdoc grammar. Patterns without a grammar association are
grouped by their registry tier.

Expand **Examples** to see the registry's passing and failing test inputs. Tests match each input
against the whole pattern, except literal-text primitives, which use exact equality, and the
zero-width word boundary, which is tested in context. Quotes and escapes show whitespace and empty strings.

<section v-for="group in data" :key="group.id">
  <h2 :id="group.id">{{ group.name }}</h2>
  <p>{{ group.description }}</p>
  <article v-for="pattern in group.patterns" :key="pattern.name">
    <h3 :class="$style.name">{{ pattern.name }}</h3>
    <p>{{ pattern.description }}</p>
    <dl :class="$style.metadata">
      <div v-if="pattern.grammarRule">
        <dt>Production</dt>
        <dd>
          <a
            v-if="group.id === 'cssdoc-grammar'"
            :href="'./grammar#production-' + pattern.grammarRule.toLowerCase()"
            ><Badge type="info" :text="pattern.grammarRule" /></a
          >
          <Badge v-else type="info" :text="pattern.grammarRule" />
        </dd>
      </div>
      <div v-if="pattern.grammarRelation">
        <dt>Relationship</dt>
        <dd><Badge type="info" :text="pattern.grammarRelation" /></dd>
      </div>
      <div>
        <dt>Flags</dt>
        <dd><Badge type="info" :text="pattern.flags || 'None'" /></dd>
      </div>
    </dl>
    <div :class="$style.source" v-html="pattern.codeGroupHtml" />
    <details v-if="pattern.fixtures.passes.length || pattern.fixtures.fails.length">
      <summary>Examples</summary>
      <div :class="$style.examples">
        <div v-if="pattern.fixtures.passes.length" :class="$style.passes">
          <h4>Passes</h4>
          <ul>
            <li v-for="(fixture, index) in pattern.fixtures.passes" :key="index">
              <code>{{ formatInput(fixture.input) }}</code>
              <span v-if="fixture.note"> — {{ fixture.note }}</span>
            </li>
          </ul>
        </div>
        <div v-if="pattern.fixtures.fails.length" :class="$style.fails">
          <h4>Fails</h4>
          <ul>
            <li v-for="(fixture, index) in pattern.fixtures.fails" :key="index">
              <code>{{ formatInput(fixture.input) }}</code>
              <span> — {{ fixture.reason }}</span>
            </li>
          </ul>
        </div>
      </div>
    </details>
  </article>
</section>

<style module>
.name,
.metadata dd,
.examples code {
  overflow-wrap: anywhere;
}

.metadata,
.metadata > div {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.metadata {
  column-gap: 1rem;
  font-size: 0.875rem;
}

.metadata dt {
  font-weight: 600;
}

.metadata dd {
  margin: 0;
  min-width: 0;
}

.source :global(.tabs),
.source :global(.blocks > div) {
  margin-inline: 0;
}

.examples {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: 0.5rem 1rem;
}

.passes {
  --fixture-color: var(--instui-color-text-success);
  --fixture-background: var(--instui-color-background-pastel-success);
}

.fails {
  --fixture-color: var(--instui-color-text-error);
  --fixture-background: var(--instui-color-background-pastel-error);
}

.examples ul li > code {
  color: var(--fixture-color);
  background-color: var(--fixture-background);
}
</style>
