# Document embedded CSS

Put your cssdoc comment next to the rule inside the host file. For example, in a Vue component,
write it inside the `<style>` block so the parser and linters configured for Vue can read it.

## Read the styles in a Vue file

Save this as `Button.vue`:

<<< ../../../../examples/documentation/guide-write-embedded-css/read-the-styles-in-a-vue-file.vue.txt{vue}

To inspect what cssdoc found, install the embedded CSS parser:

```sh
npm install -D @cssdoc/embedded@1.0.0-beta.1
```

Save this as `inspect-vue.mjs` beside the Vue file:

<<< ../../../../examples/documentation/guide-write-embedded-css/read-the-styles-in-a-vue-file-2.mjs.txt{js}

Run `node inspect-vue.mjs`. It prints `button .button`.

To [generate docs](/guide/publish/emitters) from a Vue file, pass its contents as `css` and set `lang: "html"`.
For tagged templates, preprocessors, and editor or linter setup, see
[embedded CSS support](/reference/project/embedded-css-support).
