# Variable: DEFAULT\_RULE\_SEVERITIES

```ts
const DEFAULT_RULE_SEVERITIES: RuleSeverities = RULE_DEFAULT_SEVERITIES;
```

Defined in: [packages/providers/src/types.ts:51](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L51)

The default rule severities. `unknown-modifier` defaults to `warn` — safe under the BEM default's
strong `--` signal; lower it to `off` for weak-signal conventions (bare/OOCSS) where every chained
class is a candidate. `unknown-custom-property` stays `off`, and only checks names in `propertyNamespaces`.
