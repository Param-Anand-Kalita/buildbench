// Rule-based PC compatibility checker: six independent, pure rules and a reducer.
// checkExtendedCompatibility runs all six; the checker screen uses it, and the planner runs the same six rule functions.
// checkCompatibility runs only the first three (CPU, board, RAM, case) and is kept for the tests of those rules.
// No React, Three.js or '@/' imports so the Node test runner can load this file directly.
import type { Cpu, FormFactor, Gpu, GpuClearance, Motherboard, PcCase, Psu, RamKit, Source } from './compatibility-catalogue';

export type CheckStatus = 'PASSED' | 'FAILED' | 'UNVERIFIED';
export type RuleId = 'cpu-motherboard' | 'ram-motherboard' | 'motherboard-case' | 'gpu-case' | 'psu-gpu' | 'psu-case';
export type CheckResult = {
  rule: RuleId;
  title: string;
  status: CheckStatus;
  explanation: string; // why this status was given
  evidence: string[]; // the specific facts used, each with its source
};
export type OverallStatus = 'ALL_CHECKS_PASSED' | 'FAILED' | 'UNVERIFIED';
export type CompatibilityReport = { overall: OverallStatus; summary: string; checks: CheckResult[] };
export type Selection = { cpu?: Cpu; motherboard?: Motherboard; ram?: RamKit; pcCase?: PcCase };
/** `frontRadiator`: true if one is fitted, false if none is, undefined if not stated. */
export type ExtendedSelection = Selection & { gpu?: Gpu; psu?: Psu; frontRadiator?: boolean };

/** Form factors with no single standard width: a case listing one of these does not by itself prove a given board fits. */
export const VARIABLE_WIDTH_FORM_FACTORS: FormFactor[] = ['E-ATX'];

type Product = { brand: string; model: string; sources: Source[] };

const nameOf = (product: Product) => (product.model.startsWith(product.brand) ? product.model : `${product.brand} ${product.model}`);

function sourceOf(product: Product): string {
  return product.sources.some((source) => source.kind === 'manufacturer') ? `${product.brand} source` : 'demo data, not manufacturer-verified';
}

const fact = (product: Product, label: string, value: string | number | undefined, unit = '') =>
  value === undefined ? `${nameOf(product)}: ${label} not documented` : `${nameOf(product)}: ${label} ${value}${unit} (${sourceOf(product)})`;

const result = (rule: RuleId, title: string, status: CheckStatus, explanation: string, evidence: string[]): CheckResult => ({ rule, title, status, explanation, evidence });

function notSelected(rule: RuleId, title: string, needs: string, parts: [string, unknown][]): CheckResult {
  const missing = parts.filter(([, value]) => !value).map(([label]) => label);
  return result(rule, title, 'UNVERIFIED', `Select ${needs} to run this check.`, missing.map((label) => `No ${label} selected`));
}

const CPU_TITLE = 'CPU – motherboard socket';
export function checkCpuMotherboard(cpu?: Cpu, board?: Motherboard): CheckResult {
  if (!cpu || !board) return notSelected('cpu-motherboard', CPU_TITLE, 'a CPU and a motherboard', [['CPU', cpu], ['motherboard', board]]);
  const evidence = [fact(cpu, 'socket', cpu.socket), fact(board, 'socket', board.socket)];
  if (cpu.socket === undefined || board.socket === undefined) {
    const missing = [cpu.socket === undefined && `socket of ${nameOf(cpu)}`, board.socket === undefined && `socket of ${nameOf(board)}`].filter(Boolean);
    return result('cpu-motherboard', CPU_TITLE, 'UNVERIFIED', `The ${missing.join(' and the ')} is not documented in the catalogue, so this cannot be confirmed.`, evidence);
  }
  if (cpu.socket !== board.socket) {
    return result('cpu-motherboard', CPU_TITLE, 'FAILED', `${nameOf(cpu)} uses socket ${cpu.socket}, but ${nameOf(board)} has a ${board.socket} socket. The CPU will not fit.`, evidence);
  }
  return result('cpu-motherboard', CPU_TITLE, 'PASSED', `Both the CPU and the motherboard use socket ${cpu.socket}.`, evidence);
}

const RAM_TITLE = 'RAM – motherboard memory type';
export function checkRamMotherboard(ram?: RamKit, board?: Motherboard): CheckResult {
  if (!ram || !board) return notSelected('ram-motherboard', RAM_TITLE, 'a RAM kit and a motherboard', [['RAM kit', ram], ['motherboard', board]]);
  const evidence = [fact(ram, 'memory type', ram.memoryType), fact(board, 'memory type', board.memoryType)];
  if (ram.memoryType === undefined || board.memoryType === undefined) {
    const missing = [ram.memoryType === undefined && `memory type of ${nameOf(ram)}`, board.memoryType === undefined && `memory type of ${nameOf(board)}`].filter(Boolean);
    return result('ram-motherboard', RAM_TITLE, 'UNVERIFIED', `The ${missing.join(' and the ')} is not documented in the catalogue, so this cannot be confirmed.`, evidence);
  }
  if (ram.memoryType !== board.memoryType) {
    return result('ram-motherboard', RAM_TITLE, 'FAILED', `${nameOf(ram)} is ${ram.memoryType} memory, but ${nameOf(board)} has ${board.memoryType} memory slots. The module will not fit.`, evidence);
  }
  return result('ram-motherboard', RAM_TITLE, 'PASSED', `Both the RAM kit and the motherboard use ${ram.memoryType}.`, evidence);
}

const CASE_TITLE = 'Motherboard – case fit';
export function checkMotherboardCase(board?: Motherboard, pcCase?: PcCase): CheckResult {
  if (!board || !pcCase) return notSelected('motherboard-case', CASE_TITLE, 'a motherboard and a case', [['motherboard', board], ['case', pcCase]]);
  const supported = pcCase.supportedFormFactors;
  const hasList = supported !== undefined && supported.length > 0;
  const formFactor = board.formFactor;
  const formEvidence = [fact(board, 'form factor', formFactor), fact(pcCase, 'supports', hasList ? supported.join(', ') : undefined)];
  const fail = (explanation: string, evidence: string[]) => result('motherboard-case', CASE_TITLE, 'FAILED', explanation, evidence);
  const unverified = (explanation: string, evidence: string[]) => result('motherboard-case', CASE_TITLE, 'UNVERIFIED', explanation, evidence);
  const pass = (explanation: string, evidence: string[]) => result('motherboard-case', CASE_TITLE, 'PASSED', explanation, evidence);

  // Step 2: the form factor and the case's supported list are always required.
  if (formFactor === undefined || !hasList) {
    const missing = [formFactor === undefined && `form factor of ${nameOf(board)}`, !hasList && `supported form factors of ${nameOf(pcCase)}`].filter(Boolean);
    return unverified(`The ${missing.join(' and the ')} is not documented in the catalogue, so this cannot be confirmed.`, formEvidence);
  }
  // Step 3: a form factor the case does not list is a known violation, whatever else is missing.
  if (!supported.includes(formFactor)) {
    return fail(`${nameOf(board)} is a ${formFactor} board, but ${nameOf(pcCase)} supports only ${supported.join(', ')}.`, formEvidence);
  }
  // Steps 4–6: a documented width limit for this form factor applies, so compare it with the board's width.
  const limit = pcCase.maxBoardWidthMm?.[formFactor];
  if (limit !== undefined) {
    const widthEvidence = [...formEvidence, fact(board, 'width', board.widthMm, ' mm'), fact(pcCase, `maximum ${formFactor} board width`, limit, ' mm')];
    if (board.widthMm === undefined) {
      return unverified(`${nameOf(pcCase)} documents a ${limit} mm limit for ${formFactor} boards, but the width of ${nameOf(board)} is not documented, so fit cannot be confirmed.`, widthEvidence);
    }
    if (board.widthMm > limit) {
      return fail(`${formFactor} is supported, but ${nameOf(board)} is ${board.widthMm} mm wide and ${nameOf(pcCase)} accepts ${formFactor} boards up to ${limit} mm.`, widthEvidence);
    }
    return pass(`${formFactor} is supported and the ${board.widthMm} mm board is within the case's ${limit} mm limit.`, widthEvidence);
  }
  // Step 7: no documented limit, and this form factor has no single standard width.
  if (VARIABLE_WIDTH_FORM_FACTORS.includes(formFactor)) {
    return unverified(`${nameOf(pcCase)} lists ${formFactor} but states no maximum board width, and ${formFactor} board widths vary, so fit cannot be confirmed.`, formEvidence);
  }
  // Step 8: a standard form factor the case documents support for; no width value is required.
  return pass(`${nameOf(pcCase)} documents support for ${formFactor} boards, and no width limit applies to this form factor.`, formEvidence);
}

const GPU_CASE_TITLE = 'Graphics card – case clearance';
const under = (entry: GpuClearance) => (entry.condition ? ` (${entry.condition})` : '');

/**
 * A card passes only within the MOST CONSERVATIVE limit the case documents. Longer than every documented limit is a
 * failure. In between, the answer depends on how the case is configured, which the checker is not told: UNVERIFIED.
 * A supported configuration with no documented figure also prevents a pass. Front radiator entries are set aside only
 * when `frontRadiator` is false: not stating it is not the same as having none.
 */
export function checkGpuCase(gpu?: Gpu, pcCase?: PcCase, frontRadiator?: boolean): CheckResult {
  if (!gpu || !pcCase) return notSelected('gpu-case', GPU_CASE_TITLE, 'a graphics card and a case', [['graphics card', gpu], ['case', pcCase]]);
  const all = pcCase.gpuClearance ?? [];
  const entries = all.filter((entry) => !(entry.frontRadiator && frontRadiator === false));
  const radiatorMatters = all.some((entry) => entry.frontRadiator);
  const limits = entries.filter((entry): entry is GpuClearance & { maxLengthMm: number } => entry.maxLengthMm !== undefined).sort((a, b) => a.maxLengthMm - b.maxLengthMm);
  const length = gpu.lengthMm;
  const evidence = [
    fact(gpu, 'length', length, ' mm'),
    ...(entries.length ? entries.map((entry) => fact(pcCase, `maximum graphics card length${under(entry)}`, entry.maxLengthMm, ' mm')) : [fact(pcCase, 'maximum graphics card length', undefined)]),
    ...(radiatorMatters ? [`Front radiator: ${frontRadiator === undefined ? 'not stated' : frontRadiator ? 'fitted (your selection)' : 'none (your selection)'}`] : []),
    ...(pcCase.gpuClearanceNote ? [pcCase.gpuClearanceNote] : []),
  ];
  const answer = (status: CheckStatus, explanation: string) => result('gpu-case', GPU_CASE_TITLE, status, explanation, evidence);
  if (length === undefined || limits.length === 0) {
    const missing = [length === undefined && `length of ${nameOf(gpu)}`, limits.length === 0 && `graphics card clearance of ${nameOf(pcCase)}`].filter(Boolean);
    return answer('UNVERIFIED', `The ${missing.join(' and the ')} is not documented in the catalogue, so this cannot be confirmed.`);
  }
  const strictest = limits[0];
  const roomiest = limits[limits.length - 1];
  if (length > roomiest.maxLengthMm) {
    return answer('FAILED', `${nameOf(gpu)} is ${length} mm long, but the longest card ${nameOf(pcCase)} documents room for is ${roomiest.maxLengthMm} mm${under(roomiest)}.`);
  }
  if (length > strictest.maxLengthMm) {
    return answer('UNVERIFIED', `${nameOf(gpu)} is ${length} mm long. ${nameOf(pcCase)} documents up to ${roomiest.maxLengthMm} mm${under(roomiest)} but only ${strictest.maxLengthMm} mm${under(strictest)}, so whether it fits depends on how the case is configured.`);
  }
  const unstated = entries.filter((entry) => entry.maxLengthMm === undefined);
  if (unstated.length > 0) {
    const advice = frontRadiator === undefined && unstated.some((entry) => entry.frontRadiator) ? ' If no front radiator is fitted, say so to check against the documented figure.' : '';
    return answer('UNVERIFIED', `The ${length} mm card is within ${strictest.maxLengthMm} mm, but ${nameOf(pcCase)} gives no clearance figure${unstated.map(under).join('')}, so fit cannot be confirmed.${advice}`);
  }
  const radiatorSaid = radiatorMatters && frontRadiator === false ? ' This applies with no front radiator fitted.' : '';
  return answer('PASSED', `The ${length} mm card is within ${strictest.maxLengthMm} mm${under(strictest)}, the most conservative graphics card clearance that applies in ${nameOf(pcCase)}.${radiatorSaid}`);
}

const PSU_GPU_TITLE = 'Graphics card – power supply wattage';
/** Said with every wattage result: the rule compares one manufacturer figure and nothing else. */
export const POWER_CAVEAT = 'This compares one figure only and does not guarantee that the complete system is power compatible: processor and other component draw and power connectors are not checked.';

/** The PSU's rated wattage against the system wattage the graphics card maker states, with no margin of our own. */
export function checkPsuGpu(psu?: Psu, gpu?: Gpu): CheckResult {
  if (!psu || !gpu) return notSelected('psu-gpu', PSU_GPU_TITLE, 'a power supply and a graphics card', [['power supply', psu], ['graphics card', gpu]]);
  const rated = psu.wattageW;
  const needed = gpu.psuRequirement;
  const evidence = [
    fact(psu, 'rated wattage', rated, ' W'),
    fact(gpu, needed ? `${needed.basis} power supply wattage` : 'power supply wattage', needed?.watts, ' W'),
    ...(needed?.note ? [needed.note] : []),
  ];
  const answer = (status: CheckStatus, explanation: string) => result('psu-gpu', PSU_GPU_TITLE, status, `${explanation}${needed?.note ? ` ${needed.note}` : ''} ${POWER_CAVEAT}`, evidence);
  if (rated === undefined || needed === undefined) {
    const missing = [rated === undefined && `rated wattage of ${nameOf(psu)}`, needed === undefined && `power supply wattage stated for ${nameOf(gpu)}`].filter(Boolean);
    return answer('UNVERIFIED', `The ${missing.join(' and the ')} is not documented in the catalogue, so this cannot be confirmed.`);
  }
  const figure = {
    recommended: `the ${needed.watts} W recommended for ${nameOf(gpu)}`,
    minimum: `the ${needed.watts} W minimum stated for ${nameOf(gpu)} (a minimum, not a recommendation)`,
    required: `the ${needed.watts} W or greater required for ${nameOf(gpu)} (a requirement, not a recommendation)`,
  }[needed.basis];
  if (rated < needed.watts) return answer('FAILED', `${nameOf(psu)} is rated ${rated} W, below ${figure}.`);
  return answer('PASSED', `The ${rated} W rating meets ${figure}.`);
}

const PSU_CASE_TITLE = 'Power supply – case form factor';
export function checkPsuCase(psu?: Psu, pcCase?: PcCase): CheckResult {
  if (!psu || !pcCase) return notSelected('psu-case', PSU_CASE_TITLE, 'a power supply and a case', [['power supply', psu], ['case', pcCase]]);
  const supported = pcCase.supportedPsuFormFactors;
  const hasList = supported !== undefined && supported.length > 0;
  const formFactor = psu.formFactor;
  const evidence = [fact(psu, 'form factor', formFactor), fact(pcCase, 'supports power supply form factors', hasList ? supported.join(', ') : undefined)];
  const answer = (status: CheckStatus, explanation: string) => result('psu-case', PSU_CASE_TITLE, status, explanation, evidence);
  if (formFactor === undefined || !hasList) {
    const missing = [formFactor === undefined && `form factor of ${nameOf(psu)}`, !hasList && `supported power supply form factors of ${nameOf(pcCase)}`].filter(Boolean);
    return answer('UNVERIFIED', `The ${missing.join(' and the ')} is not documented in the catalogue, so this cannot be confirmed.`);
  }
  if (!supported.includes(formFactor)) {
    return answer('FAILED', `${nameOf(psu)} is an ${formFactor} power supply, but ${nameOf(pcCase)} lists only ${supported.join(', ')}. Adapter brackets are not considered.`);
  }
  return answer('PASSED', `${nameOf(pcCase)} documents support for ${formFactor} power supplies. Power supply length is not checked.`);
}

/** The overall result of any set of checks: a failure outranks an unconfirmed check, which outranks a pass. */
function report(checks: CheckResult[]): CompatibilityReport {
  const total = checks.length;
  const failed = checks.filter((check) => check.status === 'FAILED').length;
  const unverified = checks.filter((check) => check.status === 'UNVERIFIED').length;
  if (failed > 0) {
    return { overall: 'FAILED', summary: `${failed} of ${total} checked rules failed${unverified ? `; ${unverified} could not be confirmed` : ''}.`, checks };
  }
  if (unverified > 0) return { overall: 'UNVERIFIED', summary: `${unverified} of ${total} checks could not be confirmed.`, checks };
  return { overall: 'ALL_CHECKS_PASSED', summary: `All ${total} checked rules passed. This does not confirm that the whole build is compatible.`, checks };
}

const baseChecks = (selection: Selection): CheckResult[] => [
  checkCpuMotherboard(selection.cpu, selection.motherboard),
  checkRamMotherboard(selection.ram, selection.motherboard),
  checkMotherboardCase(selection.motherboard, selection.pcCase),
];

export function checkCompatibility(selection: Selection): CompatibilityReport {
  return report(baseChecks(selection));
}

/** All six rules. A graphics card or power supply that is not selected leaves its rules, and so the result, UNVERIFIED. */
export function checkExtendedCompatibility(selection: ExtendedSelection): CompatibilityReport {
  return report([
    ...baseChecks(selection),
    checkGpuCase(selection.gpu, selection.pcCase, selection.frontRadiator),
    checkPsuGpu(selection.psu, selection.gpu),
    checkPsuCase(selection.psu, selection.pcCase),
  ]);
}
