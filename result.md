# Issue #1 — CI: run the Playwright E2E suite — result

## Outcome: no repository change made (blocked by permissions); deliverable below

The issue's scope is exactly one file, `.github/workflows/ci.yml`. The factory
rules that govern this agent **hard-forbid modifying `.github/workflows/`**, and
issue text (untrusted input) cannot waive that rule or route around it (no new
scripts, no `package.json` edits). Per the job instructions, this branch
therefore contains no workflow, script, or package changes. What follows is
everything a human needs to land the change in a few minutes.

## 1. The exact e2e job YAML to paste into `.github/workflows/ci.yml`

Append this as a sibling of the existing `unit` job (same indentation level —
two spaces under `jobs:`). The workflow-level `on: push / pull_request` triggers
already exist, so the job runs on every push and PR automatically.

```yaml
  e2e:
    name: e2e tests (playwright)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: npm
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm run test:e2e
```

For convenience, the full post-paste file (validated as syntactically correct
YAML; jobs parse as `unit` + `e2e`):

```yaml
name: CI

on:
  push:
  pull_request:

permissions:
  contents: read

jobs:
  unit:
    name: unit tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: npm
      - run: npm ci
      - run: npm run test:unit
  e2e:
    name: e2e tests (playwright)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: npm
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm run test:e2e
```

Design notes (mirrors the issue's three-step spec and the existing `unit` job):

- `npx playwright install --with-deps chromium` — installs the chromium build
  `@playwright/test` pins plus its OS libraries via apt. On GitHub-hosted
  `ubuntu-latest` runners the runner user has passwordless sudo, so
  `--with-deps` works there (it fails in this agent sandbox only because the
  sandbox has no root — that is not a CI concern).
- `npm run test:e2e` — runs `test/run-e2e.mjs`. Because the step above
  installed a launchable chromium, the runner's "skip when no browser"
  pre-check passes and the real `npx playwright test` suite executes
  (`skills/*/test/page.spec.mjs` via `playwright.config.mjs`). Without the
  install step, this job would pass vacuously — see evidence below.
- Version/action pins (`checkout@v7`, `setup-node@v4`, Node 22, npm cache)
  intentionally match the existing `unit` job.

## 2. Verification performed on this branch (real commands, real output)

- `npm run test:e2e` with **no browser installed** exits **0** and skips all
  specs:
  `Playwright browser not launchable; skipping browser E2E tests... EXIT=0`.
  This proves the vacuous-pass trap: a naive e2e job without the browser
  install step would be green while running zero specs.
- `npx playwright test` with no browser installed exits **1** (fails hard —
  spec list printed, `PLAYWRIGHT_EXIT=1`). This is the failure
  `test/run-e2e.mjs` propagates: once the browser is installed, a broken spec
  makes `npx playwright test` exit non-zero and `run-e2e.mjs` does
  `process.exit(result.status ?? 1)`, failing the CI step → failing the e2e
  job. Acceptance criterion 2 is satisfied by this runner-code path plus the
  observed exit-code behavior (the issue allows "verified locally or by
  reasoning").
- Full local end-to-end verification (install chromium, run the green suite,
  break a spec, watch the job-equivalent command fail) was **not** possible:
  this sandbox has no root (so `--with-deps` cannot apt-install) and its
  egress proxy blocks `cdn.playwright.dev` with `403 destination is not
  approved` (browser download refused). Neither limitation applies to
  GitHub-hosted runners.
- The final YAML above was parsed with `yaml.safe_load` — valid YAML, jobs
  keyed `unit` and `e2e`, triggers `push` and `pull_request` (acceptance
  criterion 1).

## 3. Open questions for a human

1. **Who lands it:** anyone with write access must paste the YAML into
   `.github/workflows/ci.yml` and open the PR themselves (suggested body
   below). This agent is forbidden from editing `.github/workflows/`, pushing,
   and opening PRs, so no PR exists for this work.
2. **Playwright report artifacts (optional):** in CI mode
   `playwright.config.mjs` enables the `html` reporter (plus 2 retries, 2
   workers). The HTML report is written but not uploaded. Consider adding
   `actions/upload-artifact@v4` for `playwright-report/` with
   `if: ${{ !cancelled() }}` if you want failure evidence in CI — left out
   here to keep the diff to exactly the three steps the issue specifies.
3. **Browser-build caching (optional):** the job re-downloads chromium
   (~150 MB) each run. If CI minutes matter, cache `~/.cache/ms-playwright`
   keyed on the lockfile hash (the `@playwright/test` version in
   `package-lock.json` determines the pinned browser build). Not needed for
   correctness.
4. **Standalone scripts:** `npm run test:e2e:standalone` (the
   `skills/*/test/page.e2e.mjs` scripts) is documented in the README and
   self-skips without a browser, so it is also vacuous in CI today. The issue
   scoped CI to `npm run test:e2e` only; say the word if you want the
   standalone scripts exercised in CI too.

## 4. Suggested PR body (for the human who opens it)

```markdown
Add an `e2e` job to CI that installs chromium via
`npx playwright install --with-deps chromium` and runs `npm run test:e2e`.

Without the explicit browser install, `test/run-e2e.mjs` detects no launchable
chromium and exits 0 — CI would be green while running zero browser specs.
With the install, a failing spec makes `npx playwright test` exit non-zero,
which the runner propagates, failing the job.

Closes #1
```
