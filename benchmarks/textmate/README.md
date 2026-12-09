# TextMate benchmark

The read-only `TextMate benchmark` workflow compares Shiki's installed fork with upstream
`vscode-textmate` WASM. It runs three fresh GitHub-hosted allocations for each native, 2 CPU / 2 GiB,
and 1 CPU / 1 GiB profile. The constrained runs verify cgroup v2 limits before timing and retain
container state, including OOM status. Installation and builds happen before measurements.

Each allocation runs five alternating process pairs on the representative and expanded corpora.
Each raw JSON report includes input hashes, versions, per-pair parity, cold timings, five warm
measurements, RSS, cgroup evidence, and a summary of paired ratios and differences. A missing grammar,
token mismatch, or failed process makes the report incomplete; don't interpret incomplete samples as
a speedup. Summarize the three allocations separately before comparing profiles: warm iterations
inside a process aren't independent runner samples.

The `grammar-test.json` report measures the existing Shiki grammar tests, not an upstream-WASM test
adapter. Its wall time is a baseline for estimating the maximum possible test-suite savings, not a
measurement of a tokenizer swap. Container and native results aren't interchangeable. Compare the
baseline with normal CI's coverage-suite duration before deciding whether an adapter merits further
investigation.

The expanded corpus supplies a pinned SassDoc grammar to both workers; ordinary Shiki's bundled
grammars omit it. See [the grammar notice](./grammars/README.md) for attribution and provenance.
