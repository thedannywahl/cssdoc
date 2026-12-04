export default {
  plugins: ["@cssdoc/stylelint-plugin"],
  rules: { "cssdoc/valid-doc-comments": true },
  overrides: [{ files: ["**/*.tsx"], customSyntax: "postcss-styled-syntax" }],
};
