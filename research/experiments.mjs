// Research experiments for the NCDTE-2026 revision (TR2036). Deterministic except for the timings.
//   node --import ./tests/register.mjs research/experiments.mjs
// Writes research/results/experiments.json and the CSV files beside it. Exits with code 1 if any correctness
// check fails; data findings that are not errors are listed under `discrepancies` instead.
import { ORIGINAL_COMMIT, ROOT, environment, loadSystem, measure, originalDirectory, permutations, summary, writeCsv, writeJson } from './common.mjs';

const BUDGETS = [60000, 75000, 100000, 150000, 200000, 300000];
const SLOT_NAMES = { motherboard: 'Motherboard', cpu: 'CPU', ram: 'RAM kit', pcCase: 'Case', gpu: 'Graphics card', psu: 'Power supply' };
const failures = []; // correctness checks that did not hold
const discrepancies = []; // data or documentation findings worth reporting
const fail = (what) => { failures.push(what); console.log(`FAIL ${what}`); };
const step = (what) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${what}`);

const current = await loadSystem(ROOT);
const original = await loadSystem(originalDirectory());
const env = environment();

/* ── Helpers over a loaded system ── */

const listsOf = (sys) => {
  const c = sys.catalogue;
  return { motherboard: c.MOTHERBOARDS, cpu: c.CPUS, ram: c.RAM_KITS, pcCase: c.CASES, gpu: c.GPUS ?? [], psu: c.PSUS ?? [] };
};
const recordsOf = (sys) => new Map(sys.prices.PRICE_RECORDS.map((record) => [record.productId, record]));
const treeNodes = (sizes) => sizes.reduce((acc, size) => ({ level: acc.level * size, total: acc.total + acc.level * size }), { level: 1, total: 0 }).total;
const product = (sizes) => sizes.reduce((a, b) => a * b, 1);
const pct = (part, whole) => (whole ? Math.round((1 - part / whole) * 10000) / 100 : 0);

/** Candidates per slot. Priced: products with a verified price and their statistics. Rules only: every product, price 1. */
function candidatesFor(sys, slots, priced) {
  const lists = listsOf(sys);
  const records = recordsOf(sys);
  return Object.fromEntries(slots.map((slot) => [slot, lists[slot]
    .filter((part) => !priced || records.get(part.id)?.status === 'verified')
    .map((part) => (priced ? { id: part.id, part, ...records.get(part.id).stats } : { id: part.id, part, min: 1, median: 1, max: 1 }))]));
}

/** The unchanged engine, with each rule wrapped only to count how often it is evaluated. */
function search(sys, { slots = sys.planner.SLOT_ORDER, priced, budget }) {
  const candidates = candidatesFor(sys, slots, priced);
  const calls = Object.fromEntries(sys.planner.PLANNER_RULES.map((rule) => [rule.id, 0]));
  const rules = sys.planner.PLANNER_RULES.map((rule) => ({ ...rule, check: (parts) => { calls[rule.id] += 1; return rule.check(parts); } }));
  const start = process.hrtime.bigint();
  const { builds, stats } = sys.planner.searchBuilds({ slots, candidates, rules, budget });
  const ms = Number(process.hrtime.bigint() - start) / 1e6;
  const sizes = slots.map((slot) => candidates[slot].length);
  const combinations = product(sizes);
  const unprunedNodes = treeNodes(sizes);
  const ruleEvaluations = Object.values(calls).reduce((a, b) => a + b, 0);
  const prunedByRule = Object.fromEntries(Object.entries(stats.prunedByRule).map(([id, cut]) => [id, cut.failed + cut.unverified]));
  const rulePrunes = Object.values(prunedByRule).reduce((a, b) => a + b, 0);
  const bruteEvaluations = rules.length * combinations;
  return {
    order: slots.join('>'), sizes: sizes.join('x'), combinations, unprunedNodes, visitedNodes: stats.nodesVisited, nodeReductionPct: pct(stats.nodesVisited, unprunedNodes),
    ruleEvaluations, bruteForceRuleEvaluations: bruteEvaluations, evaluationReductionPct: pct(ruleEvaluations, bruteEvaluations),
    rulePrunes, budgetPrunes: stats.prunedByBudget, builds: builds.length, ms: Math.round(ms * 1000) / 1000,
    evaluationsByRule: calls, prunedByRule, unverifiedPrunes: Object.values(stats.prunedByRule).reduce((n, cut) => n + cut.unverified, 0), found: builds,
  };
}
const omit = (row, ...keys) => { const copy = { ...row }; for (const key of keys) delete copy[key]; return copy; };
const withoutFound = (row) => omit(row, 'found');

/** Canonical key of a found build: its ids in the planner's slot order, joined. */
const keyOf = (slots, picks) => {
  const bySlot = Object.fromEntries(slots.map((slot, index) => [slot, picks[index].id]));
  return current.planner.SLOT_ORDER.filter((slot) => slot in bySlot).map((slot) => bySlot[slot]).join('|');
};

/* ── 1. Consistency ── */

step('consistency checks');
const C = current.catalogue;
const lists = listsOf(current);
const allParts = Object.values(lists).flat();
const records = recordsOf(current);
const { PRICE_RECORDS, RESEARCHED, APPROVED_RETAILERS, NOT_CONSULTED } = current.prices;
const consistency = { catalogue: {}, rules: {}, pricing: {} };

consistency.catalogue.perCategory = Object.fromEntries(Object.entries(lists).map(([slot, list]) => [slot, list.length]));
consistency.catalogue.total = allParts.length;
consistency.catalogue.uniqueIds = new Set(allParts.map((part) => part.id)).size;
consistency.catalogue.uniqueNames = new Set(allParts.map((part) => `${part.brand} ${part.model}`.toLowerCase())).size;
consistency.catalogue.sources = allParts.reduce((n, part) => n + part.sources.length, 0);
consistency.catalogue.brands = Object.fromEntries(Object.entries(lists).map(([slot, list]) => {
  const brands = {};
  for (const part of list) brands[part.brand] = (brands[part.brand] ?? 0) + 1;
  return [slot, Object.fromEntries(Object.entries(brands).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])))];
}));
if (allParts.length !== 60 || consistency.catalogue.uniqueIds !== 60 || consistency.catalogue.uniqueNames !== 60) fail('catalogue is not 60 distinct products');
for (const part of allParts) {
  if (!part.sources.length) fail(`${part.id} has no source`);
  for (const source of part.sources) {
    if (source.kind !== 'manufacturer' || !source.url.startsWith('https://') || Number.isNaN(Date.parse(source.checked))) fail(`${part.id}: source is not a dated manufacturer https page`);
  }
}
const REQUIRED = { cpu: ['socket'], motherboard: ['socket', 'memoryType', 'formFactor', 'widthMm'], ram: ['memoryType'], pcCase: ['supportedFormFactors', 'gpuClearance', 'supportedPsuFormFactors'], gpu: ['lengthMm', 'psuRequirement'], psu: ['wattageW', 'formFactor'] };
consistency.catalogue.missingRuleFields = Object.entries(lists).flatMap(([slot, list]) => list.flatMap((part) => REQUIRED[slot].filter((field) => part[field] === undefined).map((field) => `${part.id}.${field}`)));
consistency.catalogue.clearanceConditionsWithoutFigure = C.CASES.flatMap((pcCase) => (pcCase.gpuClearance ?? []).filter((entry) => entry.maxLengthMm === undefined).map((entry) => `${pcCase.id}: ${entry.condition}`));
consistency.catalogue.conflictingManufacturerDocuments = C.CASES.filter((pcCase) => pcCase.gpuClearanceNote?.includes('disagree')).map((pcCase) => pcCase.id);
consistency.catalogue.psuFigureWording = Object.fromEntries(['recommended', 'minimum', 'required'].map((basis) => [basis, C.GPUS.filter((gpu) => gpu.psuRequirement?.basis === basis).length]));
consistency.catalogue.sockets = [...new Set(C.CPUS.map((part) => part.socket))].sort((a, b) => a.localeCompare(b));
consistency.catalogue.memoryTypes = [...new Set(C.RAM_KITS.map((part) => part.memoryType))].sort((a, b) => a.localeCompare(b));
consistency.catalogue.boardFormFactors = [...new Set(C.MOTHERBOARDS.map((part) => part.formFactor))].sort((a, b) => a.localeCompare(b));
consistency.catalogue.psuFormFactors = [...new Set(C.PSUS.map((part) => part.formFactor))].sort((a, b) => a.localeCompare(b));
if (consistency.catalogue.missingRuleFields.length) discrepancies.push(`Rule fields left undefined: ${consistency.catalogue.missingRuleFields.join(', ')}`);

// Rules: each rule on every pair it concerns (including "not selected"), against the six-rule report.
const R = current.rules;
const pairRule = (rule, first, second, check) => ({ rule, first, second, check });
const RULE_PAIRS = [
  pairRule('cpu-motherboard', 'cpu', 'motherboard', (a, b) => R.checkCpuMotherboard(a, b)),
  pairRule('ram-motherboard', 'ram', 'motherboard', (a, b) => R.checkRamMotherboard(a, b)),
  pairRule('motherboard-case', 'motherboard', 'pcCase', (a, b) => R.checkMotherboardCase(a, b)),
  pairRule('gpu-case', 'gpu', 'pcCase', (a, b) => R.checkGpuCase(a, b, false)),
  pairRule('psu-gpu', 'psu', 'gpu', (a, b) => R.checkPsuGpu(a, b)),
  pairRule('psu-case', 'psu', 'pcCase', (a, b) => R.checkPsuCase(a, b)),
];
const pairOutcomes = [];
for (const { rule, first, second, check } of RULE_PAIRS) {
  const counts = { PASSED: 0, FAILED: 0, UNVERIFIED: 0 };
  let disagreements = 0;
  let nonDeterministic = 0;
  for (const a of lists[first]) for (const b of lists[second]) {
    const result = check(a, b);
    counts[result.status] += 1;
    if (JSON.stringify(check(a, b)) !== JSON.stringify(result)) nonDeterministic += 1;
    const fromReport = R.checkExtendedCompatibility({ [first]: a, [second]: b, frontRadiator: false }).checks.find((item) => item.rule === rule);
    if (JSON.stringify(fromReport) !== JSON.stringify(result)) disagreements += 1;
    if (!result.explanation || !result.evidence.length) fail(`${rule}: ${a.id} + ${b.id} has no explanation or evidence`);
  }
  for (const [a, b] of [[undefined, lists[second][0]], [lists[first][0], undefined], [undefined, undefined]]) {
    if (check(a, b).status !== 'UNVERIFIED') fail(`${rule}: an unselected part did not give UNVERIFIED`);
  }
  if (disagreements) fail(`${rule}: rule function and six-rule report disagree on ${disagreements} pairs`);
  if (nonDeterministic) fail(`${rule}: ${nonDeterministic} pairs gave different results on a second call`);
  const plannerRule = current.planner.PLANNER_RULES.find((item) => item.id === rule);
  let plannerDisagreements = 0;
  for (const a of lists[first]) for (const b of lists[second]) if (plannerRule.check({ [first]: a, [second]: b }) !== check(a, b).status) plannerDisagreements += 1;
  if (plannerDisagreements) fail(`${rule}: planner rule disagrees with the checker on ${plannerDisagreements} pairs`);
  pairOutcomes.push({ rule, pairs: lists[first].length * lists[second].length, passed: counts.PASSED, failed: counts.FAILED, unverified: counts.UNVERIFIED });
}
// The radiator question: graphics card and case pairs under each answer.
const radiatorOutcomes = [false, true, undefined].map((answer) => {
  const counts = { PASSED: 0, FAILED: 0, UNVERIFIED: 0 };
  for (const gpu of C.GPUS) for (const pcCase of C.CASES) counts[R.checkGpuCase(gpu, pcCase, answer).status] += 1;
  return { frontRadiator: answer === undefined ? 'not stated' : answer ? 'fitted' : 'none', passed: counts.PASSED, failed: counts.FAILED, unverified: counts.UNVERIFIED };
});
consistency.rules = { ruleIds: current.planner.PLANNER_RULES.map((rule) => rule.id), pairOutcomes, radiatorOutcomes };

// Pricing.
const unread = new Set(NOT_CONSULTED.map((item) => item.retailer));
const verified = PRICE_RECORDS.filter((record) => record.status === 'verified');
if (PRICE_RECORDS.length !== 60 || new Set(PRICE_RECORDS.map((record) => record.productId)).size !== 60) fail('price records are not one per product');
for (const part of allParts) if (!records.has(part.id)) fail(`${part.id} has no price record`);
const countedUrls = [];
for (const record of verified) {
  const expected = current.planner.priceStats(record.observations.map((o) => o.priceInr));
  if (JSON.stringify(expected) !== JSON.stringify(record.stats)) fail(`${record.productId}: stored statistics differ from its observations`);
  if (new Set(record.observations.map((o) => o.retailer)).size !== record.observations.length) fail(`${record.productId}: two observations from one retailer`);
  for (const o of record.observations) {
    countedUrls.push(o.url);
    if (o.observed !== RESEARCHED || o.availability !== 'in-stock' || !APPROVED_RETAILERS.includes(o.retailer) || unread.has(o.retailer)) fail(`${record.productId}: observation ${o.url} breaks the method`);
  }
}
if (new Set(countedUrls).size !== countedUrls.length) fail('a listing is counted twice');
const rejectedUrls = new Set(PRICE_RECORDS.flatMap((record) => record.rejected.map((r) => r.url)));
const countedAndRejected = countedUrls.filter((url) => rejectedUrls.has(url));
if (countedAndRejected.length) fail(`listings both counted and rejected: ${countedAndRejected.join(', ')}`);
const reasons = {};
for (const record of PRICE_RECORDS.filter((item) => item.status === 'unverified')) reasons[record.reason] = (reasons[record.reason] ?? 0) + 1;
const perRetailer = {};
for (const record of verified) for (const o of record.observations) perRetailer[o.retailer] = (perRetailer[o.retailer] ?? 0) + 1;
consistency.pricing = {
  researched: RESEARCHED, records: PRICE_RECORDS.length, verified: verified.length, unverified: PRICE_RECORDS.length - verified.length,
  observations: countedUrls.length, rejectedListings: PRICE_RECORDS.reduce((n, record) => n + record.rejected.length, 0),
  singleListing: verified.filter((record) => record.observations.length === 1).map((record) => record.productId),
  unusuallyHigh: verified.filter((record) => record.unusuallyHigh).map((record) => record.productId),
  unverifiedReasons: reasons, observationsPerRetailer: perRetailer, notConsulted: NOT_CONSULTED,
};

const coverageRows = Object.entries(lists).map(([slot, list]) => {
  const priced = list.filter((part) => records.get(part.id).status === 'verified');
  return {
    category: SLOT_NAMES[slot], products: list.length, priced: priced.length, unpriced: list.length - priced.length,
    observations: priced.reduce((n, part) => n + records.get(part.id).observations.length, 0),
    single_listing: priced.filter((part) => records.get(part.id).observations.length === 1).length,
    unusually_high: priced.filter((part) => records.get(part.id).unusuallyHigh).length,
  };
});
const priceRows = Object.entries(lists).flatMap(([slot, list]) => list.map((part) => {
  const record = records.get(part.id);
  const ok = record.status === 'verified';
  return {
    category: SLOT_NAMES[slot], id: part.id, product: `${part.brand} ${part.model}`, status: record.status, reason: ok ? '' : record.reason, variant: record.variant ?? '',
    observations: ok ? record.observations.length : 0, min_inr: ok ? record.stats.min : '', median_inr: ok ? record.stats.median : '', max_inr: ok ? record.stats.max : '',
    unusually_high: ok && record.unusuallyHigh ? 'yes' : '', rejected_listings: record.rejected.length,
  };
}));

/* ── 2. Original versus upgraded ── */

step('original versus upgraded');
function describe(sys, label) {
  const l = listsOf(sys);
  const recs = recordsOf(sys);
  const parts = Object.values(l).flat();
  const rulesOnly = search(sys, { priced: false });
  const pricedAll = search(sys, { priced: true });
  const plans = Object.fromEntries(BUDGETS.map((budget) => { const plan = sys.planner.planBuilds(budget); return [budget, plan.within.length + plan.mayExceed.length]; }));
  const priced = parts.filter((part) => recs.get(part.id)?.status === 'verified');
  const all = sys.planner.planBuilds(Number.MAX_SAFE_INTEGER);
  const builds = [...all.within, ...all.mayExceed];
  return {
    system: label, products: parts.length, categories: Object.values(l).filter((list) => list.length).length, rules: sys.planner.PLANNER_RULES.length,
    plannedParts: sys.planner.SLOT_ORDER.length, combinations: rulesOnly.combinations, compatible: rulesOnly.builds,
    unprunedNodes: rulesOnly.unprunedNodes, visitedNodes: rulesOnly.visitedNodes, nodeReductionPct: rulesOnly.nodeReductionPct,
    pricedProducts: priced.length, priceObservations: priced.reduce((n, part) => n + recs.get(part.id).observations.length, 0),
    pricedCombinations: pricedAll.combinations, pricedCompatible: pricedAll.builds,
    cheapestBuildMin: builds.length ? Math.min(...builds.map((build) => build.min)) : null,
    pricesResearched: sys.prices.RESEARCHED, buildsAtBudget: plans,
  };
}
const comparison = [describe(original, `original (commit ${ORIGINAL_COMMIT})`), describe(current, `upgraded (commit ${env.commit})`)];

/* ── 3. Backtracking against brute force, all 60 products, rules only ── */

step('brute force over 1,000,000 combinations (rules only)');
const SLOTS = current.planner.SLOT_ORDER;
const ruleCombinationOutcomes = Object.fromEntries(RULE_PAIRS.map(({ rule }) => [rule, { PASSED: 0, FAILED: 0, UNVERIFIED: 0 }]));
const overallOutcomes = { ALL_CHECKS_PASSED: 0, FAILED: 0, UNVERIFIED: 0 };
const bruteKeys = [];
let bruteStart = process.hrtime.bigint();
for (const motherboard of lists.motherboard) for (const cpu of lists.cpu) for (const ram of lists.ram) for (const pcCase of lists.pcCase) for (const gpu of lists.gpu) for (const psu of lists.psu) {
  const report = R.checkExtendedCompatibility({ cpu, motherboard, ram, pcCase, gpu, psu, frontRadiator: false });
  overallOutcomes[report.overall] += 1;
  for (const check of report.checks) ruleCombinationOutcomes[check.rule][check.status] += 1;
  if (report.overall === 'ALL_CHECKS_PASSED') bruteKeys.push([motherboard.id, cpu.id, ram.id, pcCase.id, gpu.id, psu.id].join('|'));
}
const bruteRulesMs = Number(process.hrtime.bigint() - bruteStart) / 1e6;
const rulesOnly = search(current, { priced: false });
const searchKeys = rulesOnly.found.map((build) => keyOf(SLOTS, build.picks));
const sameSet = (a, b) => a.length === b.length && JSON.stringify([...a].sort((x, y) => x.localeCompare(y))) === JSON.stringify([...b].sort((x, y) => x.localeCompare(y)));
if (!sameSet(bruteKeys, searchKeys)) fail(`rules only: backtracking found ${searchKeys.length} builds, brute force ${bruteKeys.length}`);
// The radiator assumption: how many combinations pass if the radiator question is left unanswered instead.
const tableCount = (radiator) => {
  const pass = (rule, a, b) => RULE_PAIRS.find((item) => item.rule === rule).check(a, b).status === 'PASSED';
  const gpuCase = lists.gpu.map((gpu) => lists.pcCase.map((pcCase) => R.checkGpuCase(gpu, pcCase, radiator).status === 'PASSED'));
  let n = 0;
  for (const m of lists.motherboard) for (const c of lists.cpu) if (pass('cpu-motherboard', c, m)) for (const r of lists.ram) if (pass('ram-motherboard', r, m)) {
    for (const [k, pcCase] of lists.pcCase.entries()) if (pass('motherboard-case', m, pcCase)) for (const [g, gpu] of lists.gpu.entries()) if (gpuCase[g][k]) for (const psu of lists.psu) if (pass('psu-gpu', psu, gpu) && pass('psu-case', psu, pcCase)) n += 1;
  }
  return n;
};
const radiatorEffect = { none: tableCount(false), fitted: tableCount(true), notStated: tableCount(undefined) };
if (radiatorEffect.none !== bruteKeys.length) fail('pair-table count differs from brute force');

const originalRules = search(original, { priced: false });
let originalBrute = 0;
const O = listsOf(original);
for (const motherboard of O.motherboard) for (const cpu of O.cpu) for (const ram of O.ram) for (const pcCase of O.pcCase) if (original.rules.checkCompatibility({ cpu, motherboard, ram, pcCase }).overall === 'ALL_CHECKS_PASSED') originalBrute += 1;
if (originalBrute !== originalRules.builds) fail('original system: backtracking and brute force disagree');

/* ── 4. Backtracking against brute force with real prices, budgets and boundaries ── */

step('brute force over priced combinations');
const priced = candidatesFor(current, SLOTS, true);
const pricedBuilds = [];
bruteStart = process.hrtime.bigint();
for (const m of priced.motherboard) for (const c of priced.cpu) for (const r of priced.ram) for (const k of priced.pcCase) for (const g of priced.gpu) for (const p of priced.psu) {
  const report = R.checkExtendedCompatibility({ cpu: c.part, motherboard: m.part, ram: r.part, pcCase: k.part, gpu: g.part, psu: p.part, frontRadiator: false });
  if (report.overall !== 'ALL_CHECKS_PASSED') continue;
  const picks = [m, c, r, k, g, p];
  const sum = (field) => picks.reduce((total, pick) => total + pick[field], 0);
  pricedBuilds.push({ key: picks.map((pick) => pick.id).join('|'), min: sum('min'), median: sum('median'), max: sum('max'), picks });
}
const brutePricedMs = Number(process.hrtime.bigint() - bruteStart) / 1e6;
pricedBuilds.sort((a, b) => a.median - b.median || a.min - b.min || a.key.localeCompare(b.key));
const viewPlan = (list) => list.map((build) => `${build.parts.map((part) => part.id).join('|')}:${build.min}:${build.median}:${build.max}`).join('\n');
const viewBrute = (list) => list.map((build) => `${build.key}:${build.min}:${build.median}:${build.max}`).join('\n');
function compareAt(budget) {
  const plan = current.planner.planBuilds(budget);
  const fits = pricedBuilds.filter((build) => build.min <= budget);
  const within = fits.filter((build) => build.max <= budget);
  const mayExceed = fits.filter((build) => build.max > budget);
  const ok = viewPlan(plan.within) === viewBrute(within) && viewPlan(plan.mayExceed) === viewBrute(mayExceed)
    && plan.within.every((build) => build.budgetStatus === 'within') && plan.mayExceed.every((build) => build.budgetStatus === 'may-exceed');
  return { ok, plan, within: within.length, mayExceed: mayExceed.length };
}
const boundaryValues = [...new Set(pricedBuilds.flatMap((build) => [build.min, build.max]))].sort((a, b) => a - b);
const boundaryBudgets = [0, ...boundaryValues.flatMap((value) => [value - 1, value]), Number.MAX_SAFE_INTEGER];
let boundaryMismatches = 0;
for (const budget of boundaryBudgets) if (!compareAt(budget).ok) { boundaryMismatches += 1; if (boundaryMismatches <= 5) fail(`budget ${budget}: planner and brute force disagree`); }
const cheapest = pricedBuilds.reduce((low, build) => (build.min < low.min ? build : low));
const dearest = pricedBuilds.reduce((high, build) => (build.max > high.max ? build : high));
const edge = (budget) => { const r = compareAt(budget); return { budget, within: r.within, mayExceed: r.mayExceed, agrees: r.ok }; };
const boundaries = {
  budgetsChecked: boundaryBudgets.length, mismatches: boundaryMismatches,
  cheapest: { min: cheapest.min, median: cheapest.median, max: cheapest.max, parts: cheapest.key.split('|'), checks: [cheapest.min - 1, cheapest.min, cheapest.max - 1, cheapest.max].map(edge) },
  dearest: { min: dearest.min, median: dearest.median, max: dearest.max, parts: dearest.key.split('|'), checks: [dearest.max - 1, dearest.max].map(edge) },
};

/* ── 5. Budgets ── */

step('budget scenarios');
const budgetRows = [];
const budgetDetails = [];
const socketOf = (build) => C.CPUS.find((cpu) => cpu.id === build.parts.find((part) => part.slot === 'cpu').id).socket;
for (const budget of BUDGETS) {
  const { ok, plan } = compareAt(budget);
  const builds = [...plan.within, ...plan.mayExceed];
  const s = search(current, { priced: true, budget });
  const count = (fn) => builds.filter(fn).length;
  const byGpu = {};
  const bySocket = {};
  for (const build of builds) {
    const gpu = build.parts.find((part) => part.slot === 'gpu').name;
    byGpu[gpu] = (byGpu[gpu] ?? 0) + 1;
    const socket = socketOf(build);
    bySocket[socket] = (bySocket[socket] ?? 0) + 1;
  }
  const first = plan.within[0] ?? plan.mayExceed[0];
  budgetRows.push({
    budget_inr: budget, qualifying: builds.length, within_budget: plan.within.length, may_exceed: plan.mayExceed.length, matches_brute_force: ok ? 'yes' : 'NO',
    cheapest_min_inr: first?.min ?? '', cheapest_median_inr: first?.median ?? '', cheapest_max_inr: first?.max ?? '',
    with_single_listing_part: count((build) => build.lowConfidence), with_unusually_high_part: count((build) => build.parts.some((part) => part.unusuallyHigh)),
    distinct_gpus: Object.keys(byGpu).length, unpruned_nodes: s.unprunedNodes, visited_nodes: s.visitedNodes, node_reduction_pct: s.nodeReductionPct,
    rule_evaluations: s.ruleEvaluations, rule_prunes: s.rulePrunes, budget_prunes: s.budgetPrunes,
  });
  budgetDetails.push({ budget, byGpu, bySocket, firstBuild: first ? first.parts.map((part) => `${SLOT_NAMES[part.slot]}: ${part.name}`) : [] });
}
const pricedSearch = search(current, { priced: true });
const plannedRows = pricedBuilds.map((build, index) => ({
  rank_by_median: index + 1, min_inr: build.min, median_inr: build.median, max_inr: build.max,
  motherboard: build.picks[0].id, cpu: build.picks[1].id, ram: build.picks[2].id, pcCase: build.picks[3].id, gpu: build.picks[4].id, psu: build.picks[5].id,
  single_listing_parts: build.picks.filter((pick) => records.get(pick.id).observations.length === 1).length,
  unusually_high_part: build.picks.some((pick) => records.get(pick.id).unusuallyHigh) ? 'yes' : '',
}));

/* ── 6. Search efficiency and component search orders ── */

step('search efficiency');
const efficiency = [
  { scenario: 'original, rules only (15 products, 4 parts)', prices: 'none', ...withoutFound(originalRules) },
  { scenario: 'original, real prices, no budget', prices: 'real (2026-10-29)', ...withoutFound(search(original, { priced: true })) },
  { scenario: 'upgraded, rules only (60 products, 6 parts)', prices: 'none', ...withoutFound(rulesOnly) },
  { scenario: 'upgraded, real prices, no budget', prices: `real (${RESEARCHED})`, ...withoutFound(pricedSearch) },
  ...BUDGETS.map((budget) => ({ scenario: `upgraded, real prices, budget ${budget}`, prices: `real (${RESEARCHED})`, ...withoutFound(search(current, { priced: true, budget })) })),
];
for (const row of efficiency) {
  const planner = row.scenario.startsWith('upgraded, real prices, budget') ? current.planner.planBuilds(Number(row.scenario.split(' ').pop())).stats : null;
  if (planner && planner.nodesVisited !== row.visitedNodes) fail(`${row.scenario}: instrumented search and planner visit different numbers of nodes`);
}

step('all 720 search orders (this takes a few minutes)');
const orderRows = [];
const orderBuildCounts = { rulesOnly: new Set(), priced: new Set(), budget: new Set() };
for (const order of permutations(SLOTS)) {
  const a = search(current, { slots: order, priced: false });
  const b = search(current, { slots: order, priced: true });
  const c = search(current, { slots: order, priced: true, budget: 100000 });
  orderBuildCounts.rulesOnly.add(a.builds);
  orderBuildCounts.priced.add(b.builds);
  orderBuildCounts.budget.add(c.builds);
  orderRows.push({
    order: order.join('>'), current_order: order.join('>') === SLOTS.join('>') ? 'yes' : '',
    rules_only_visited: a.visitedNodes, rules_only_evaluations: a.ruleEvaluations, rules_only_ms: a.ms,
    priced_visited: b.visitedNodes, priced_evaluations: b.ruleEvaluations, priced_ms: b.ms,
    budget_100000_visited: c.visitedNodes, budget_100000_evaluations: c.ruleEvaluations, budget_100000_budget_prunes: c.budgetPrunes, budget_100000_ms: c.ms,
  });
}
for (const [name, set] of Object.entries(orderBuildCounts)) if (set.size !== 1) fail(`search order changes the number of builds found (${name})`);
const rankOf = (field) => {
  const sorted = [...orderRows].sort((x, y) => x[field] - y[field]);
  const index = sorted.findIndex((row) => row.current_order === 'yes');
  return { field, currentRank: index + 1, of: sorted.length, current: sorted[index][field], best: sorted[0][field], bestOrder: sorted[0].order, worst: sorted[sorted.length - 1][field], worstOrder: sorted[sorted.length - 1].order, median: summary(sorted.map((row) => row[field])).median };
};
const orders = ['rules_only_visited', 'rules_only_evaluations', 'priced_visited', 'priced_evaluations', 'budget_100000_visited', 'budget_100000_evaluations'].map(rankOf);

/* ── 7. Performance ── */

step('timing (repeated runs)');
const benchmarks = [];
const raw = [];
const bench = (scenario, prices, fn, options) => {
  const { times } = measure(fn, options);
  benchmarks.push({ scenario, prices, warmup: options.warmup, ...summary(times) });
  times.forEach((ms, run) => raw.push({ scenario, prices, run: run + 1, ms: Math.round(ms * 10000) / 10000 }));
};
for (const budget of [...BUDGETS, Number.MAX_SAFE_INTEGER]) {
  bench(`upgraded planBuilds, budget ${budget === Number.MAX_SAFE_INTEGER ? 'unlimited' : budget}`, 'real', () => current.planner.planBuilds(budget), { warmup: 10, runs: 50 });
}
bench('original planBuilds, budget 60000', 'real (2026-10-29)', () => original.planner.planBuilds(60000), { warmup: 10, runs: 50 });
bench('upgraded searchBuilds, all 60 products, rules only', 'none', () => current.planner.searchBuilds({ slots: SLOTS, candidates: candidatesFor(current, SLOTS, false), rules: current.planner.PLANNER_RULES }), { warmup: 3, runs: 20 });
// SYNTHETIC: every product given a made-up distinct price, only to time a search where all 60 are priced.
const synthetic = { catalogue: current.planner.DEFAULT_INPUTS.catalogue, prices: allParts.map((part, i) => ({ status: 'verified', productId: part.id, observations: [{ priceInr: 1000 + i }], stats: { min: 1000 + i, median: 1000 + i, max: 1000 + i }, rejected: [] })) };
bench('upgraded planBuilds, all 60 priced, unlimited budget', 'SYNTHETIC', () => current.planner.planBuilds(Number.MAX_SAFE_INTEGER, synthetic), { warmup: 3, runs: 20 });
const syntheticRun = current.planner.planBuilds(Number.MAX_SAFE_INTEGER, synthetic);
if (syntheticRun.within.length !== bruteKeys.length) fail('synthetic all-priced search does not find every compatible combination');
const singleRuns = [
  { scenario: 'brute force, 1,000,000 combinations, six-rule report each', prices: 'none', ms: Math.round(bruteRulesMs) },
  { scenario: `brute force, ${pricedSearch.combinations} priced combinations, six-rule report each`, prices: 'real', ms: Math.round(brutePricedMs) },
];

/* ── Discrepancies worth reporting ── */

const flaggedInBudget = budgetRows.filter((row) => row.with_unusually_high_part > 0).map((row) => row.budget_inr);
if (flaggedInBudget.length) discrepancies.push(`Builds containing an "unusually high" price appear at budgets of ${flaggedInBudget.map((budget) => `Rs ${budget.toLocaleString('en-IN')}`).join(' and ')}: their totals overstate typical market cost.`);
const unusedPriced = SLOTS.flatMap((slot, index) => priced[slot].filter((candidate) => !pricedBuilds.some((build) => build.picks[index].id === candidate.id)).map((candidate) => candidate.id));
if (unusedPriced.length) discrepancies.push(`Priced products in no qualifying build: ${unusedPriced.join(', ')}.`);
const noItx = !priced.motherboard.some((candidate) => candidate.part.formFactor === 'Mini-ITX');
if (noItx) discrepancies.push('No Mini-ITX motherboard has a verified price, so no Mini-ITX or SFX build can be planned.');
const current0 = orders.find((row) => row.field === 'rules_only_evaluations');
if (current0.currentRank > 1) discrepancies.push(`The planner's slot order is not the most efficient: it ranks ${current0.currentRank} of 720 by rule evaluations on all 60 products (best ${current0.bestOrder}).`);
const pricedEval = orders.find((row) => row.field === 'priced_evaluations');
if (pricedEval.currentRank > 1) discrepancies.push(`With real prices, the slot order ranks ${pricedEval.currentRank} of 720 by rule evaluations (best ${pricedEval.bestOrder}).`);
const realTimes = benchmarks.filter((row) => row.prices === 'real');
const slowest = realTimes.reduce((top, row) => (row.max > top.max ? row : top));
const slowestP95 = Math.max(...realTimes.map((row) => row.p95));
if (slowestP95 > 5 || slowest.max > 5) discrepancies.push(`The technical notes said a real-price search takes "under 5 ms"; measured medians are at most ${Math.max(...realTimes.map((row) => row.median))} ms, but the 95th percentile reaches ${slowestP95} ms and the slowest single run ${slowest.max} ms (${slowest.scenario}). The notes have been corrected.`);
if (comparison[0].buildsAtBudget[60000] !== 1) discrepancies.push('The original system no longer gives the documented single build at 60,000.');

/* ── Output ── */

step('writing results');
writeJson('experiments.json', {
  description: 'BuildBench research experiments for the NCDTE-2026 revision (TR2036). Real prices were read on the date stated; synthetic prices are labelled and used only for timing.',
  environment: env, originalCommit: ORIGINAL_COMMIT, budgetsTested: BUDGETS, failures, discrepancies, consistency, comparison, coverage: coverageRows,
  bruteForce: {
    rulesOnly: { combinations: 1e6, overallOutcomes, ruleOutcomes: ruleCombinationOutcomes, backtrackingBuilds: searchKeys.length, bruteForceBuilds: bruteKeys.length, sameSet: sameSet(bruteKeys, searchKeys), radiatorEffect },
    original: { combinations: originalRules.combinations, backtrackingBuilds: originalRules.builds, bruteForceBuilds: originalBrute },
    realPrices: { combinations: pricedSearch.combinations, compatible: pricedBuilds.length, plannerBuilds: pricedSearch.builds },
    boundaries,
  },
  efficiency, searchOrders: { evaluated: orderRows.length, invariantBuildCounts: Object.fromEntries(Object.entries(orderBuildCounts).map(([k, v]) => [k, [...v]])), ranks: orders },
  budgets: { rows: budgetRows, details: budgetDetails },
  performance: { repeated: benchmarks, singleRuns },
});
writeCsv('comparison.csv', comparison.map((row) => ({ ...omit(row, 'buildsAtBudget'), ...Object.fromEntries(Object.entries(row.buildsAtBudget).map(([budget, n]) => [`builds_at_${budget}`, n])) })));
writeCsv('coverage.csv', coverageRows);
writeCsv('price-records.csv', priceRows);
writeCsv('rule-outcomes-pairs.csv', pairOutcomes);
writeCsv('rule-outcomes-combinations.csv', Object.entries(ruleCombinationOutcomes).map(([rule, c]) => ({ rule, combinations: 1e6, passed: c.PASSED, failed: c.FAILED, unverified: c.UNVERIFIED })));
writeCsv('radiator-outcomes.csv', radiatorOutcomes);
writeCsv('search-efficiency.csv', efficiency.map((row) => ({ ...omit(row, 'evaluationsByRule', 'prunedByRule'), ...Object.fromEntries(Object.entries(row.prunedByRule).map(([id, n]) => [`pruned_${id}`, n])) })));
writeCsv('search-orders.csv', orderRows);
writeCsv('budgets.csv', budgetRows);
writeCsv('planned-builds.csv', plannedRows);
writeCsv('benchmark-summary.csv', benchmarks);
writeCsv('benchmark-runs.csv', raw);
console.log(failures.length ? `\n${failures.length} correctness check(s) FAILED` : '\nall correctness checks passed');
console.log(`${discrepancies.length} discrepancies recorded`);
process.exit(failures.length ? 1 : 0);
