// Shared helpers for the research scripts. Run every script with `node --import ./tests/register.mjs`, which lets Node
// load the TypeScript sources in lib/ directly.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { arch, cpus, release, tmpdir, totalmem, type } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const RESULTS = join(ROOT, 'research', 'results');

/** The commit holding the project as it was before the NCDTE-2026 revision: 15 products, three rules, four-part planner. */
export const ORIGINAL_COMMIT = '6999693';
const LIB_FILES = ['compatibility-catalogue.ts', 'compatibility.ts', 'price-catalogue.ts', 'build-planner.ts'];

/** Imports the four research modules from a project directory. */
export async function loadSystem(dir) {
  const load = (name) => import(pathToFileURL(join(dir, 'lib', `${name}.ts`)).href);
  const [catalogue, rules, prices, planner] = await Promise.all(['compatibility-catalogue', 'compatibility', 'price-catalogue', 'build-planner'].map(load));
  return { catalogue, rules, prices, planner };
}

/** Writes the original system's research modules from Git history into a temporary directory and returns it. */
export function originalDirectory(commit = ORIGINAL_COMMIT) {
  const dir = join(tmpdir(), `buildbench-original-${commit}`);
  mkdirSync(join(dir, 'lib'), { recursive: true });
  for (const file of LIB_FILES) writeFileSync(join(dir, 'lib', file), execFileSync('git', ['show', `${commit}:lib/${file}`], { cwd: ROOT }));
  return dir;
}

export const gitHead = () => execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim();
export const packageVersion = (name) => JSON.parse(readFileSync(join(ROOT, 'node_modules', name, 'package.json'), 'utf8')).version;

/** Windows only: whether the machine was on battery or mains power when measured. */
function powerSource() {
  if (process.platform !== 'win32') return 'not recorded';
  try {
    const status = execFileSync('powershell', ['-NoProfile', '-Command', '(Get-CimInstance Win32_Battery).BatteryStatus'], { encoding: 'utf8' }).trim();
    return status === '' ? 'mains (no battery)' : status === '1' ? 'battery' : 'mains';
  } catch {
    return 'not recorded';
  }
}

/** The machine and software the measurements were taken on. Host and user names are deliberately not recorded. */
export function environment() {
  const cpu = cpus();
  return {
    power: powerSource(),
    measuredAt: new Date().toISOString(),
    commit: gitHead(),
    os: `${type()} ${release()} (${arch()})`,
    cpu: cpu[0]?.model.trim() ?? 'unknown',
    logicalCores: cpu.length,
    memoryGiB: Math.round((totalmem() / 2 ** 30) * 10) / 10,
    node: process.version,
    v8: process.versions.v8,
    typescript: packageVersion('typescript'),
    next: packageVersion('next'),
    react: packageVersion('react'),
  };
}

/** Linear-interpolation quantile of an ascending array. */
export function quantile(sorted, q) {
  const position = (sorted.length - 1) * q;
  const low = Math.floor(position);
  const high = Math.ceil(position);
  return sorted[low] + (sorted[high] - sorted[low]) * (position - low);
}

const round = (value, places = 4) => Math.round(value * 10 ** places) / 10 ** places;

/** Median, spread and range of repeated measurements. `sd` is the sample standard deviation. */
export function summary(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = sorted.reduce((sum, value) => sum + value, 0) / n;
  const sd = n > 1 ? Math.sqrt(sorted.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (n - 1)) : 0;
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  return {
    n, median: round(quantile(sorted, 0.5)), mean: round(mean), sd: round(sd), cvPct: round(mean ? (sd / mean) * 100 : 0, 2),
    min: round(sorted[0]), p5: round(quantile(sorted, 0.05)), q1: round(q1), q3: round(q3), iqr: round(q3 - q1), p95: round(quantile(sorted, 0.95)), max: round(sorted[n - 1]),
  };
}

/** Runs `fn` `warmup` times unmeasured, then `runs` times measured; returns the last result and each time in ms. */
export function measure(fn, { warmup, runs }) {
  let result;
  for (let i = 0; i < warmup; i += 1) result = fn();
  const times = [];
  for (let i = 0; i < runs; i += 1) {
    const start = process.hrtime.bigint();
    result = fn();
    times.push(Number(process.hrtime.bigint() - start) / 1e6);
  }
  return { result, times };
}

const cell = (value) => {
  const text = value === undefined || value === null ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Writes rows of plain objects as CSV, with the columns of the first row. */
export function writeCsv(name, rows) {
  mkdirSync(RESULTS, { recursive: true });
  const columns = Object.keys(rows[0]);
  const lines = [columns.join(','), ...rows.map((row) => columns.map((column) => cell(row[column])).join(','))];
  writeFileSync(join(RESULTS, name), `${lines.join('\n')}\n`);
}

export function writeJson(name, value) {
  mkdirSync(RESULTS, { recursive: true });
  writeFileSync(join(RESULTS, name), `${JSON.stringify(value, null, 2)}\n`);
}

export const readJson = (name) => JSON.parse(readFileSync(join(RESULTS, name), 'utf8'));

/** Every ordering of `items`. */
export function permutations(items) {
  if (items.length <= 1) return [items];
  return items.flatMap((item, index) => permutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]));
}
