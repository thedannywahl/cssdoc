# TextMate benchmark methodology and results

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

New runs use Node 26.15.1; don't compare them directly with the older Node 26.14.0 results below.

The expanded corpus supplies a pinned SassDoc grammar to both workers; ordinary Shiki's bundled
grammars omit it. See [the grammar notice](../benchmarks/textmate/grammars/README.md) for attribution
and provenance.

## RC.2 result and decision

[Hosted run 48202569804](https://github.com/thedannywahl/cssdoc/actions/runs/48202569804) passed all
nine allocations on merge commit `9fd8e67b9ca0b6e35b928f6d94dc4bd8da3caacd`, with Node 26.14.0.
All 90 pairs across both corpora had complete scope and binary parity. The workflow retains raw
artifacts for 30 days. The local copies aren't a substitute for the uploaded evidence.

The ranges below are the three allocation medians of paired fork/WASM ratios, not pooled iterations:

| Profile       | Representative scope | Representative binary | Expanded scope | Expanded binary |
| ------------- | -------------------: | --------------------: | -------------: | --------------: |
| Native        |          1.195–1.227 |           1.539–1.551 |    1.075–1.101 |     1.249–1.251 |
| 2 CPU / 2 GiB |          1.135–1.176 |           1.513–1.577 |    1.053–1.081 |     1.195–1.243 |
| 1 CPU / 1 GiB |          1.140–1.146 |           1.459–1.536 |    1.057–1.090 |     1.255–1.332 |

Across allocations, representative warm scope savings were 2.28–4.73 ms per corpus pass; binary
savings were 6.79–13.53 ms. The WASM process took longer to load grammars, but the fork took longer
to initialize and used more peak RSS. The constrained jobs reported their requested CPU and memory
limits, zero OOM events, and cgroup peaks of 242–289 MB across the complete benchmark and grammar
test. Existing Shiki grammar-test wall times were 941–1,089 ms native, 1,387–1,619 ms at 2 CPU, and
1,607–2,616 ms at 1 CPU.

**Decision: retain the current tokenizer.** Even eliminating the entire native grammar-test wall
time would save roughly one second against the 597-second coverage/health step in
[a previous CI run](https://github.com/thedannywahl/cssdoc/actions/runs/48171890205); these are
different allocations and the comparison is illustrative, not an observed end-to-end speedup.
No supported Shiki adapter, changed grammar-suite timing, docs-build timing, or browser/SSR evidence
was measured. The microbenchmark doesn't justify a test-only adapter or a production swap for RC.2.
