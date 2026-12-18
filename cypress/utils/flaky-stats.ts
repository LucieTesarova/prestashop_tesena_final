// Node-side script for the nightly workflow (never imported by tests). From the run-summary.json files of the last
// nightly runs it counts the flaky rate (limit: under 2 % of test executions in the last 20 runs) and the quarantine
// candidates (flaky at least 2x in the last 10 runs), see the strategy, CI/CD design, part 3.
// Result: GitHub Actions job summary (or stdout locally), flaky-stats.json, and a warning when a limit is reached.
//
// Run with Node's built-in TypeScript support (no extra dependency):
//   node cypress/utils/flaky-stats.ts <run-summary.json of this run> [<directory with earlier run summaries>]
// Earlier summaries are read in file name order, the most recent first (the workflow names them 01.json, 02.json, ...).
import fs from 'node:fs';
import path from 'node:path';
import type { TestSummary } from './run-summary';

const FLAKY_STATS_FILE = 'flaky-stats.json';
const RATE_WINDOW = 20;
const QUARANTINE_WINDOW = 10;
const QUARANTINE_MIN_FLAKY = 2;
const MAX_FLAKY_RATE_PERCENT = 2;

interface QuarantineCandidate {
  test: string;
  flakyRuns: number;
}

/** Spec and title; the spec path is normalised, local runs on Windows write backslashes. */
function testName(test: TestSummary): string {
  return `${test.spec.replaceAll('\\', '/')}: ${test.title}`;
}

function readSummary(file: string): TestSummary[] | undefined {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as TestSummary[];
  } catch {
    console.log(`Run summary ${file} cannot be read, skipped`);
    return undefined;
  }
}

function readEarlierRuns(directory: string | undefined): TestSummary[][] {
  if (!directory || !fs.existsSync(directory)) {
    return [];
  }
  return fs
    .readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => readSummary(path.join(directory, file)))
    .filter((summary): summary is TestSummary[] => summary !== undefined);
}

/** `runs[0]` is this run, then the earlier runs from the most recent one. */
function computeFlakyStats(runs: TestSummary[][]) {
  const rateRuns = runs.slice(0, RATE_WINDOW);
  // Only tests that ran count; pending or skipped tests have no attempt that could be flaky.
  const executions = rateRuns.flat().filter((test) => test.state === 'passed' || test.state === 'failed');
  const flakyExecutions = executions.filter((test) => test.flaky).length;
  const flakyRatePercent =
    executions.length === 0 ? 0 : Math.round((flakyExecutions / executions.length) * 10000) / 100;

  const flakyRunsByTest = new Map<string, number>();
  for (const test of runs.slice(0, QUARANTINE_WINDOW).flat()) {
    if (test.flaky) {
      flakyRunsByTest.set(testName(test), (flakyRunsByTest.get(testName(test)) ?? 0) + 1);
    }
  }
  const quarantineCandidates: QuarantineCandidate[] = [...flakyRunsByTest]
    .filter(([, flakyRuns]) => flakyRuns >= QUARANTINE_MIN_FLAKY)
    .map(([test, flakyRuns]) => ({ test, flakyRuns }))
    .sort((a, b) => b.flakyRuns - a.flakyRuns || a.test.localeCompare(b.test));

  return {
    runs: rateRuns.length,
    rateWindow: RATE_WINDOW,
    executions: executions.length,
    flakyExecutions,
    flakyRatePercent,
    maxFlakyRatePercent: MAX_FLAKY_RATE_PERCENT,
    quarantineWindow: QUARANTINE_WINDOW,
    quarantineMinFlaky: QUARANTINE_MIN_FLAKY,
    quarantineCandidates,
  };
}

type FlakyStats = ReturnType<typeof computeFlakyStats>;

function toMarkdown(stats: FlakyStats): string {
  const candidates =
    stats.quarantineCandidates.length === 0
      ? ['None.']
      : stats.quarantineCandidates.map(({ test, flakyRuns }) => `- \`${test}\` (${flakyRuns}×)`);
  return [
    '### Flaky rate (nightly regression)',
    `- Runs counted: ${stats.runs} of the last ${stats.rateWindow} (this run and earlier runs with a run summary)`,
    `- Test executions: ${stats.executions}, flaky: ${stats.flakyExecutions}`,
    `- Flaky rate: ${stats.flakyRatePercent} % (limit: under ${stats.maxFlakyRatePercent} %)`,
    '',
    `### Quarantine candidates (flaky at least ${stats.quarantineMinFlaky}× in the last ${stats.quarantineWindow} runs)`,
    ...candidates,
    '',
  ].join('\n');
}

function main(): void {
  const [currentFile, earlierDirectory] = process.argv.slice(2);
  if (!currentFile) {
    throw new Error('Usage: node cypress/utils/flaky-stats.ts <run-summary.json> [<directory with earlier summaries>]');
  }
  const current = readSummary(currentFile);
  if (!current) {
    throw new Error(`Run summary of this run (${currentFile}) cannot be read`);
  }

  const stats = computeFlakyStats([current, ...readEarlierRuns(earlierDirectory)]);
  fs.writeFileSync(FLAKY_STATS_FILE, `${JSON.stringify(stats, null, 2)}\n`);

  const markdown = toMarkdown(stats);
  console.log(markdown);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
  }

  // Only a warning: the nightly run is a check, it does not fail because of the flaky rate.
  if (stats.flakyRatePercent >= stats.maxFlakyRatePercent) {
    console.log(
      `::warning::Flaky rate ${stats.flakyRatePercent} % in the last ${stats.runs} runs reaches the limit of ${stats.maxFlakyRatePercent} %`,
    );
  }
  if (stats.quarantineCandidates.length > 0) {
    console.log(
      `::warning::${stats.quarantineCandidates.length} test(s) meet the quarantine criterion, see the job summary`,
    );
  }
}

main();
