import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Reporter, TestFileResult } from '@rstest/core';
import { MANIFEST_DIR, manifestKey } from './utils';

const CYAN = '\x1B[36m';
const RESET = '\x1B[0m';

/**
 * Appends the merged Midscene HTML report path to each test file's output.
 *
 * Test workers write the report path to a sidecar manifest file from their
 * `afterAll` hook (see `ReportHelper.mergeReports`); the main-process reporter
 * reads it back here. This avoids any cross-worker state sharing or module
 * augmentation of `@rstest/core` types.
 */
export default class MidsceneReporter implements Reporter {
  onTestRunStart(): void {
    rmSync(MANIFEST_DIR, { recursive: true, force: true });
  }

  onTestFileResult(file: TestFileResult): void {
    const manifestFile = join(MANIFEST_DIR, `${manifestKey(file.testPath)}.txt`);
    if (!existsSync(manifestFile)) return;

    const report = readFileSync(manifestFile, 'utf8').trim();
    if (!report) return;

    console.log(`  ${CYAN}Midscene report: ${report}${RESET}`);
  }

  onTestRunEnd(): void {
    rmSync(MANIFEST_DIR, { recursive: true, force: true });
  }
}
