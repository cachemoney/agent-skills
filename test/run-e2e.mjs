// Runs the Playwright browser suite only when a browser is actually
// launchable, keeping `npm test` green in sandboxes without Playwright
// browsers (ephemeral factory runners, fresh checkouts). CI installs the
// browser explicitly and enforces the full suite there.
import { spawnSync } from "node:child_process";

let chromium;
try {
  ({ chromium } = await import("@playwright/test"));
} catch {
  console.log(
    "Playwright not installed; skipping browser E2E tests. To run: npm install && npx playwright install chromium",
  );
  process.exit(0);
}

try {
  const browser = await chromium.launch();
  await browser.close();
} catch (error) {
  console.log(
    "Playwright browser not launchable; skipping browser E2E tests. To run: npx playwright install chromium",
  );
  console.log(String(error?.message || error).split("\n")[0]);
  process.exit(0);
}

const result = spawnSync("npx", ["playwright", "test"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);
