import test from 'node:test';
import assert from 'node:assert/strict';
import { CPUS, MOTHERBOARDS, RAM_KITS, CASES, GPUS, PSUS } from '../lib/compatibility-catalogue.ts';
import { checkExtendedCompatibility, checkGpuCase, checkPsuCase, checkPsuGpu } from '../lib/compatibility.ts';

const byId = (list, id) => { const found = list.find((item) => item.id === id); assert(found, `catalogue has ${id}`); return found; };
const statuses = (report) => report.checks.map((check) => check.status);
/** The three cases that existed when these graphics cards and power supplies were added. */
const FIRST_CASES = ['nzxt-h5-flow-2024', 'cooler-master-masterbox-q300l', 'fractal-design-define-7'].map((id) => byId(CASES, id));

/* The figures read from the manufacturers on 2026-12-08, repeated here so that an accidental edit to the data is caught. */
const GPU_SPECS = {
  // id: [length mm, stated PSU W, the maker's wording]
  'asus-dual-rtx3050-o6g': [201, 450, 'recommended'],
  'asus-dual-rtx5060-o8g': [228, 550, 'recommended'],
  'sapphire-pulse-rx-9060-xt-oc-16gb': [240, 450, 'minimum'],
  'sparkle-arc-b580-titan-oc': [315, 600, 'required'],
  'asus-prime-rtx5070-o12g': [304, 750, 'recommended'],
  'sapphire-pulse-rx-9070-xt': [320, 750, 'minimum'],
  'sapphire-nitro-plus-rx-9070-xt': [330.8, 850, 'minimum'],
  'asus-tuf-rtx5080-o16g': [348, 850, 'recommended'],
  'asus-rog-astral-rtx5090-o32g': [357.6, 1000, 'recommended'],
  'asus-rog-matrix-rtx5090-30th': [370.3, 1200, 'recommended'],
};
const PSU_SPECS = {
  // id: [rated W, form factor]
  'corsair-cv450': [450, 'ATX'],
  'cooler-master-mwe-bronze-550-v3': [550, 'ATX'],
  'corsair-cx650': [650, 'ATX'],
  'corsair-rm750e': [750, 'ATX'],
  'corsair-sf750': [750, 'SFX'],
  'seasonic-focus-gx-850-atx31': [850, 'ATX'],
  'cooler-master-v850-sfx-gold': [850, 'SFX'],
  'asus-rog-loki-sfx-l-1000w-platinum': [1000, 'SFX-L'],
  'corsair-rm1000x': [1000, 'ATX'],
  'nzxt-c1200-gold-atx31': [1200, 'ATX'],
};
const HOSTS = {
  ASUS: ['asus.com', 'rog.asus.com'],
  Sapphire: ['sapphiretech.com'],
  Sparkle: ['sparkle.com.tw'],
  Corsair: ['corsair.com'],
  'Cooler Master': ['coolermaster.com'],
  Seasonic: ['seasonic.com'],
  NZXT: ['nzxt.com', 'support.nzxt.com', 'cdn-g.nzxt.com'],
  'Fractal Design': ['fractal-design.com', 'support.fractal-design.com', 'assets.fractal-design.com'],
};

test('catalogue: ten graphics cards and ten power supplies, and the 15 earlier products are still first in their lists', () => {
  assert.deepEqual([GPUS.length, PSUS.length], [10, 10]);
  assert.deepEqual([...CPUS.slice(0, 3), ...MOTHERBOARDS.slice(0, 5), ...RAM_KITS.slice(0, 4), ...CASES.slice(0, 3)].map((part) => part.id), [
    'amd-ryzen-5-7600', 'amd-ryzen-5-5600x', 'intel-core-i5-13400f',
    'asus-rog-strix-b650-a-gaming-wifi', 'asus-rog-strix-b650e-i-gaming-wifi', 'asus-rog-maximus-z790-extreme', 'msi-mag-b550-tomahawk', 'msi-pro-b760m-a-wifi-ddr4',
    'corsair-cmk16gx4m2b3200c16', 'corsair-cmk32gx5m2b6000c30', 'corsair-cmk16gx4m1e3200c16', 'corsair-cmk16gx5m1e6000z36',
    'nzxt-h5-flow-2024', 'cooler-master-masterbox-q300l', 'fractal-design-define-7',
  ]);
});

test('catalogue: every graphics card and power supply has the specifications that were read', () => {
  assert.deepEqual(Object.fromEntries(GPUS.map((part) => [part.id, [part.lengthMm, part.psuRequirement.watts, part.psuRequirement.basis]])), GPU_SPECS);
  assert.deepEqual(Object.fromEntries(PSUS.map((part) => [part.id, [part.wattageW, part.formFactor]])), PSU_SPECS);
});

test('catalogue: sources are the maker\'s own pages, dated, and their notes quote the figures used', () => {
  for (const part of [...GPUS, ...PSUS, ...CASES]) {
    const urls = part.sources.map((source) => source.url);
    assert.equal(new Set(urls).size, urls.length, `${part.id}: each source listed once`);
    for (const source of part.sources) {
      assert.equal(source.kind, 'manufacturer', part.id);
      const url = new URL(source.url);
      assert.equal(url.protocol, 'https:');
      assert(HOSTS[part.brand].includes(url.hostname.replace(/^www\./, '')), `${part.id}: ${url.hostname} belongs to ${part.brand}`);
      assert(!Number.isNaN(Date.parse(source.checked)) && source.note.length > 0, `${part.id} has a date and a note`);
    }
  }
  const noteOf = (part) => part.sources.map((source) => source.note).join(' ');
  for (const part of GPUS) {
    assert(noteOf(part).includes(String(part.lengthMm)) && noteOf(part).includes(String(part.psuRequirement.watts)), part.id);
    assert(part.sources.every((source) => source.checked === '2026-12-08'));
  }
  for (const part of PSUS) {
    assert(noteOf(part).includes(String(part.wattageW)) && noteOf(part).includes(part.formFactor), part.id);
    assert(part.sources.every((source) => source.checked === '2026-12-08'));
  }
  for (const part of CASES) for (const entry of part.gpuClearance) if (entry.maxLengthMm !== undefined) assert(noteOf(part).includes(String(entry.maxLengthMm)), `${part.id} ${entry.maxLengthMm}`);
});

test('catalogue: the three cases record graphics card clearance, its conditions and ATX power supplies', () => {
  const radiator = { condition: 'with a front radiator fitted', frontRadiator: true };
  assert.deepEqual(byId(CASES, 'nzxt-h5-flow-2024').gpuClearance, [{ maxLengthMm: 410 }, radiator]);
  assert.deepEqual(byId(CASES, 'cooler-master-masterbox-q300l').gpuClearance, [{ maxLengthMm: 360 }, radiator]);
  assert.deepEqual(byId(CASES, 'fractal-design-define-7').gpuClearance, [
    { maxLengthMm: 290, condition: 'Storage Layout' },
    { maxLengthMm: 445, condition: 'Open Layout with a front fan' },
    { maxLengthMm: 470, condition: 'Open Layout' },
    radiator,
  ]);
  // Conflicting documents are recorded, with the lower figure the one in use.
  assert.match(byId(CASES, 'nzxt-h5-flow-2024').gpuClearanceNote, /425 mm.*410 mm/);
  assert.match(byId(CASES, 'fractal-design-define-7').gpuClearanceNote, /315, 467 and 491 mm.*290, 445 and 470 mm/);
  for (const part of FIRST_CASES) assert.deepEqual(part.supportedPsuFormFactors, ['ATX'], part.id);
});

test('real products, R4: every graphics card against every case with no front radiator', () => {
  // P = PASSED, F = FAILED, U = UNVERIFIED; columns are H5 Flow, Q300L, Define 7.
  const expected = {
    'asus-dual-rtx3050-o6g': 'PPP',
    'asus-dual-rtx5060-o8g': 'PPP',
    'sapphire-pulse-rx-9060-xt-oc-16gb': 'PPP',
    'sparkle-arc-b580-titan-oc': 'PPU',
    'asus-prime-rtx5070-o12g': 'PPU',
    'sapphire-pulse-rx-9070-xt': 'PPU',
    'sapphire-nitro-plus-rx-9070-xt': 'PPU',
    'asus-tuf-rtx5080-o16g': 'PPU',
    'asus-rog-astral-rtx5090-o32g': 'PPU',
    'asus-rog-matrix-rtx5090-30th': 'PFU',
  };
  const cases = ['nzxt-h5-flow-2024', 'cooler-master-masterbox-q300l', 'fractal-design-define-7'].map((id) => byId(CASES, id));
  for (const card of GPUS) assert.equal(cases.map((pcCase) => checkGpuCase(card, pcCase, false).status[0]).join(''), expected[card.id], card.id);
});

test('real products, R4: with a front radiator fitted or not stated, nothing passes', () => {
  for (const card of GPUS) for (const pcCase of FIRST_CASES) for (const radiator of [undefined, true]) {
    const tooLong = card.lengthMm > Math.max(...pcCase.gpuClearance.flatMap((entry) => entry.maxLengthMm ?? []));
    assert.equal(checkGpuCase(card, pcCase, radiator).status, tooLong ? 'FAILED' : 'UNVERIFIED', `${card.id} in ${pcCase.id}`);
  }
});

test('real products, R5: the smallest catalogued supply that passes each graphics card', () => {
  const smallest = {
    'asus-dual-rtx3050-o6g': 450,
    'asus-dual-rtx5060-o8g': 550,
    'sapphire-pulse-rx-9060-xt-oc-16gb': 450,
    'sparkle-arc-b580-titan-oc': 650,
    'asus-prime-rtx5070-o12g': 750,
    'sapphire-pulse-rx-9070-xt': 750,
    'sapphire-nitro-plus-rx-9070-xt': 850,
    'asus-tuf-rtx5080-o16g': 850,
    'asus-rog-astral-rtx5090-o32g': 1000,
    'asus-rog-matrix-rtx5090-30th': 1200,
  };
  for (const card of GPUS) {
    const passing = PSUS.filter((supply) => checkPsuGpu(supply, card).status === 'PASSED').map((supply) => supply.wattageW);
    assert.equal(Math.min(...passing), smallest[card.id], card.id);
    for (const supply of PSUS) assert.equal(checkPsuGpu(supply, card).status, supply.wattageW >= smallest[card.id] ? 'PASSED' : 'FAILED', `${supply.id} with ${card.id}`);
  }
});

test('real products, R6: ATX supplies pass all three cases; SFX and SFX-L supplies fail them', () => {
  const nonAtx = ['corsair-sf750', 'cooler-master-v850-sfx-gold', 'asus-rog-loki-sfx-l-1000w-platinum'];
  for (const supply of PSUS) for (const pcCase of FIRST_CASES) {
    assert.equal(checkPsuCase(supply, pcCase).status, nonAtx.includes(supply.id) ? 'FAILED' : 'PASSED', `${supply.id} in ${pcCase.id}`);
  }
});

test('real products: complete six-part builds give the documented results', () => {
  const am5 = ['amd-ryzen-5-7600', 'asus-rog-strix-b650-a-gaming-wifi', 'corsair-cmk32gx5m2b6000c30'];
  const am4 = ['amd-ryzen-5-5600x', 'msi-mag-b550-tomahawk', 'corsair-cmk16gx4m2b3200c16'];
  const intel = ['intel-core-i5-13400f', 'msi-pro-b760m-a-wifi-ddr4', 'corsair-cmk16gx4m2b3200c16'];
  const builds = [
    // [core, case, graphics card, power supply, six statuses, overall]
    [am5, 'nzxt-h5-flow-2024', 'asus-prime-rtx5070-o12g', 'corsair-rm750e', 'PPPPPP', 'ALL_CHECKS_PASSED'],
    [intel, 'cooler-master-masterbox-q300l', 'asus-dual-rtx5060-o8g', 'cooler-master-mwe-bronze-550-v3', 'PPPPPP', 'ALL_CHECKS_PASSED'],
    [am4, 'fractal-design-define-7', 'sapphire-pulse-rx-9060-xt-oc-16gb', 'corsair-cv450', 'PPPPPP', 'ALL_CHECKS_PASSED'],
    [intel, 'cooler-master-masterbox-q300l', 'asus-rog-matrix-rtx5090-30th', 'nzxt-c1200-gold-atx31', 'PPPFPP', 'FAILED'],
    [am5, 'nzxt-h5-flow-2024', 'asus-tuf-rtx5080-o16g', 'corsair-cv450', 'PPPPFP', 'FAILED'],
    [am5, 'nzxt-h5-flow-2024', 'asus-prime-rtx5070-o12g', 'corsair-sf750', 'PPPPPF', 'FAILED'],
    [am4, 'fractal-design-define-7', 'asus-tuf-rtx5080-o16g', 'corsair-rm1000x', 'PPPUPP', 'UNVERIFIED'],
  ];
  for (const [[cpu, board, ram], pcCase, gpu, psu, expected, overall] of builds) {
    const report = checkExtendedCompatibility({
      cpu: byId(CPUS, cpu), motherboard: byId(MOTHERBOARDS, board), ram: byId(RAM_KITS, ram),
      pcCase: byId(CASES, pcCase), gpu: byId(GPUS, gpu), psu: byId(PSUS, psu), frontRadiator: false,
    });
    assert.equal(statuses(report).map((status) => status[0]).join(''), expected, JSON.stringify([pcCase, gpu, psu]));
    assert.equal(report.overall, overall);
  }
});
