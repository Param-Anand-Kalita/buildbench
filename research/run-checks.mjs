// Runs the project's automated checks and records what they report.
//   node research/run-checks.mjs
// Writes research/results/checks.json. Lint exits non-zero because of findings that predate the revision; the
// findings are recorded so they can be compared with the baseline.
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, writeJson } from './common.mjs';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const run = (label, command, args) => {
  const start = Date.now();
  const result = spawnSync(command, args, { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 1 << 28 });
  const output = `${result.stdout}${result.stderr}`;
  console.log(`${label}: exit ${String(result.status)} in ${Math.round((Date.now() - start) / 1000)} s`);
  return { exitCode: result.status, seconds: Math.round((Date.now() - start) / 100) / 10, output };
};

const tests = run('tests', npm, ['test']);
const number = (name) => Number(tests.output.match(new RegExp(`ℹ ${name} ([0-9]+)`))?.[1] ?? NaN);
const typecheck = run('typecheck', npm, ['run', 'typecheck']);
const lint = run('lint', npx, ['oxlint', '-f', 'unix']);
const findings = lint.output.split('\n').filter((line) => /^[^ ]+:\d+:\d+:/.test(line));
const byRule = {};
const byFile = {};
for (const line of findings) {
  const rule = line.match(/\[(Error|Warning)\/([^\]]+)\]/);
  const key = rule ? `${rule[1].toLowerCase()} ${rule[2]}` : 'unknown';
  byRule[key] = (byRule[key] ?? 0) + 1;
  const file = line.split(':')[0];
  byFile[file] = (byFile[file] ?? 0) + 1;
}
// OneDrive can leave build output that Next.js cannot delete; start from a clean folder.
rmSync(join(ROOT, '.next'), { recursive: true, force: true });
const build = run('build', npm, ['run', 'build']);

writeJson('checks.json', {
  tests: { exitCode: tests.exitCode, seconds: tests.seconds, tests: number('tests'), pass: number('pass'), fail: number('fail') },
  typecheck: { exitCode: typecheck.exitCode, seconds: typecheck.seconds, output: typecheck.output.trim().split('\n').slice(-5) },
  lint: {
    exitCode: lint.exitCode, errors: findings.filter((line) => line.includes('[Error/')).length, warnings: findings.filter((line) => line.includes('[Warning/')).length,
    byRule, byFile, findings, researchFiles: findings.filter((line) => line.startsWith('research/')),
  },
  build: { exitCode: build.exitCode, seconds: build.seconds, summary: build.output.split('\n').filter((line) => /Next\.js|Compiled|Route|○|Error|error|⚠/.test(line)).map((line) => line.trim()) },
});
