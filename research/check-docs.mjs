// Checks the active documents against the saved research results and the code. Exits non-zero on any failure.
//   npm run docs:check
// Documents in docs/history/ are historical records and are only checked for working links.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { catalogueDocument } from './catalogue-doc.mjs';
import { ROOT, loadSystem, readJson } from './common.mjs';

const read = (file) => readFileSync(join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
const failures = [];
let passed = 0;
const check = (ok, message) => {
  if (ok) passed += 1;
  else failures.push(message);
};

const saved = readJson('experiments.json');
const checks = readJson('checks.json');
const browser = readJson('browser-regression.json');
const { catalogue: C, rules, prices: P, planner } = await loadSystem(ROOT);

const count = (value) => value.toLocaleString('en-US');
const rupees = (value) => `₹${value.toLocaleString('en-IN')}`;
const [before, after] = saved.comparison;
const rows = new Map(saved.budgets.rows.map((row) => [row.budget_inr, row]));
const total = (field) => saved.coverage.filter((row) => row.category !== 'All' && row.category !== 'Total').reduce((sum, row) => sum + row[field], 0);

/* 1. The code still gives the saved results. */
const verified = P.PRICE_RECORDS.filter((record) => record.status === 'verified');
const live = {
  products: [C.CPUS, C.MOTHERBOARDS, C.RAM_KITS, C.CASES, C.GPUS, C.PSUS].reduce((sum, list) => sum + list.length, 0),
  priced: verified.length,
  observations: verified.reduce((sum, record) => sum + record.observations.length, 0),
  single: verified.filter((record) => record.observations.length === 1).length,
  high: verified.filter((record) => record.unusuallyHigh).length,
  rejected: P.PRICE_RECORDS.reduce((sum, record) => sum + (record.rejected?.length ?? 0), 0),
};
check(live.products === after.products, `code has ${live.products} products, saved results say ${after.products}`);
check(live.priced === after.pricedProducts, `code has ${live.priced} priced products, saved results say ${after.pricedProducts}`);
check(live.observations === after.priceObservations, `code has ${live.observations} listings, saved results say ${after.priceObservations}`);
check(live.single === total('single_listing'), `code has ${live.single} single-listing prices, saved results say ${total('single_listing')}`);
check(live.high === total('unusually_high'), `code has ${live.high} unusually high prices, saved results say ${total('unusually_high')}`);
for (const [budget, row] of rows) {
  const plan = planner.planBuilds(budget);
  check(plan.within.length === row.within_budget && plan.mayExceed.length === row.may_exceed, `planner at ${budget} no longer matches the saved results`);
}

/* 2. The documents quote those results. */
const budgetRow = (budget, label = rupees(budget)) => {
  const row = rows.get(budget);
  return `| ${label} | ${count(row.within_budget)} | ${count(row.may_exceed)} | ${count(row.visited_nodes)} | ${count(row.rule_prunes)} | ${count(row.budget_prunes)} |`;
};
const quoted = {
  'README.md': [
    `${live.products} real products`,
    `${live.priced} have a dated retail price`,
    `${live.products - live.priced} products have no price`,
    `${checks.lint.errors} errors and ${checks.lint.warnings} warning`,
  ],
  'docs/budget-planner-technical-notes.md': [
    `**${count(after.compatible)}**`,
    count(after.unprunedNodes),
    count(after.visitedNodes),
    budgetRow(60000),
    budgetRow(75000),
    budgetRow(100000, `${rupees(100000)} (default)`),
    budgetRow(150000),
    budgetRow(200000),
    budgetRow(300000),
    `${live.priced} of ${live.products} products, with ${live.observations} counted listings and ${live.rejected} rejected ones`,
    `${live.single} of the ${live.priced} priced products`,
    `runs ${checks.tests.tests} tests`,
  ],
  'docs/reviewer-evidence.md': [
    `${count(after.compatible)} of ${count(after.combinations)}`,
    `| Combinations passing every rule | ${before.compatible} of ${before.combinations} | ${count(after.compatible)} of ${count(after.combinations)} |`,
    `| Search nodes visited, rules only | ${before.visitedNodes} of ${before.unprunedNodes} | ${count(after.visitedNodes)} of ${count(after.unprunedNodes)} |`,
    `| Priced builds | ${before.pricedCompatible} | ${count(after.pricedCompatible)} |`,
    `| ${before.pricedProducts} priced | ${after.pricedProducts} priced |`,
    `${after.nodeReductionPct}% fewer nodes`,
    rupees(before.cheapestBuildMin),
  ],
  'docs/limitations-and-known-issues.md': [
    `${live.products - live.priced} of ${live.products} products have no price`,
    `${live.single} priced products rest on one listing`,
    `${checks.lint.errors} errors and ${checks.lint.warnings} warning`,
  ],
  'docs/demonstration-guide.md': [
    `${count(rows.get(100000).qualifying)} qualifying builds`,
    `${count(rows.get(200000).qualifying)} builds`,
    rupees(rows.get(75000).cheapest_min_inr),
  ],
};
for (const [file, strings] of Object.entries(quoted)) {
  const text = read(file);
  for (const string of strings) check(text.includes(string), `${file} does not contain "${string}"`);
}

/* 3. No superseded claims in the active documents. reviewer-evidence and the completion report compare with the past on purpose. */
const documents = ['README.md', 'research/README.md', ...readdirSync(join(ROOT, 'docs')).filter((name) => name.endsWith('.md')).map((name) => `docs/${name}`)];
const comparisons = new Set(['docs/reviewer-evidence.md', 'docs/project-completion-report.md', 'research/README.md']);
const superseded = [/three documented/i, /\b15 (real )?(products|models|parts)\b/i, /three (compatibility |fit )?rules\b/i, /four[- ]part (planner|build)/i, /under 5 ms/i, /70 of 260/, /29 October 2026 prices are/i];
for (const file of documents.filter((name) => !comparisons.has(name))) {
  const text = read(file);
  for (const pattern of superseded) check(!pattern.test(text), `${file} still matches ${pattern}`);
}

/* 4. Relative links and anchors resolve. */
const slug = (heading) => heading.trim().toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-');
for (const file of [...documents, 'docs/history/README.md']) {
  for (const [, target] of read(file).matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^[a-z]+:/i.test(target)) continue;
    const [path, anchor] = target.split('#');
    const full = path ? resolve(ROOT, dirname(file), path) : join(ROOT, file);
    if (!existsSync(full)) {
      check(false, `${file} links to missing ${target}`);
      continue;
    }
    const headings = anchor ? [...readFileSync(full, 'utf8').matchAll(/^#{1,6} (.+?)\r?$/gm)].map((match) => slug(match[1])) : [];
    check(!anchor || headings.includes(anchor), `${file} links to missing heading ${target}`);
  }
}

/* 5. The generated catalogue is current. */
check(read('docs/hardware-catalogue.md') === (await catalogueDocument()), 'docs/hardware-catalogue.md is out of date: run npm run docs:catalogue');

/* 6. The demonstration guide's expected results. */
const part = (list, id) => {
  const found = list.find((item) => item.id === id);
  if (!found) throw new Error(`demonstration part not found: ${id}`);
  return found;
};
const base = {
  cpu: part(C.CPUS, 'intel-core-i3-12100f'),
  motherboard: part(C.MOTHERBOARDS, 'asus-prime-h610m-cs-d4'),
  ram: part(C.RAM_KITS, 'gskill-f4-3200c16s-16gvk'),
  pcCase: part(C.CASES, 'nzxt-h3-flow-2025'),
  frontRadiator: false,
  gpu: part(C.GPUS, 'asus-dual-rtx3050-o6g'),
  psu: part(C.PSUS, 'cooler-master-mwe-bronze-550-v3'),
};
const outcome = (change) => rules.checkExtendedCompatibility({ ...base, ...change });
const status = (change, rule) => outcome(change).checks.find((item) => item.rule === rule).status;
const h5 = part(C.CASES, 'nzxt-h5-flow-2024');
check(outcome({}).overall === 'ALL_CHECKS_PASSED', 'demo: the starting selection no longer passes');
check(status({ cpu: part(C.CPUS, 'amd-ryzen-5-5600') }, 'cpu-motherboard') === 'FAILED', 'demo: Ryzen 5 5600 should fail R1');
check(status({ psu: part(C.PSUS, 'corsair-sf750') }, 'psu-case') === 'FAILED', 'demo: SF750 should fail R6');
check(status({ pcCase: h5, frontRadiator: undefined }, 'gpu-case') === 'UNVERIFIED', 'demo: H5 Flow, radiator not stated, should be unverified');
check(status({ pcCase: h5 }, 'gpu-case') === 'PASSED', 'demo: H5 Flow, no radiator, should pass');
check(
  status({ pcCase: part(C.CASES, 'cooler-master-masterbox-q300l'), gpu: part(C.GPUS, 'asus-rog-matrix-rtx5090-30th'), psu: part(C.PSUS, 'nzxt-c1200-gold-atx31') }, 'gpu-case') === 'FAILED',
  'demo: ROG Matrix in the Q300L should fail R4',
);
check(rows.get(60000).qualifying === 0, 'demo: nothing should fit 60000');
const top = planner.planBuilds(300000);
const lastPage = [...top.within, ...top.mayExceed].slice(Math.floor((top.within.length + top.mayExceed.length - 1) / 20) * 20);
check(lastPage.some((build) => build.lowConfidence), 'demo: no single-listing warning on the last page at 300000');
check(lastPage.some((build) => build.parts.some((item) => item.unusuallyHigh)), 'demo: no unusually-high warning on the last page at 300000');

/* 7. The saved checks behind the quoted figures passed. */
check(checks.tests.fail === 0 && checks.typecheck.exitCode === 0, 'saved checks.json records a failure');
check(browser.failed === 0, 'saved browser-regression.json records a failure');

for (const message of failures) console.error(`FAIL ${message}`);
console.log(`document checks: ${passed} passed, ${failures.length} failed`);
process.exitCode = failures.length ? 1 : 0;
