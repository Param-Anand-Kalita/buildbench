// Browser regression across all four modes, with publication screenshots.
//   npm run build && npx next start -p 3150
//   node --import ./tests/register.mjs research/browser-regression.mjs http://localhost:3150
// Needs Google Chrome (set CHROME_PATH if it is not in the default Windows location). Set AXE_PATH to a copy of
// axe-core's axe.min.js to include an accessibility audit; without it the audit is skipped and recorded as such.
// Writes research/results/browser-regression.json and research/results/screenshots/*.png.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, RESULTS, loadSystem, writeJson } from './common.mjs';

const url = process.argv[2] ?? 'http://localhost:3150';
const CHROME = process.env.CHROME_PATH ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync);
const AXE = process.env.AXE_PATH && existsSync(process.env.AXE_PATH) ? readFileSync(process.env.AXE_PATH, 'utf8') : null;
const SHOTS = join(RESULTS, 'screenshots');
const PORT = 9340;
const { catalogue: C, rules: R, planner: P } = await loadSystem(ROOT);

if (!CHROME) throw new Error('Google Chrome not found; set CHROME_PATH');
rmSync(SHOTS, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'buildbench-regression-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let target;
for (let i = 0; i < 60 && !target; i += 1) {
  await sleep(500);
  try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((item) => item.type === 'page'); } catch { /* Chrome is still starting */ }
}
const browserVersion = (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).Browser;
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener('open', resolve));
let messageId = 0;
const waiting = new Map();
const consoleErrors = [];
ws.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id) { waiting.get(message.id)?.(message); waiting.delete(message.id); }
  if (message.method === 'Runtime.exceptionThrown') consoleErrors.push(`exception: ${String(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text)}`);
  if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) consoleErrors.push(`${String(message.params.type)}: ${message.params.args.map((arg) => String(arg.value ?? arg.description)).join(' ')}`);
});
const send = (method, params = {}) => new Promise((resolve) => { messageId += 1; waiting.set(messageId, resolve); ws.send(JSON.stringify({ id: messageId, method, params })); });
const run = async (expression) => {
  const reply = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (reply.result.exceptionDetails) throw new Error(String(reply.result.exceptionDetails.exception?.description ?? expression));
  return reply.result.result.value;
};

const checks = [];
let currentMode = 'setup';
const expect = (name, actual, wanted) => {
  const ok = JSON.stringify(actual) === JSON.stringify(wanted);
  checks.push({ mode: currentMode, name, ok, ...(ok ? {} : { actual, wanted }) });
  console.log(`${ok ? 'ok  ' : 'FAIL'} [${currentMode}] ${name}${ok ? '' : `  got ${JSON.stringify(actual)?.slice(0, 200)} wanted ${JSON.stringify(wanted)?.slice(0, 200)}`}`);
};
const size = async (width, height, mobile, scale = 1) => {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
};
const shot = async (name) => writeFileSync(join(SHOTS, `${name}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
const mode = async (label) => { await run(`[...document.querySelectorAll('.mode-nav button')].find((b) => b.textContent.trim() === ${JSON.stringify(label)}).click()`); await sleep(800); };
const clickText = async (selector, text) => run(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.textContent.trim().startsWith(${JSON.stringify(text)}) && !e.disabled); if (!el) return false; el.click(); return true; })()`);
const key = async (k) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code: k.length === 1 ? `Key${k.toUpperCase()}` : k, windowsVirtualKeyCode: k.length === 1 ? k.toUpperCase().charCodeAt(0) : 27 }); await sleep(250); };
const text = (selector) => run(`document.querySelector(${JSON.stringify(selector)})?.textContent.trim() ?? null`);

await send('Runtime.enable');
await send('Page.enable');
await size(1440, 900, false, 2); // desktop screenshots at twice the resolution
await send('Page.navigate', { url });
await sleep(6000);

/* ── Explore ── */
currentMode = 'Explore';
expect('four modes in the header', await run(`[...document.querySelectorAll('.mode-nav button')].map((b) => b.textContent.trim())`), ['Explore', 'Build', 'Compatibility', 'Planner']);
expect('3D canvas is drawn', await run(`(() => { const c = document.querySelector('canvas'); return !!c && c.width > 0 && c.height > 0; })()`), true);
expect('ten components listed', await run(`document.querySelectorAll('.component-row').length`), 10);
await shot('explore-1440');
await clickText('.component-select', 'Motherboard');
expect('selecting a component opens its details', await run(`document.querySelector('.inspector').textContent.includes('Motherboard')`), true);
await run(`document.querySelector('.inspector .primary-button[aria-pressed]').click()`); await sleep(600);
expect('isolate shows the part alone', [await run(`!!document.querySelector('.exit-isolate')`), String(await text('.model-caption')).includes('Inspecting')], [true, true]);
await shot('explore-isolated-1440');
await run(`document.querySelector('.exit-isolate').click()`); await sleep(300);
expect('back to the computer', await run(`!!document.querySelector('.exit-isolate')`), false);
const labelsState = () => run(`(() => { const s = document.querySelector('[aria-label="Component labels"]'); return s.getAttribute('aria-checked') ?? String(s.hasAttribute('data-checked')); })()`);
const labelsBefore = await labelsState();
await key('l');
expect('L toggles labels', (await labelsState()) !== labelsBefore, true);
await key('l');
await run(`document.querySelector('[aria-label="Close component details"]')?.click()`); await sleep(300);
await clickText('.inspector button', 'Explode view');
expect('explode view', String(await text('.model-caption')), ' Exploded assembly'.trim());
await clickText('.inspector button', 'Assemble');
await clickText('.inspector button', 'Start guided disassembly'); await sleep(300);
expect('guided disassembly starts at step 1 of 9', String(await text('.guided-progress span')).startsWith('Step 1 of 9'), true);
for (let i = 0; i < 9; i += 1) { await run(`document.querySelector('.assembly-controls .primary-button').click()`); await sleep(250); }
expect('all nine parts removed in order', String(await text('.guided-progress span')).startsWith('All 9 parts removed'), true);
await shot('explore-disassembled-1440');
await run(`document.querySelector('.assembly-controls .primary-button').click()`); await sleep(400);
expect('reassemble restores the computer', await run(`!!document.querySelector('.model-caption')`), false);
await run(`document.querySelector('.visibility-button').click()`); await sleep(200);
expect('a part can be hidden', await run(`document.querySelector('.visibility-button').getAttribute('aria-pressed')`), 'true');
await key('r');
expect('R resets hidden parts', await run(`document.querySelector('.visibility-button').getAttribute('aria-pressed')`), 'false');

/* ── Build ── */
currentMode = 'Build';
await mode('Build');
expect('starts empty', await text('.build-progress-count'), '0 / 10 installed');
const ready = await run(`document.querySelectorAll('.build-part-add').length`);
expect('some parts ready, the rest locked', ready > 0 && ready < 10, true);
for (let i = 1; i <= 10; i += 1) {
  await run(`document.querySelector('.build-controls .primary-button').click()`); await sleep(350);
  if (i === 5) await shot('build-half-1440');
}
expect('all ten installed in order', [await text('.build-progress-count'), String(await text('.build-progress-done'))], ['10 / 10 installed', 'PC assembled!']);
await shot('build-complete-1440');
await clickText('.build-controls button', 'Build again'); await sleep(400);
expect('build again empties the bench', await text('.build-progress-count'), '0 / 10 installed');
await run(`document.querySelector('.build-part-add').click()`); await sleep(400);
expect('install from the tray', await text('.build-progress-count'), '1 / 10 installed');
await key('r');
expect('R resets the build', await text('.build-progress-count'), '0 / 10 installed');

/* ── Compatibility: the screen against the library on seeded random selections ── */
currentMode = 'Compatibility';
await mode('Compatibility');
const LISTS = { cpu: C.CPUS, motherboard: C.MOTHERBOARDS, ram: C.RAM_KITS, pcCase: C.CASES, gpu: C.GPUS, psu: C.PSUS };
expect('ten products in each of six selectors', await run(`['cpu','motherboard','ram','pcCase','gpu','psu'].map((k) => document.getElementById('compat-' + k).options.length - 1)`), [10, 10, 10, 10, 10, 10]);
let seed = 20261208;
const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
const choose = (list) => list[Math.floor(random() * list.length)];
const setSelect = (name, value) => run(`(() => { const s = document.getElementById('compat-${name}'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, ${JSON.stringify(value)}); s.dispatchEvent(new Event('change', { bubbles: true })); return s.value; })()`);
const HEADLINE = { ALL_CHECKS_PASSED: 'All 6 checked rules passed', UNVERIFIED: 'Some checks could not be confirmed' };
let compared = 0;
let mismatches = 0;
const tally = { ALL_CHECKS_PASSED: 0, FAILED: 0, UNVERIFIED: 0 };
for (let i = 0; i < 150; i += 1) {
  await clickText('.compat-actions button', 'Clear');
  const selection = {};
  for (const [name, list] of Object.entries(LISTS)) {
    const part = random() < 0.1 ? undefined : choose(list);
    selection[name] = part;
    await setSelect(name, part?.id ?? '');
    if (name === 'pcCase' && part?.gpuClearance?.some((entry) => entry.frontRadiator)) {
      const answer = choose(['', 'none', 'fitted']);
      await setSelect('radiator', answer);
      selection.frontRadiator = answer === '' ? undefined : answer === 'fitted';
    }
  }
  await clickText('.compat-actions button', 'Run compatibility check'); await sleep(60);
  const report = R.checkExtendedCompatibility(selection);
  tally[report.overall] += 1;
  const shown = await run(`({ pills: [...document.querySelectorAll('.compat-pill')].map((p) => p.textContent).join(','), banner: document.querySelector('.compat-banner h3')?.textContent, explanations: [...document.querySelectorAll('.compat-explanation')].map((p) => p.textContent) })`);
  const wanted = { pills: report.checks.map((check) => check.status).join(','), banner: report.overall === 'FAILED' ? report.summary : HEADLINE[report.overall], explanations: report.checks.map((check) => check.explanation) };
  compared += 1;
  if (JSON.stringify(shown) !== JSON.stringify(wanted)) { mismatches += 1; if (mismatches <= 3) expect(`selection ${i + 1} matches the library`, shown, wanted); }
}
expect(`150 random selections show exactly the library's six results (${tally.ALL_CHECKS_PASSED} passed, ${tally.FAILED} failed, ${tally.UNVERIFIED} unverified)`, mismatches, 0);
// A complete compatible build for the screenshot: the planner's cheapest.
const cheapest = P.planBuilds(Number.MAX_SAFE_INTEGER).within.reduce((low, build) => (build.min < low.min ? build : low));
await clickText('.compat-actions button', 'Clear');
for (const part of cheapest.parts) await setSelect(part.slot, part.id);
if (await run(`!!document.getElementById('compat-radiator')`)) await setSelect('radiator', 'none');
await clickText('.compat-actions button', 'Run compatibility check'); await sleep(400);
expect('the planner\u2019s cheapest build passes all six rules on screen', await text('.compat-banner h3'), 'All 6 checked rules passed');
await run(`scrollTo(0, 0)`); await sleep(200);
await shot('compatibility-passed-1440');
await setSelect('gpu', 'asus-rog-matrix-rtx5090-30th');
await setSelect('psu', 'corsair-sf750');
await clickText('.compat-actions button', 'Run compatibility check'); await sleep(400);
await run(`scrollTo(0, 0)`); await sleep(200);
await shot('compatibility-failed-1440');

/* ── Planner: the screen against the library at each budget ── */
currentMode = 'Planner';
await mode('Planner');
const setBudget = async (value) => run(`new Promise((done) => { const i = document.getElementById('plan-budget'); const t = performance.now(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ${JSON.stringify(String(value))}); i.dispatchEvent(new Event('input', { bubbles: true })); requestAnimationFrame(() => requestAnimationFrame(() => done(performance.now() - t))); })`);
const pageKeys = () => run(`[...document.querySelectorAll('.plan-card')].map((c) => [...c.querySelectorAll('.plan-part-main > strong')].map((s) => s.textContent).join(' + '))`);
const keyOfBuild = (build) => build.parts.map((part) => part.name).join(' + ');
const rupees = (value) => `₹${Math.round(value).toLocaleString('en-IN')}`;
const plannerTimes = [];
expect('default budget', await run(`document.getElementById('plan-budget').value`), '1,00,000');
for (const budget of [60000, 75000, 100000, 150000, 200000, 300000]) {
  const ms = await setBudget(budget);
  plannerTimes.push({ budget, ms: Math.round(ms * 10) / 10 });
  const plan = P.planBuilds(budget);
  const all = [...plan.within, ...plan.mayExceed];
  const shown = await run(`({ summary: document.querySelector('.plan-summary').textContent, headings: [...document.querySelectorAll('.plan-heading')].map((h) => h.textContent.trim()), empty: document.querySelector('.compat-empty p')?.textContent ?? null })`);
  if (all.length === 0) {
    expect(`₹${budget}: no build, cheapest total stated`, shown.empty, `No priced build fits ${rupees(budget)}. The lowest estimated total among all priced builds is ${rupees(cheapest.min)}.`);
    continue;
  }
  expect(`₹${budget}: count matches the library`, shown.summary.split(' ·')[0], `${all.length.toLocaleString('en-IN')} qualifying ${all.length === 1 ? 'configuration' : 'configurations'}`);
  expect(`₹${budget}: first page is the library's first 20, in order`, await pageKeys(), all.slice(0, 20).map(keyOfBuild));
  const headings = plan.within.length ? [`Within budget ${plan.within.length.toLocaleString('en-IN')}`] : [];
  if (plan.within.length < 20 && plan.mayExceed.length) headings.push(`May exceed budget ${plan.mayExceed.length.toLocaleString('en-IN')}`);
  expect(`₹${budget}: group headings`, shown.headings, headings);
}
await setBudget(100000);
await sleep(200);
await run(`scrollTo(0, 0)`);
await shot('planner-default-1440');
const pages = Math.ceil((P.planBuilds(100000).within.length + P.planBuilds(100000).mayExceed.length) / 20);
const seen = [];
for (let pageNumber = 1; pageNumber <= pages; pageNumber += 1) {
  seen.push(...await pageKeys());
  if (pageNumber < pages) { await run(`document.querySelector('.plan-pager [aria-label="Next page"]').click()`); await sleep(120); }
}
const full = P.planBuilds(100000);
expect(`₹1,00,000: all ${pages} pages together are every build once, in order`, JSON.stringify(seen) === JSON.stringify([...full.within, ...full.mayExceed].map(keyOfBuild)), true);
await setBudget(300000);
await run(`document.querySelector('.plan-pager [aria-label="Last page"]').click()`); await sleep(300);
expect('price flags shown on the dearest builds', await run(`[document.querySelectorAll('.plan-caution').length > 0, document.querySelectorAll('.plan-single').length > 0]`), [true, true]);
await run(`document.querySelector('.plan-caution').scrollIntoView({ block: 'center' })`); await sleep(200);
await shot('planner-price-flags-1440');

/* ── State, layout and accessibility across modes ── */
currentMode = 'All modes';
await mode('Compatibility');
expect('checker keeps its selections after switching modes', await run(`document.getElementById('compat-gpu').value`), 'asus-rog-matrix-rtx5090-30th');
await mode('Planner');
expect('planner keeps its budget after switching modes', await run(`document.getElementById('plan-budget').value`), '300000');
await setBudget(100000);
const layout = [];
const audits = [];
for (const [width, height, mobile] of [[1440, 900, false], [1024, 768, false], [768, 1024, false], [390, 844, true], [320, 700, true]]) {
  await size(width, height, mobile);
  for (const name of ['Explore', 'Build', 'Compatibility', 'Planner']) {
    await mode(name);
    const overflow = await run(`Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)`);
    layout.push({ width, mode: name, horizontalOverflowPx: overflow });
    if (AXE && (width === 1440 || width === 390)) {
      await run(`${AXE};0`);
      const violations = await run(`axe.run(document, { resultTypes: ['violations'] }).then((r) => r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, first: v.nodes[0].target.join(' ') })))`);
      audits.push({ width, mode: name, violations });
    }
  }
}
expect('no horizontal overflow in any mode at 320–1440 px', layout.filter((row) => row.horizontalOverflowPx > 0), []);
// Publication screenshots on a phone-sized screen at three times the resolution.
await size(390, 844, true, 3);
await mode('Planner'); await run(`scrollTo(0, 0)`); await sleep(400); await shot('planner-390');
await mode('Compatibility'); await run(`document.querySelector('.compat-results').scrollIntoView()`); await sleep(400); await shot('compatibility-390');
await mode('Build'); await sleep(600); await shot('build-390');
expect('no console errors or warnings', consoleErrors, []);

const failed = checks.filter((check) => !check.ok);
writeJson('browser-regression.json', {
  browser: browserVersion, url, measuredAt: new Date().toISOString(), axeIncluded: Boolean(AXE),
  checks: checks.length, passed: checks.length - failed.length, failed: failed.length, results: checks,
  compatibilityRandomSelections: { compared, mismatches, outcomes: tally },
  plannerScreenUpdateMs: plannerTimes, layout, accessibility: audits, consoleErrors,
});
console.log(`\n${checks.length - failed.length} of ${checks.length} browser checks passed`);
ws.close();
chrome.kill();
process.exit(failed.length ? 1 : 0);
