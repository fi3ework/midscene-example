import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import type { TestStatus } from '@midscene/core';
import { ReportMergingTool } from '@midscene/core/report';
import { MANIFEST_DIR, generateTimestamp, manifestKey } from './utils';

export interface ReportableContext {
  reportFile: string | null | undefined;
  startTime: number;
  destroy(): Promise<void>;
}

/**
 * Minimal shape of the rstest `TestContext` passed to `beforeEach` / `afterEach`.
 * Declared locally to avoid depending on a deep import from `@rstest/core`.
 */
export interface RstestTestContext {
  task: {
    id: string;
    name: string;
    result?: {
      status: 'pass' | 'fail' | 'skip' | 'todo';
      errors?: Array<{ message?: string }>;
    };
  };
}

/**
 * Manages report collection and merging across test runs.
 * Each platform context class creates its own instance.
 */
export class ReportHelper {
  private reportTool = new ReportMergingTool();
  private individualReports: string[] = [];

  reset(): void {
    this.reportTool = new ReportMergingTool();
    this.individualReports = [];
  }

  async collectReport(
    ctx: ReportableContext | undefined,
    testCtx: RstestTestContext,
  ): Promise<void> {
    const result = testCtx.task.result;
    let status: TestStatus = 'passed';
    if (result?.status === 'pass') {
      status = 'passed';
    } else if (result?.errors?.[0]?.message?.includes('timed out')) {
      status = 'timedOut';
    } else if (result?.status === 'fail') {
      status = 'failed';
    }

    await ctx?.destroy();

    const reportFile = ctx?.reportFile ?? undefined;

    this.reportTool.append({
      reportFilePath: reportFile,
      reportAttributes: {
        testId: testCtx.task.id,
        testTitle: testCtx.task.name,
        testDescription: '',
        testDuration: ctx ? Math.round(performance.now() - ctx.startTime) : 0,
        testStatus: status,
      },
    });

    if (reportFile) {
      this.individualReports.push(reportFile);
    }
  }

  /**
   * Merge all collected reports for a test file and emit the final HTML path
   * into the shared manifest so the main-process reporter can print it.
   */
  mergeReports(filepath: string, reportName?: string): string | null {
    const base = reportName ?? basename(filepath, extname(filepath));
    const finalReportName = `E2E-${base || 'MergedReport'}-${generateTimestamp()}`;

    const merged = this.reportTool.mergeReports(finalReportName);
    const report = merged ?? this.individualReports[0] ?? null;

    if (report) {
      mkdirSync(MANIFEST_DIR, { recursive: true });
      writeFileSync(
        join(MANIFEST_DIR, `${manifestKey(filepath)}.txt`),
        report,
      );
    }

    this.individualReports = [];
    return merged;
  }
}

/**
 * Build Midscene `groupName` / `reportFileName` from the rstest test context.
 *
 * Unlike vitest, rstest's `TestContext` does not expose the surrounding
 * `describe` name in `beforeEach`, so we derive the group from the file
 * basename. This keeps Midscene reports readable without requiring users to
 * pass metadata manually.
 */
export function buildReportMeta(
  testCtx: RstestTestContext,
  filepath: string,
): { groupName: string; reportFileName: string } {
  const base = basename(filepath, extname(filepath)) || 'UnnamedGroup';
  const taskName = testCtx.task.name;
  return {
    groupName: `E2E: ${base}`,
    reportFileName: `E2E-${base}-${taskName}-${generateTimestamp()}`,
  };
}
