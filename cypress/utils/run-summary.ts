// Node-side helpers for the Cypress `before:run` / `after:spec` hooks (used only from cypress.config.ts).
// They mark tests that passed after a retry as flaky, write run-summary.json,
// append flaky tests to the GitHub Actions job summary and delete videos of specs without failures.
import fs from 'node:fs';
import path from 'node:path';

export const RUN_SUMMARY_FILE = 'run-summary.json';

export interface TestSummary {
  spec: string;
  title: string;
  state: string;
  attempts: number;
  flaky: boolean;
  durationMs: number;
}

function summaryPath(projectRoot: string): string {
  return path.join(projectRoot, RUN_SUMMARY_FILE);
}

function readSummary(projectRoot: string): TestSummary[] {
  const file = summaryPath(projectRoot);
  if (!fs.existsSync(file)) {
    return [];
  }
  return JSON.parse(fs.readFileSync(file, 'utf8')) as TestSummary[];
}

export function resetRunSummary(projectRoot: string): void {
  fs.rmSync(summaryPath(projectRoot), { force: true });
}

export function summarizeSpec(spec: Cypress.Spec, results: CypressCommandLine.RunResult): TestSummary[] {
  return results.tests.map((test) => ({
    spec: spec.relative,
    title: test.title.join(' > '),
    state: test.state,
    attempts: test.attempts.length,
    flaky: test.state === 'passed' && test.attempts.length > 1,
    durationMs: test.duration,
  }));
}

export function appendToRunSummary(projectRoot: string, tests: TestSummary[]): void {
  const all = [...readSummary(projectRoot), ...tests];
  fs.writeFileSync(summaryPath(projectRoot), `${JSON.stringify(all, null, 2)}\n`);
}

export function writeFlakyToJobSummary(tests: TestSummary[]): void {
  const jobSummaryFile = process.env.GITHUB_STEP_SUMMARY;
  const flaky = tests.filter((test) => test.flaky);
  if (!jobSummaryFile || flaky.length === 0) {
    return;
  }
  const lines = flaky.map((test) => `- \`${test.spec}\`: ${test.title} (${test.attempts} attempts)`);
  fs.appendFileSync(jobSummaryFile, `### Flaky tests\n${lines.join('\n')}\n\n`);
}

export function deleteVideoIfNoFailure(results: CypressCommandLine.RunResult): void {
  if (!results.video) {
    return;
  }
  const hasFailure = results.tests.some((test) => test.attempts.some((attempt) => attempt.state === 'failed'));
  if (!hasFailure) {
    fs.rmSync(results.video, { force: true });
  }
}
