# @cssdoc/llms

`@cssdoc/llms` — render the `@cssdoc/core` model to an `llms.txt`-style digest: a flat, deterministic,
token-efficient Markdown summary of every documented component's surface, sized for dropping into an
LLM's context window. One compact block per record; empty facets are omitted.

## Interfaces

- [RenderLlmsOptions](interfaces/RenderLlmsOptions.md)
- [WriteLlmsOptions](interfaces/WriteLlmsOptions.md)

## Functions

- [renderLlms](functions/renderLlms.md)
- [writeLlms](functions/writeLlms.md)

## References

### ModelInput

Re-exports [ModelInput](../html/interfaces/ModelInput.md)
