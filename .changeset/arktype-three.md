---
"@cssdoc/core": minor
"@cssdoc/config": minor
---

Upgrade model validation to ArkType 3. Validation errors now expose `issues` and issue `message`
instead of the array-like error API and `problem`. The generated model schema uses the new
`1.0.0-preview.17` format revision; regenerate older provider snapshots before loading them.
