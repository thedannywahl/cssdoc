// Historic commits through 9e0e2463 contain formatting violations that can't be amended safely.
const config = {
  extends: ["./commitlint.config.mjs"],
  rules: {
    "body-max-line-length": [0],
    "footer-max-line-length": [0],
    "subject-full-stop": [0],
  },
};

export default config;
