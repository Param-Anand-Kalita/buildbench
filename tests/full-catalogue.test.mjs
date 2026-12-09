import test from 'node:test';
import assert from 'node:assert/strict';
import { CPUS, MOTHERBOARDS, RAM_KITS, CASES, GPUS, PSUS } from '../lib/compatibility-catalogue.ts';
import { checkCpuMotherboard, checkExtendedCompatibility, checkGpuCase, checkMotherboardCase, checkPsuCase, checkRamMotherboard } from '../lib/compatibility.ts';

const byId = (list, id) => { const found = list.find((item) => item.id === id); assert(found, `catalogue has ${id}`); return found; };
const letters = (checks) => checks.map((check) => check.status[0]).join('');
const ALL = [...CPUS, ...MOTHERBOARDS, ...RAM_KITS, ...CASES, ...GPUS, ...PSUS];

/* The facts read from the manufacturers on 2026-12-08, repeated so that an accidental edit to the data is caught. */
const NEW_CPUS = {
  'amd-ryzen-5-5600': 'AM4', 'amd-ryzen-5-5600g': 'AM4', 'amd-ryzen-5-7500f': 'AM5', 'amd-ryzen-5-9600x': 'AM5',
  'intel-core-i3-12100f': 'LGA1700', 'intel-core-i5-12400f': 'LGA1700', 'intel-core-ultra-5-225f': 'LGA1851',
};
const NEW_BOARDS = {
  // id: [socket, memory, form factor, width mm]
  'asus-prime-b550m-k-argb': ['AM4', 'DDR4', 'Micro-ATX', 221],
  'asus-prime-b650m-a-wifi-ii': ['AM5', 'DDR5', 'Micro-ATX', 244],
  'asus-prime-h610m-cs-d4': ['LGA1700', 'DDR4', 'Micro-ATX', 193],
  'asus-prime-b760m-k': ['LGA1700', 'DDR5', 'Micro-ATX', 211],
  'asus-prime-b860m-k-csm': ['LGA1851', 'DDR5', 'Micro-ATX', 222],
};
const NEW_RAM = {
  'kingston-kf432c16bb-8': 'DDR4', 'crucial-ct8g4dfra32a': 'DDR4', 'kingston-kf556c40bb-16': 'DDR5',
  'gskill-f4-3200c16s-16gvk': 'DDR4', 'gskill-f5-6000j3038f16gx2-fx5': 'DDR5', 'crucial-ct16g56c46u5': 'DDR5',
};
const NEW_CASES = {
  // id: [board form factors, card limits as "mm" or "mm*" (front radiator only), power supply form factors]
  'corsair-3000d-airflow': [['ATX', 'Micro-ATX', 'Mini-ITX'], ['360', '?*'], ['ATX']],
  'cooler-master-masterbox-nr200p': [['Mini-ITX'], ['330'], ['SFX', 'SFX-L']],
  'fractal-design-terra': [['Mini-ITX'], ['322', '200'], ['SFX', 'SFX-L']],
  'fractal-design-north': [['ATX', 'Micro-ATX', 'Mini-ITX'], ['355', '300*'], ['ATX']],
  'nzxt-h3-flow-2025': [['Micro-ATX', 'Mini-ITX'], ['377', '352', '314*'], ['ATX']],
  'fractal-design-pop-mini-air': [['Micro-ATX', 'Mini-ITX'], ['365', '310*'], ['ATX']],
  'fractal-design-node-304': [['Mini-ITX'], ['170', '310'], ['ATX']],
};
const HOSTS = {
  AMD: ['amd.com'], Intel: ['intel.com'], ASUS: ['asus.com', 'rog.asus.com'], Kingston: ['kingston.com'], 'G.Skill': ['gskill.com'], Crucial: ['crucial.com'],
  Corsair: ['corsair.com'], 'Cooler Master': ['coolermaster.com'], 'Fractal Design': ['fractal-design.com', 'assets.fractal-design.com'], NZXT: ['nzxt.com', 'support.nzxt.com', 'cdn-g.nzxt.com'],
};
const newParts = [...CPUS, ...MOTHERBOARDS, ...RAM_KITS, ...CASES].filter((part) => part.id in { ...NEW_CPUS, ...NEW_BOARDS, ...NEW_RAM, ...NEW_CASES });

test('catalogue: exactly 60 real products, ten in each of six categories, none listed twice', () => {
  assert.deepEqual([CPUS, MOTHERBOARDS, RAM_KITS, CASES, GPUS, PSUS].map((list) => list.length), [10, 10, 10, 10, 10, 10]);
  assert.equal(new Set(ALL.map((part) => part.id)).size, 60);
  assert.equal(new Set(ALL.map((part) => `${part.brand} ${part.model}`.toLowerCase())).size, 60);
  assert(ALL.every((part) => part.sources.every((source) => source.kind === 'manufacturer')));
});

test('catalogue: the 25 added products have the specifications that were read', () => {
  assert.equal(newParts.length, 25);
  assert.deepEqual(Object.fromEntries(CPUS.slice(3).map((p) => [p.id, p.socket])), NEW_CPUS);
  assert.deepEqual(Object.fromEntries(MOTHERBOARDS.slice(5).map((p) => [p.id, [p.socket, p.memoryType, p.formFactor, p.widthMm]])), NEW_BOARDS);
  assert.deepEqual(Object.fromEntries(RAM_KITS.slice(4).map((p) => [p.id, p.memoryType])), NEW_RAM);
  assert.deepEqual(Object.fromEntries(CASES.slice(3).map((p) => [p.id, [
    p.supportedFormFactors,
    p.gpuClearance.map((entry) => `${entry.maxLengthMm ?? '?'}${entry.frontRadiator ? '*' : ''}`),
    p.supportedPsuFormFactors,
  ]])), NEW_CASES);
});

test('catalogue: added products cite their maker\'s own pages, dated, and the notes quote what was used', () => {
  for (const part of newParts) {
    for (const source of part.sources) {
      const url = new URL(source.url);
      assert.equal(url.protocol, 'https:');
      assert(HOSTS[part.brand].includes(url.hostname.replace(/^www\./, '')), `${part.id}: ${url.hostname}`);
      assert.equal(source.checked, '2026-12-08');
    }
    assert.equal(new Set(part.sources.map((source) => source.url)).size, part.sources.length);
    const notes = part.sources.map((source) => source.note).join(' ');
    for (const fact of [part.socket, part.memoryType, part.widthMm]) if (fact !== undefined) assert(notes.includes(String(fact)), `${part.id}: ${fact}`);
    for (const entry of part.gpuClearance ?? []) {
      if (entry.maxLengthMm !== undefined) assert(notes.includes(String(entry.maxLengthMm)), `${part.id}: ${entry.maxLengthMm}`);
      else assert(entry.condition && part.gpuClearanceNote, `${part.id}: an unstated limit says why`);
    }
  }
});

test('catalogue: platforms, memory and sizes are varied, and no part is a dead end for the board rules', () => {
  const kinds = (list, field) => [...new Set(list.map((part) => part[field]))].sort((a, b) => a.localeCompare(b));
  assert.deepEqual(kinds(CPUS, 'socket'), ['AM4', 'AM5', 'LGA1700', 'LGA1851']);
  assert.deepEqual(kinds(MOTHERBOARDS, 'socket'), ['AM4', 'AM5', 'LGA1700', 'LGA1851']);
  assert.deepEqual(kinds(MOTHERBOARDS, 'formFactor'), ['ATX', 'E-ATX', 'Micro-ATX', 'Mini-ITX']);
  assert.deepEqual(kinds(RAM_KITS, 'memoryType'), ['DDR4', 'DDR5']);
  const both = (list, passes) => list.some(passes) && list.some((item) => !passes(item));
  for (const cpu of CPUS) assert(both(MOTHERBOARDS, (board) => checkCpuMotherboard(cpu, board).status === 'PASSED'), cpu.id);
  for (const ram of RAM_KITS) assert(both(MOTHERBOARDS, (board) => checkRamMotherboard(ram, board).status === 'PASSED'), ram.id);
  for (const board of MOTHERBOARDS) {
    assert(CPUS.some((cpu) => checkCpuMotherboard(cpu, board).status === 'PASSED'), `${board.id} has a CPU`);
    assert(RAM_KITS.some((ram) => checkRamMotherboard(ram, board).status === 'PASSED'), `${board.id} has memory`);
    assert(CASES.some((pcCase) => checkMotherboardCase(board, pcCase).status === 'PASSED'), `${board.id} has a case`);
  }
});

// P = PASSED, F = FAILED, U = UNVERIFIED. Cards in catalogue order, lengths:
// 201, 228, 240, 315, 304, 320, 330.8, 348, 357.6, 370.3 mm.
const R4_NO_RADIATOR = {
  'corsair-3000d-airflow': 'PPPPPPPPPF',
  'cooler-master-masterbox-nr200p': 'PPPPPPFFFF',
  'fractal-design-terra': 'UUUUUUFFFF',
  'fractal-design-north': 'PPPPPPPPFF',
  'nzxt-h3-flow-2025': 'PPPPPPPPUU',
  'fractal-design-pop-mini-air': 'PPPPPPPPPF',
  'fractal-design-node-304': 'UUUFUFFFFF',
};
const R4_RADIATOR = {
  'corsair-3000d-airflow': 'UUUUUUUUUF',
  'cooler-master-masterbox-nr200p': 'PPPPPPFFFF',
  'fractal-design-terra': 'UUUUUUFFFF',
  'fractal-design-north': 'PPPUUUUUFF',
  'nzxt-h3-flow-2025': 'PPPUPUUUUU',
  'fractal-design-pop-mini-air': 'PPPUPUUUUF',
  'fractal-design-node-304': 'UUUFUFFFFF',
};

test('added cases, R4 with no front radiator: other unresolved conditions stay UNVERIFIED', () => {
  for (const [id, expected] of Object.entries(R4_NO_RADIATOR)) assert.equal(letters(GPUS.map((gpu) => checkGpuCase(gpu, byId(CASES, id), false))), expected, id);
});

test('added cases, R4 with a front radiator fitted or not stated: only a documented figure can pass', () => {
  for (const [id, expected] of Object.entries(R4_RADIATOR)) for (const radiator of [true, undefined]) {
    assert.equal(letters(GPUS.map((gpu) => checkGpuCase(gpu, byId(CASES, id), radiator))), expected, `${id} ${radiator}`);
  }
});

test('added cases, R3 and R6: board sizes and power supply form factors', () => {
  for (const [id, [boards, , supplies]] of Object.entries(NEW_CASES)) {
    const pcCase = byId(CASES, id);
    for (const board of MOTHERBOARDS) assert.equal(checkMotherboardCase(board, pcCase).status, boards.includes(board.formFactor) ? 'PASSED' : 'FAILED', `${board.id} in ${id}`);
    for (const psu of PSUS) assert.equal(checkPsuCase(psu, pcCase).status, supplies.includes(psu.formFactor) ? 'PASSED' : 'FAILED', `${psu.id} in ${id}`);
  }
});

test('added products: complete six-part builds give the documented results', () => {
  const builds = [
    // [cpu, board, ram, case, card, supply, six statuses]
    ['amd-ryzen-5-5600', 'asus-prime-b550m-k-argb', 'kingston-kf432c16bb-8', 'nzxt-h3-flow-2025', 'asus-dual-rtx5060-o8g', 'corsair-cx650', 'PPPPPP'],
    ['intel-core-i3-12100f', 'asus-prime-h610m-cs-d4', 'crucial-ct8g4dfra32a', 'fractal-design-pop-mini-air', 'asus-dual-rtx3050-o6g', 'corsair-cv450', 'PPPPPP'],
    ['intel-core-ultra-5-225f', 'asus-prime-b860m-k-csm', 'kingston-kf556c40bb-16', 'corsair-3000d-airflow', 'asus-prime-rtx5070-o12g', 'corsair-rm750e', 'PPPPPP'],
    ['amd-ryzen-5-7500f', 'asus-rog-strix-b650e-i-gaming-wifi', 'gskill-f5-6000j3038f16gx2-fx5', 'cooler-master-masterbox-nr200p', 'asus-prime-rtx5070-o12g', 'corsair-sf750', 'PPPPPP'],
    ['amd-ryzen-5-9600x', 'asus-prime-b650m-a-wifi-ii', 'crucial-ct16g56c46u5', 'fractal-design-north', 'asus-rog-astral-rtx5090-o32g', 'corsair-rm1000x', 'PPPFPP'],
    ['intel-core-ultra-5-225f', 'asus-prime-b760m-k', 'kingston-kf556c40bb-16', 'corsair-3000d-airflow', 'asus-prime-rtx5070-o12g', 'corsair-rm750e', 'FPPPPP'],
    ['amd-ryzen-5-5600g', 'asus-prime-b550m-k-argb', 'gskill-f4-3200c16s-16gvk', 'fractal-design-terra', 'asus-dual-rtx3050-o6g', 'corsair-cv450', 'PPFUPF'],
    ['intel-core-i5-12400f', 'asus-prime-b760m-k', 'kingston-kf432c16bb-8', 'nzxt-h3-flow-2025', 'asus-rog-matrix-rtx5090-30th', 'nzxt-c1200-gold-atx31', 'PFPUPP'],
  ];
  for (const [cpu, board, ram, pcCase, gpu, psu, expected] of builds) {
    const report = checkExtendedCompatibility({
      cpu: byId(CPUS, cpu), motherboard: byId(MOTHERBOARDS, board), ram: byId(RAM_KITS, ram),
      pcCase: byId(CASES, pcCase), gpu: byId(GPUS, gpu), psu: byId(PSUS, psu), frontRadiator: false,
    });
    assert.equal(letters(report.checks), expected, JSON.stringify([board, pcCase, gpu]));
  }
});
