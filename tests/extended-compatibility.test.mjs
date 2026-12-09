import test from 'node:test';
import assert from 'node:assert/strict';
import { CPUS, MOTHERBOARDS, RAM_KITS, CASES, GPUS, PSUS } from '../lib/compatibility-catalogue.ts';
import { checkCompatibility, checkExtendedCompatibility, checkGpuCase, checkPsuCase, checkPsuGpu, POWER_CAVEAT } from '../lib/compatibility.ts';

/*
 * ── SYNTHETIC TEST FIXTURES ──
 * Every part below is invented to exercise the rules. None is a real product and none of the numbers is a real
 * specification. They must never be copied into lib/compatibility-catalogue.ts.
 */
const BRAND = 'SYNTHETIC';
const synthetic = (id, model, fields) => ({ id: `synthetic-${id}`, brand: BRAND, model, sources: [{ kind: 'demo', note: 'synthetic test fixture' }], ...fields });
const gpu = (fields) => synthetic('gpu', 'SYNTHETIC test GPU', fields);
const psu = (fields) => synthetic('psu', 'SYNTHETIC test PSU', fields);
const pcCase = (fields) => synthetic('case', 'SYNTHETIC test case', fields);
const cpu = (fields) => synthetic('cpu', 'SYNTHETIC test CPU', fields);
const board = (fields) => synthetic('board', 'SYNTHETIC test board', fields);
const ram = (fields) => synthetic('ram', 'SYNTHETIC test RAM', fields);

const clearance = (...entries) => pcCase({ gpuClearance: entries });
const text = (check) => `${check.explanation} ${check.evidence.join(' ')}`;
const statuses = (report) => report.checks.map((check) => check.status);

/** A synthetic build that passes all six rules; each test overrides the one part it is about. */
const build = (overrides = {}) => ({
  cpu: cpu({ socket: 'AM5' }),
  motherboard: board({ socket: 'AM5', memoryType: 'DDR5', formFactor: 'ATX', widthMm: 244 }),
  ram: ram({ memoryType: 'DDR5' }),
  pcCase: pcCase({ supportedFormFactors: ['ATX'], gpuClearance: [{ maxLengthMm: 330 }], supportedPsuFormFactors: ['ATX'] }),
  gpu: gpu({ lengthMm: 300, psuRequirement: { watts: 650, basis: 'recommended' } }),
  psu: psu({ wattageW: 750, formFactor: 'ATX' }),
  ...overrides,
});

/* ── R4: graphics card length against case clearance ── */

test('R4: shorter than the clearance passes, exactly the clearance passes, one millimetre over fails', () => {
  const limit = clearance({ maxLengthMm: 330 });
  for (const [lengthMm, status] of [[200, 'PASSED'], [329, 'PASSED'], [330, 'PASSED'], [331, 'FAILED'], [500, 'FAILED']]) {
    const check = checkGpuCase(gpu({ lengthMm }), limit);
    assert.equal(check.status, status, `${lengthMm} mm`);
    assert.equal(check.rule, 'gpu-case');
    assert(text(check).includes(`${lengthMm} mm`) && text(check).includes('330 mm'));
  }
});

test('R4: the most conservative documented limit decides a pass, whatever order the limits are listed in', () => {
  const roomy = { maxLengthMm: 365, condition: 'without a front radiator' };
  const tight = { maxLengthMm: 330, condition: 'with a front radiator' };
  for (const limit of [clearance(roomy, tight), clearance(tight, roomy)]) {
    const pass = checkGpuCase(gpu({ lengthMm: 330 }), limit);
    assert.equal(pass.status, 'PASSED');
    assert(pass.explanation.includes('with a front radiator') && pass.explanation.includes('most conservative'));
    // Between the two limits it depends on the configuration: not confirmed, and not claimed to be impossible.
    for (const lengthMm of [331, 365]) {
      const depends = checkGpuCase(gpu({ lengthMm }), limit);
      assert.equal(depends.status, 'UNVERIFIED', `${lengthMm} mm`);
      assert(depends.explanation.includes('330 mm (with a front radiator)') && depends.explanation.includes('365 mm (without a front radiator)'));
    }
    assert.equal(checkGpuCase(gpu({ lengthMm: 366 }), limit).status, 'FAILED');
    // Every documented limit and its condition is kept in the evidence.
    assert.equal(pass.evidence.length, 3);
    assert(pass.evidence.some((line) => line.includes('without a front radiator') && line.includes('365')));
  }
});

test('R4: a reduction the manufacturer does not quantify prevents a pass but not a failure', () => {
  const limit = clearance({ maxLengthMm: 360 }, { condition: 'with front fans fitted' });
  const short = checkGpuCase(gpu({ lengthMm: 200 }), limit);
  assert.equal(short.status, 'UNVERIFIED');
  assert(short.explanation.includes('gives no clearance figure') && short.explanation.includes('with front fans fitted'));
  assert(short.evidence.some((line) => line.includes('with front fans fitted') && line.includes('not documented')));
  assert.equal(checkGpuCase(gpu({ lengthMm: 361 }), limit).status, 'FAILED');
});

test('R4: missing length or clearance is UNVERIFIED and names what is missing', () => {
  const noLength = checkGpuCase(gpu({}), clearance({ maxLengthMm: 330 }));
  assert.equal(noLength.status, 'UNVERIFIED');
  assert(/length of SYNTHETIC test GPU/.test(noLength.explanation));
  for (const fields of [{}, { gpuClearance: [] }, { gpuClearance: [{ condition: 'with a radiator' }] }]) {
    const check = checkGpuCase(gpu({ lengthMm: 100 }), pcCase(fields));
    assert.equal(check.status, 'UNVERIFIED', JSON.stringify(fields));
    assert(/graphics card clearance of SYNTHETIC test case/.test(check.explanation));
  }
  const neither = checkGpuCase(gpu({}), pcCase({}));
  assert(/length of/.test(neither.explanation) && /clearance of/.test(neither.explanation));
});

/* ── R5: power supply wattage against the graphics card maker's recommendation ── */

test('R5: at or above the recommendation passes and one watt below fails, with no added margin', () => {
  const card = gpu({ psuRequirement: { watts: 650, basis: 'recommended' } });
  for (const [wattageW, status] of [[450, 'FAILED'], [649, 'FAILED'], [650, 'PASSED'], [651, 'PASSED'], [1000, 'PASSED']]) {
    const check = checkPsuGpu(psu({ wattageW }), card);
    assert.equal(check.status, status, `${wattageW} W`);
    assert.equal(check.rule, 'psu-gpu');
    assert(text(check).includes(`${wattageW} W`) && text(check).includes('650 W'));
  }
});

test('R5: missing wattage data is UNVERIFIED, and every result says it does not guarantee system power compatibility', () => {
  const noRating = checkPsuGpu(psu({}), gpu({ psuRequirement: { watts: 650, basis: 'recommended' } }));
  const noRecommendation = checkPsuGpu(psu({ wattageW: 1600 }), gpu({}));
  assert.equal(noRating.status, 'UNVERIFIED');
  assert(/rated wattage of SYNTHETIC test PSU/.test(noRating.explanation));
  assert.equal(noRecommendation.status, 'UNVERIFIED', 'a large supply is not assumed to be enough');
  assert(/power supply wattage stated for SYNTHETIC test GPU/.test(noRecommendation.explanation));
  const decided = [checkPsuGpu(psu({ wattageW: 750 }), gpu({ psuRequirement: { watts: 650, basis: 'recommended' } })), checkPsuGpu(psu({ wattageW: 450 }), gpu({ psuRequirement: { watts: 650, basis: 'recommended' } }))];
  for (const check of [noRating, noRecommendation, ...decided]) assert(check.explanation.endsWith(POWER_CAVEAT));
  assert(/does not guarantee/.test(POWER_CAVEAT));
});

/* ── R6: power supply form factor against the case ── */

test('R6: a listed form factor passes and an unlisted one fails', () => {
  for (const [formFactor, supported, status] of [
    ['ATX', ['ATX'], 'PASSED'],
    ['SFX', ['ATX', 'SFX'], 'PASSED'],
    ['SFX-L', ['SFX', 'SFX-L'], 'PASSED'],
    ['SFX', ['ATX'], 'FAILED'],
    ['ATX', ['SFX', 'SFX-L'], 'FAILED'],
    ['SFX-L', ['SFX'], 'FAILED'],
  ]) {
    const check = checkPsuCase(psu({ formFactor }), pcCase({ supportedPsuFormFactors: supported }));
    assert.equal(check.status, status, JSON.stringify([formFactor, supported]));
    assert.equal(check.rule, 'psu-case');
    assert(text(check).includes(formFactor) && text(check).includes(supported.join(', ')));
  }
});

test('R6: a missing form factor or supported list is UNVERIFIED', () => {
  assert.equal(checkPsuCase(psu({}), pcCase({ supportedPsuFormFactors: ['ATX'] })).status, 'UNVERIFIED');
  assert.equal(checkPsuCase(psu({ formFactor: 'ATX' }), pcCase({})).status, 'UNVERIFIED');
  assert.equal(checkPsuCase(psu({ formFactor: 'ATX' }), pcCase({ supportedPsuFormFactors: [] })).status, 'UNVERIFIED');
  // A case's motherboard form factors say nothing about its power supply.
  assert.equal(checkPsuCase(psu({ formFactor: 'ATX' }), pcCase({ supportedFormFactors: ['ATX'] })).status, 'UNVERIFIED');
});

test('R4: front radiator entries are set aside only when none is stated to be fitted', () => {
  const limit = clearance({ maxLengthMm: 360 }, { condition: 'with a front radiator fitted', frontRadiator: true });
  const card = gpu({ lengthMm: 300 });
  const unsaid = checkGpuCase(card, limit);
  assert.equal(unsaid.status, 'UNVERIFIED');
  assert(unsaid.explanation.includes('If no front radiator is fitted') && unsaid.evidence.includes('Front radiator: not stated'));
  const fitted = checkGpuCase(card, limit, true);
  assert.equal(fitted.status, 'UNVERIFIED');
  assert(!fitted.explanation.includes('If no front radiator') && fitted.evidence.includes('Front radiator: fitted (your selection)'));
  const none = checkGpuCase(card, limit, false);
  assert.equal(none.status, 'PASSED');
  assert(none.explanation.includes('no front radiator fitted') && none.evidence.includes('Front radiator: none (your selection)'));
  // Too long for the documented figure fails however the radiator question is answered.
  for (const radiator of [undefined, true, false]) assert.equal(checkGpuCase(gpu({ lengthMm: 361 }), limit, radiator).status, 'FAILED');
  // A documented radiator figure is applied when a radiator is fitted and ignored when none is.
  const documented = clearance({ maxLengthMm: 360 }, { maxLengthMm: 300, condition: 'with a front radiator fitted', frontRadiator: true });
  assert.equal(checkGpuCase(gpu({ lengthMm: 330 }), documented, true).status, 'UNVERIFIED');
  assert.equal(checkGpuCase(gpu({ lengthMm: 330 }), documented, false).status, 'PASSED');
  assert.equal(checkExtendedCompatibility(build({ pcCase: limit })).checks[3].status, 'UNVERIFIED');
  assert.equal(checkExtendedCompatibility(build({ pcCase: limit, frontRadiator: false })).checks[3].status, 'PASSED');
});

test('R5: a minimum or a requirement is worded as such, not as a recommendation', () => {
  for (const [basis, wording] of [['recommended', 'recommended for'], ['minimum', 'minimum stated for'], ['required', 'or greater required for']]) {
    const card = gpu({ psuRequirement: { watts: 650, basis, note: 'SYNTHETIC qualification.' } });
    for (const [wattageW, status] of [[650, 'PASSED'], [649, 'FAILED']]) {
      const check = checkPsuGpu(psu({ wattageW }), card);
      assert.equal(check.status, status);
      assert(check.explanation.includes(wording), `${basis}: ${check.explanation}`);
      assert.equal(check.explanation.includes('not a recommendation'), basis !== 'recommended');
      assert(check.evidence.some((line) => line.includes(`${basis} power supply wattage 650 W`)));
      assert(check.explanation.includes('SYNTHETIC qualification.') && check.evidence.includes('SYNTHETIC qualification.'));
    }
  }
});

/* ── Selections, evidence and the overall result ── */

test('R4–R6: a part that is not selected is UNVERIFIED with a "Select" explanation', () => {
  const cases = [
    [checkGpuCase, gpu({ lengthMm: 300 }), clearance({ maxLengthMm: 330 }), ['graphics card', 'case']],
    [checkPsuGpu, psu({ wattageW: 750 }), gpu({ psuRequirement: { watts: 650, basis: 'recommended' } }), ['power supply', 'graphics card']],
    [checkPsuCase, psu({ formFactor: 'ATX' }), pcCase({ supportedPsuFormFactors: ['ATX'] }), ['power supply', 'case']],
  ];
  for (const [rule, a, b, [first, second]] of cases) {
    for (const [args, missing] of [[[undefined, b], [first]], [[a, undefined], [second]], [[undefined, undefined], [first, second]]]) {
      const check = rule(...args);
      assert.equal(check.status, 'UNVERIFIED');
      assert.match(check.explanation, /^Select /);
      assert.deepEqual(check.evidence, missing.map((label) => `No ${label} selected`));
    }
  }
});

test('R4–R6: evidence names the manufacturer source when there is one', () => {
  // Still synthetic: the manufacturer source kind and example.test address exist only to exercise the wording.
  const sourced = (part) => ({ ...part, sources: [{ kind: 'manufacturer', url: 'https://example.test/synthetic', checked: '2026-01-01' }] });
  const parts = build();
  const checks = [checkGpuCase(sourced(parts.gpu), sourced(parts.pcCase)), checkPsuGpu(sourced(parts.psu), sourced(parts.gpu)), checkPsuCase(sourced(parts.psu), sourced(parts.pcCase))];
  for (const check of checks) for (const line of check.evidence) assert(line.endsWith('(SYNTHETIC source)'), line);
  for (const line of checkPsuCase(parts.psu, parts.pcCase).evidence) assert(line.endsWith('(demo data, not manufacturer-verified)'), line);
});

test('overall: all six passing gives ALL_CHECKS_PASSED, in rule order, without overclaiming', () => {
  const report = checkExtendedCompatibility(build());
  assert.deepEqual(report.checks.map((check) => check.rule), ['cpu-motherboard', 'ram-motherboard', 'motherboard-case', 'gpu-case', 'psu-gpu', 'psu-case']);
  assert.deepEqual(statuses(report), Array(6).fill('PASSED'));
  assert.equal(report.overall, 'ALL_CHECKS_PASSED');
  assert.equal(report.summary, 'All 6 checked rules passed. This does not confirm that the whole build is compatible.');
});

test('overall: each new rule can fail the build on its own', () => {
  for (const [overrides, failing] of [
    [{ gpu: gpu({ lengthMm: 331, psuRequirement: { watts: 650, basis: 'recommended' } }) }, 3],
    [{ psu: psu({ wattageW: 649, formFactor: 'ATX' }) }, 4],
    [{ psu: psu({ wattageW: 750, formFactor: 'SFX' }) }, 5],
  ]) {
    const report = checkExtendedCompatibility(build(overrides));
    assert.deepEqual(statuses(report), Array(6).fill('PASSED').map((status, i) => (i === failing ? 'FAILED' : status)));
    assert.equal(report.overall, 'FAILED');
    assert.equal(report.summary, '1 of 6 checked rules failed.');
  }
});

test('overall: an unselected graphics card or power supply leaves the result UNVERIFIED unless a rule failed', () => {
  const noGpu = checkExtendedCompatibility(build({ gpu: undefined }));
  assert.deepEqual(statuses(noGpu), ['PASSED', 'PASSED', 'PASSED', 'UNVERIFIED', 'UNVERIFIED', 'PASSED']);
  assert.equal(noGpu.overall, 'UNVERIFIED');
  const noPsu = checkExtendedCompatibility(build({ psu: undefined }));
  assert.deepEqual(statuses(noPsu), ['PASSED', 'PASSED', 'PASSED', 'PASSED', 'UNVERIFIED', 'UNVERIFIED']);
  assert.equal(noPsu.overall, 'UNVERIFIED');
  const neither = checkExtendedCompatibility(build({ gpu: undefined, psu: undefined }));
  assert.equal(neither.overall, 'UNVERIFIED');
  assert.equal(neither.summary, '3 of 6 checks could not be confirmed.');
  const failed = checkExtendedCompatibility(build({ gpu: undefined, psu: undefined, ram: ram({ memoryType: 'DDR4' }) }));
  assert.equal(failed.overall, 'FAILED');
  assert.equal(failed.summary, '1 of 6 checked rules failed; 3 could not be confirmed.');
  assert.deepEqual(statuses(checkExtendedCompatibility({})), Array(6).fill('UNVERIFIED'));
});

/* ── The original three rules and the real catalogue ── */

test('staging: checkCompatibility still runs exactly the original three rules and ignores graphics card and power supply', () => {
  const withExtras = checkCompatibility(build({ gpu: gpu({ lengthMm: 999, psuRequirement: { watts: 9999, basis: 'recommended' } }), psu: psu({ wattageW: 1, formFactor: 'SFX' }) }));
  assert.deepEqual(withExtras, checkCompatibility(build({ gpu: undefined, psu: undefined })));
  assert.deepEqual(withExtras.checks.map((check) => check.rule), ['cpu-motherboard', 'ram-motherboard', 'motherboard-case']);
  assert.equal(withExtras.summary, 'All 3 checked rules passed. This does not confirm that the whole build is compatible.');
});

test('regression: on the real catalogue the first three of the six checks are the original report, unchanged', () => {
  for (const c of [undefined, ...CPUS]) for (const m of [undefined, ...MOTHERBOARDS]) for (const r of [undefined, ...RAM_KITS]) for (const k of [undefined, ...CASES]) {
    const selection = { cpu: c, motherboard: m, ram: r, pcCase: k };
    const extended = checkExtendedCompatibility(selection);
    assert.deepEqual(extended.checks.slice(0, 3), checkCompatibility(selection).checks);
    assert.notEqual(extended.overall, 'ALL_CHECKS_PASSED', 'nothing passes six rules without a graphics card and power supply');
  }
});

test('data integrity: graphics card, power supply and case entries are real, sourced and positive where stated', () => {
  const all = [...CPUS, ...MOTHERBOARDS, ...RAM_KITS, ...CASES, ...GPUS, ...PSUS];
  assert.equal(new Set(all.map((part) => part.id)).size, all.length, 'ids are unique across all six categories');
  for (const part of all) {
    assert(!part.id.startsWith('synthetic') && part.brand !== BRAND && !/synthetic/i.test(part.model), `${part.id}: no test fixture in the catalogue`);
  }
  const positive = (value) => value === undefined || (Number.isFinite(value) && value > 0);
  for (const part of [...GPUS, ...PSUS]) {
    assert(part.sources.length > 0 && part.sources.every((source) => source.kind === 'manufacturer' && source.url.startsWith('https://')), `${part.id} has manufacturer sources`);
  }
  for (const part of GPUS) {
    assert(positive(part.lengthMm) && positive(part.psuRequirement?.watts), part.id);
    if (part.psuRequirement) assert(['recommended', 'minimum', 'required'].includes(part.psuRequirement.basis), part.id);
  }
  for (const part of PSUS) assert(positive(part.wattageW), part.id);
  for (const part of CASES) for (const entry of part.gpuClearance ?? []) {
    assert(positive(entry.maxLengthMm), part.id);
    assert(entry.maxLengthMm !== undefined || entry.condition, `${part.id}: a limit without a figure states its condition`);
  }
});
