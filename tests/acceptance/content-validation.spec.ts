import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";

const execFileAsync = promisify(execFile);
const fixtures = "tests/fixtures/content-validation";

async function validate(fixture: string) {
  return execFileAsync(process.execPath, ["scripts/validate-content.mjs"], {
    cwd: process.cwd(),
    env: { ...process.env, ANSWERS_DIR: `${fixtures}/${fixture}` },
  });
}

test("valid publication includes relationships, evidence, dates, a table, and Mermaid", async () => {
  await expect(validate("valid-publication")).resolves.toMatchObject({
    stdout: expect.stringContaining("Validated 2 Answers."),
    stderr: "",
  });
});

test("stable Answers may carry verification without a review schedule", async () => {
  await expect(validate("valid-publication")).resolves.toMatchObject({
    stdout: expect.stringContaining("Validated 2 Answers."),
  });
});

test("an accessible table can replace Mermaid visual metadata", async () => {
  await expect(validate("valid-table-alternative")).resolves.toMatchObject({
    stdout: expect.stringContaining("Validated 1 Answers."),
    stderr: "",
  });
});

const invalidPublications = [
  ["duplicate-slug", 'duplicate slug "duplicate"'],
  ["unresolved-related", 'Related Answer "missing-answer" does not resolve'],
  ["invalid-created-at", "createdAt must be a valid YYYY-MM-DD date"],
  ["invalid-revised-at", "revisedAt must be no earlier than createdAt"],
  [
    "invalid-verified-at",
    "verifiedAt must be no earlier than the latest content date",
  ],
  ["invalid-review-by", "reviewBy must be no earlier than verifiedAt"],
  [
    "missing-freshness-metadata",
    "time-sensitive Answer requires verifiedAt and reviewBy",
  ],
  [
    "insufficient-sources",
    "high factual risk requires at least two valid, distinct Source Links",
  ],
  [
    "missing-visual-metadata",
    "each Mermaid Explanatory Visual requires visuals metadata or an accessible table alternative",
  ],
  [
    "invalid-table-alternative",
    "each Mermaid Explanatory Visual requires visuals metadata or an accessible table alternative",
  ],
  [
    "missing-visual-description",
    "each Explanatory Visual requires title and equivalent text description",
  ],
] as const;

for (const [fixture, message] of invalidPublications) {
  test(`publication validation rejects ${fixture}`, async () => {
    try {
      await validate(fixture);
      throw new Error(`Expected ${fixture} validation to fail`);
    } catch (error) {
      const stderr = String((error as { stderr: string }).stderr);
      expect(stderr).toContain("Content validation failed");
      expect(stderr).toContain(message);
    }
  });
}
