import { expect, test } from "vite-plus/test";

import { assertProtection } from "./github-pr.mts";

const settings = { allow_auto_merge: true };
const protection = {
  required_status_checks: { strict: true, contexts: ["ci-gate", "changeset-gate"] },
  required_pull_request_reviews: { required_approving_review_count: 0 },
  enforce_admins: { enabled: true },
  allow_force_pushes: { enabled: false },
  allow_deletions: { enabled: false },
};

test("requires both strict checks and refuses force pushes or deletion", () => {
  expect(() => assertProtection(settings, protection)).not.toThrow();
  expect(() =>
    assertProtection(settings, {
      ...protection,
      required_status_checks: {
        strict: true,
        checks: [{ context: "ci-gate" }, { context: "changeset-gate" }],
      },
      required_pull_request_reviews: {
        required_approving_review_count: 0,
        bypass_pull_request_allowances: { users: [] },
      },
    }),
  ).not.toThrow();

  for (const bad of [
    { ...protection, allow_force_pushes: { enabled: true } },
    { ...protection, allow_deletions: { enabled: true } },
    {
      ...protection,
      required_status_checks: { strict: false, contexts: ["ci-gate", "changeset-gate"] },
    },
    { ...protection, required_status_checks: { strict: true, contexts: ["ci-gate"] } },
    { ...protection, required_pull_request_reviews: null },
    { ...protection, required_pull_request_reviews: { required_approving_review_count: 1 } },
    {
      ...protection,
      required_pull_request_reviews: {
        required_approving_review_count: 0,
        require_code_owner_reviews: true,
      },
    },
    {
      ...protection,
      required_pull_request_reviews: {
        required_approving_review_count: 0,
        bypass_pull_request_allowances: { users: ["bot"] },
      },
    },
    { ...protection, enforce_admins: { enabled: false } },
    {
      ...protection,
      required_pull_request_reviews: {
        required_approving_review_count: 0,
        require_last_push_approval: true,
      },
    },
  ]) {
    expect(() => assertProtection(settings, bad)).toThrow("protection");
  }

  expect(() => assertProtection(settings, null)).toThrow("protection");
  expect(() => assertProtection({ allow_auto_merge: false }, protection)).toThrow("protection");
});
