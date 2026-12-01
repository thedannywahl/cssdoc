/** Documentation versions and the release artifacts each version uses. */
export const docsVersions = {
  latest: "0.20",
  versions: {
    "0.18": { release: "0.18.1", path: "archive/0.18", label: "0.18" },
    "0.20": { release: "0.20.1", path: "archive/0.20", label: "0.20" },
    "1.0.0": { release: "next", path: "src", label: "1.0.0 (next)" },
  },
} as const;
