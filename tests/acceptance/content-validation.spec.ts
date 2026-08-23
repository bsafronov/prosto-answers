import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";

const execFileAsync = promisify(execFile);

test("publication validation rejects broken Answer relationships and metadata", async () => {
  const fixtureDirectory = "tests/fixtures/invalid-content";

  await expect(
    execFileAsync(process.execPath, ["scripts/validate-content.mjs"], {
      cwd: process.cwd(),
      env: { ...process.env, ANSWERS_DIR: fixtureDirectory },
    }),
  ).rejects.toMatchObject({
    stderr: expect.stringContaining("Content validation failed"),
  });

  try {
    await execFileAsync(process.execPath, ["scripts/validate-content.mjs"], {
      cwd: process.cwd(),
      env: { ...process.env, ANSWERS_DIR: fixtureDirectory },
    });
  } catch (error) {
    const stderr = String((error as { stderr: string }).stderr);
    expect(stderr).toContain("duplicate slug");
    expect(stderr).toContain(
      'Related Answer "missing-answer" does not resolve',
    );
    expect(stderr).toContain(
      "high factual risk requires at least two Source Links",
    );
    expect(stderr).toContain(
      "time-sensitive Answer requires verifiedAt and reviewBy",
    );
    expect(stderr).toContain(
      "each Mermaid Explanatory Visual requires one visuals metadata entry",
    );
    expect(stderr).toContain("Answer body must contain readable text");
  }
});
