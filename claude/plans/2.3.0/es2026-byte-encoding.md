# Evaluate ES2026 byte encoding

Tracking issue: [#183](https://github.com/thedannywahl/cssdoc/issues/183)

## Context

`emitters/html/src/document.ts` has a Buffer-based base64 helper. `Uint8Array` base64 and hex APIs
may simplify byte handling, but TypeScript declarations don't establish runtime support. The HTML
emitter can be used in browsers as well as Node; VS Code and standalone Node are separate hosts.
The prior sweep found missing byte APIs in a standalone Node 24 runtime and hasn't established the
minimum browser matrix. Recent-browser and VS Code Electron probes aren't minimum-host proof.

## Plan

1. Inventory the helper's actual consumers, supported Node, browser, and editor hosts, and any
   existing binary decoding paths. Probe the exact encoding or decoding APIs on each minimum host.
2. Compare the current helper with `Uint8Array.prototype.toBase64()` only where supported. Test
   identical data-URI bytes, empty and non-ASCII inputs, and light and dark favicons. For any
   existing decoding path, test validation, alphabets, padding, offsets, and in-place behavior.
3. Keep the existing implementation if compatibility or a useful benefit isn't demonstrated;
   don't add an unconditional API call based solely on `lib` or a newer local runtime.
4. If a change is justified, add focused output and minimum-runtime tests, compare emitted HTML,
   run the HTML package and consumer/browser checks, and document any intentional differences.
   Add a Changeset for consumer-facing behavior or compatibility changes.

## Exit

Record the runtime matrix and either a verified, compatible change or an explicit no-adoption
decision. Don't raise a browser or editor compatibility floor implicitly.
