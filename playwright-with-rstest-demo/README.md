# Playwright with Rstest Demo

This demo shows how to combine **Playwright + [Rstest](https://rstest.rs) + Midscene** to write AI-driven E2E tests for web pages.

Rstest is the Rspack-native test runner. Compared with the sibling [`playwright-with-vitest-demo`](../playwright-with-vitest-demo), this demo uses Rstest's official `Reporter` event API (no `DefaultReporter` subclassing / `this.log` monkey-patching) and drops the `TaskMeta` module augmentation entirely by using a per-file sidecar manifest for the merged Midscene report path.

## Preparation

Copy `.env.example` to `.env` and fill in your model config:

```env
MIDSCENE_MODEL_BASE_URL="YOUR_MODEL_BASE_URL"
MIDSCENE_MODEL_API_KEY="YOUR_MODEL_API_KEY"
MIDSCENE_MODEL_NAME="YOUR_MODEL_NAME"
MIDSCENE_MODEL_FAMILY="YOUR_MODEL_FAMILY"
```

Install dependencies:

```bash
pnpm install
```

Run tests:

```bash
# Run all tests
pnpm test

# Run web tests only
pnpm test:web

# Watch mode
pnpm test:watch
```

## What modules are included

```text
├── e2e/
│   └── web/
│       └── todo-list.test.ts
├── src/
│   ├── context/
│   │   ├── base.ts
│   │   ├── index.ts
│   │   └── web.ts
│   ├── report-helper.ts
│   ├── reporter.ts
│   └── utils.ts
├── rstest.config.ts
└── package.json
```

### `e2e/web/todo-list.test.ts`

- Demo web E2E case on TodoMVC.
- Uses Midscene `agent` methods (`aiAct`, `aiQuery`, `aiAssert`, `aiString`, etc.) to drive and validate behavior in natural language.
- Good as a template for writing new scenario tests.

### `src/context/*`

- `web.ts`: `WebTest` context that manages Playwright browser/page lifecycle and creates a Midscene `PlaywrightAgent` per test.
- `base.ts`: shared base context abstraction (common lifecycle and report integration hooks).
- `index.ts`: exports the public context API.

### `src/report-helper.ts`

- Collects per-test report data.
- Merges all test reports into one final HTML report at file end and writes the final path into a sidecar manifest so the main-process reporter can read it back.
- Marks skipped / failed / timedOut / passed status on the merged report.

### `src/reporter.ts`

- Custom Rstest reporter implementing the official `Reporter` interface.
- Reads the sidecar manifest and appends the Midscene report path to each test file's output in the terminal, so developers can quickly open the report.

### `src/utils.ts`

- Shared helpers: timestamp generation and a stable short key for manifest filenames.

### `rstest.config.ts`

- Test include pattern, timeout settings, and reporters (`default` + the custom Midscene reporter).
- Loads `.env` via `dotenv/config` for model configuration.

## What the web test does

`e2e/web/todo-list.test.ts` demonstrates an end-to-end AI workflow:

1. Open TodoMVC page.
2. Add 3 todo items with `aiAct`.
3. Delete one specific item and complete another item.
4. Switch to `completed` filter.
5. Query the current list and assert expected count.
6. Assert page text (`1 item left`).
7. Extract structured data from page with `aiString`, `aiNumber`, `aiBoolean`, `aiLocate`.

This demonstrates both:

- **AI action**: controlling UI through natural-language instructions.
- **AI assertion / query**: validating UI state and reading structured information without hand-written locators.

## References

- https://rstest.rs
- https://midscenejs.com/integrate-with-playwright.html
- https://midscenejs.com/api.html
