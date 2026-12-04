import cssdoc from "@cssdoc/eslint-plugin";
import css from "@eslint/css";

export default [
  {
    files: ["**/*.css"],
    plugins: { css, cssdoc },
    language: "css/css",
    rules: {
      "cssdoc/doc-errors": "error",
      "cssdoc/doc-warnings": "warn",
    },
  },
];
