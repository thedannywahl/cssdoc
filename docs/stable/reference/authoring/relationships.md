# Inheritance and membership

Use the relationship that describes the actual connection. Structure describes containment;
membership describes a family; `@related` supplies a cross-reference; `@extends` inherits prose;
`@affects` explains a modifier's effect on another surface.

## Documentation inheritance

A record accepts one `@extends` record reference. Kind, source, and provider qualifiers use the
[shared reference grammar](/reference/authoring/references). Missing, ambiguous, unavailable, and
cyclic chains retain local documentation and expose their outcome in `inheritance.status`.

Single-value prose uses `fill` by default: keep local content, otherwise inherit. Repeatable prose
uses inherited-first `append`. `prepend` places local items first; `local-if-present` uses local
items when any exist, otherwise inherits; `local-only` blocks inheritance. Configure fields through
`inheritance.fields` and kinds through `inheritance.remarkKinds`; kind policies don't support `fill`.
`null` clears an inherited explicit policy so the field's default applies.

Inheritance doesn't create CSS surfaces. A child can inherit a description only when its own surface
and the parent's surface uniquely match by kind and canonical subject. Ambiguous or unsupported
matches don't copy the description. Origin metadata and effective privacy travel with inherited
prose, including provider lookup context. Changing severity doesn't affect inheritance.

## Family claims

A child authors `@memberOf parent`; a parent authors repeatable `@member child, sibling` lists.
One list shares its prose and metadata. Repeated `@memberOf` remains a singleton violation, and
conflicting child claims remain unresolved rather than selecting the last tag.

`{@restricted}` restricts usage to the selected parent; it doesn't hide documentation. A restriction
from either side restricts the resolved pair. A mismatch doesn't weaken it and can produce
`restriction-mismatch`. Structure nodes use the trailing keyword `restricted` for this concept.

## Resolution policies

| Setting                              | Default | Behavior                                            |
| ------------------------------------ | ------- | --------------------------------------------------- |
| `membership.conflicts: "unresolved"` | Yes     | Conflicting claims select no parent                 |
| `"prefer-child"`                     | No      | Prefer the unique explicit child-side choice        |
| `"prefer-unique-parent"`             | No      | Prefer the sole parent-side claimant                |
| `membership.reciprocity: "infer"`    | Yes     | One side can establish the pair                     |
| `"require"`                          | No      | Keep the pair and mark missing explicit reciprocity |

Policies cannot resolve two conflicting child-side parent claims. Unavailable required scope keeps
claims inconclusive and defers dependent unknown-target/reciprocity/usage diagnostics.
A dotted record name implies its immediate parent only when no explicit child or parent-side claim
exists and scope is complete. Implication is marked separately, supplies neither a restriction nor
explicit reciprocity, and isn't stored as an authored `@memberOf`.

Resolved entries expose `membership.status: "resolved"`, parent identity, restriction, implication,
reciprocity, and conflict/mismatch flags. Unresolved entries carry `reason` (`conflict`, `incomplete`,
or `invalid`). Authoring claims remain available separately for diagnostics. Public output projects
private relationships and provenance before rendering.

See [selectors and structure](/reference/authoring/selectors-and-structure),
[configuration](/reference/project/config-parsing), and the generated
[membership API](/api/packages/@cssdoc/index/).
