# Evaluate other ES2026 runtime APIs when needed

Tracking issue: [#178](https://github.com/thedannywahl/cssdoc/issues/178)

## Context

No concrete workload from the TypeScript 7 and ES2026 sweep justified adopting the following APIs
as a bulk migration. `Math.sumPrecise` was absent from the tested Node 26.15.1 runtime. TypeScript
library declarations and recent-browser probes don't guarantee support in every consumer.

## Plan

1. Start from a documented product or performance need and identify every runtime that executes the
   affected code. Don't add these APIs solely because they're new.
2. For `Array.fromAsync`, require asynchronous input and test ordering, rejection, and iterator
   cleanup. For `Iterator.concat`, require a real iterator pipeline and test laziness, early close,
   and order.
3. For JSON reviver `context.source` or `JSON.rawJSON`, require exact primitive lexemes or numeric
   fidelity. Preserve model/config validation and interoperable JSON; never wrap untrusted text
   blindly.
4. Use `Math.sumPrecise` only when a numerical workload justifies its precision and every supported
   host provides it or an explicitly designed fallback. Compare results and fallback policy.
5. Test minimum supported Node, browser, and editor hosts as applicable. Add focused behavioral
   tests, measurements, documentation, and Changesets for any approved consumer-facing change.

## Exit

Make a separate evidence-based adoption or no-adoption decision for each concrete use case.
