import test from 'node:test';
import assert from 'node:assert/strict';
import { CPUS, MOTHERBOARDS, RAM_KITS, CASES, GPUS, PSUS } from '../lib/compatibility-catalogue.ts';
import { checkExtendedCompatibility } from '../lib/compatibility.ts';
import { APPROVED_RETAILERS, NOT_CONSULTED, PRICE_RECORDS, RESEARCHED } from '../lib/price-catalogue.ts';
import { planBuilds } from '../lib/build-planner.ts';

const CATEGORIES = { cpu: CPUS, motherboard: MOTHERBOARDS, ram: RAM_KITS, pcCase: CASES, gpu: GPUS, psu: PSUS };
const ALL = Object.values(CATEGORIES).flat();
const record = (id) => PRICE_RECORDS.find((item) => item.productId === id);
const verified = PRICE_RECORDS.filter((item) => item.status === 'verified');
const squash = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
const HOSTS = { PrimeABGB: 'www.primeabgb.com', 'Vedant Computers': 'www.vedantcomputers.com', 'PC Studio': 'www.pcstudio.in', 'Computech Store': 'computechstore.in' };

test('pricing: exactly one record for each of the 60 products, graphics cards and power supplies included', () => {
  assert.equal(PRICE_RECORDS.length, 60);
  assert.deepEqual(PRICE_RECORDS.map((item) => item.productId).sort(), ALL.map((part) => part.id).sort());
  assert.deepEqual(
    Object.fromEntries(Object.entries(CATEGORIES).map(([slot, list]) => [slot, list.filter((part) => record(part.id).status === 'verified').length])),
    { cpu: 8, motherboard: 6, ram: 4, pcCase: 5, gpu: 7, psu: 6 },
  );
});

test('pricing: observations are dated listings from retailers that were read, one per retailer', () => {
  assert.equal(RESEARCHED, '2026-12-08');
  const unread = new Set(NOT_CONSULTED.map((item) => item.retailer));
  assert.deepEqual([...unread], ['MD Computers', 'EliteHubs']);
  assert(NOT_CONSULTED.every((item) => APPROVED_RETAILERS.includes(item.retailer) && item.reason.length > 20));
  for (const item of verified) {
    assert.equal(new Set(item.observations.map((o) => o.retailer)).size, item.observations.length, `${item.productId}: one observation per retailer`);
    for (const o of item.observations) {
      assert(!unread.has(o.retailer), `${item.productId}: ${o.retailer} was not read`);
      assert.equal(o.observed, RESEARCHED);
      assert.equal(o.availability, 'in-stock');
      assert(Number.isInteger(o.priceInr) && o.priceInr > 1000, `${item.productId}: ${o.priceInr}`);
      assert.equal(new URL(o.url).hostname, HOSTS[o.retailer], `${item.productId}: the link is the retailer's own`);
    }
  }
});

test('pricing: no listing is counted for two products, or both counted and rejected', () => {
  const counted = verified.flatMap((item) => item.observations.map((o) => o.url));
  assert.equal(new Set(counted).size, counted.length);
  const rejected = new Set(PRICE_RECORDS.flatMap((item) => item.rejected.map((r) => r.url)));
  assert.deepEqual(counted.filter((url) => rejected.has(url)), []);
});

test('pricing: unverified products carry a reason and no price statistics', () => {
  const unverified = PRICE_RECORDS.filter((item) => item.status === 'unverified');
  assert.equal(unverified.length, 24);
  for (const item of unverified) {
    assert(['not-listed', 'out-of-stock-only', 'variant-ambiguous', 'different-model'].includes(item.reason), item.productId);
    assert(item.explanation.length > 20 && !('stats' in item) && !('observations' in item), item.productId);
    if (item.reason === 'out-of-stock-only') assert(item.rejected.some((r) => r.availability === 'out-of-stock' && r.priceInr), `${item.productId} shows the out-of-stock listing`);
  }
  for (const item of PRICE_RECORDS) for (const r of item.rejected) {
    assert(HOSTS[r.retailer] && new URL(r.url).hostname === HOSTS[r.retailer], `${item.productId}: ${r.url}`);
    assert(r.listing.length > 0 && r.reason.length > 0 && (r.priceInr === undefined || r.priceInr > 0));
  }
});

test('pricing: every counted listing identifies the exact catalogue part or its named variant', () => {
  const CODES = {
    'amd-ryzen-5-5600x': '100-100000065BOX', 'amd-ryzen-5-5600': '100-100000927BOX', 'amd-ryzen-5-5600g': '100-100000252BOX', 'amd-ryzen-5-7500f': '7500F', 'amd-ryzen-5-9600x': '9600X',
    'intel-core-i3-12100f': '12100F', 'intel-core-i5-12400f': '12400F', 'intel-core-ultra-5-225f': '225F',
    'msi-pro-b760m-a-wifi-ddr4': 'B760M-A WIFI DDR4', 'asus-prime-b550m-k-argb': 'B550M-K ARGB', 'asus-prime-b860m-k-csm': 'B860M-K-CSM', 'asus-prime-b650m-a-wifi-ii': 'B650M-A WIFI II', 'asus-prime-h610m-cs-d4': 'H610M-CS D4', 'asus-prime-b760m-k': 'B760M-K',
    'corsair-cmk16gx4m1e3200c16': 'CMK16GX4M1E3200C16', 'corsair-cmk16gx5m1e6000z36': 'CMK16GX5M1E6000Z36', 'kingston-kf556c40bb-16': 'KF556C40BB-16', 'gskill-f4-3200c16s-16gvk': 'F4-3200C16S-16GVK',
    'nzxt-h5-flow-2024': 'CC-H52FW-01', 'fractal-design-define-7': 'FD-C-DEF7A-01', 'fractal-design-terra': 'FD-C-TER1N-03', 'fractal-design-north': 'FD-C-NOR1C-04', 'nzxt-h3-flow-2025': 'CC-H31FW-01',
    'asus-dual-rtx3050-o6g': '3050', 'asus-dual-rtx5060-o8g': 'DUAL-RTX5060-O8G', 'sapphire-pulse-rx-9060-xt-oc-16gb': '11350-03-20G', 'asus-prime-rtx5070-o12g': 'RTX5070-O12G',
    'sapphire-pulse-rx-9070-xt': '9070 XT', 'sapphire-nitro-plus-rx-9070-xt': '11348-01-20G', 'asus-rog-astral-rtx5090-o32g': 'ASTRAL-RTX5090-O32G',
    'cooler-master-mwe-bronze-550-v3': '550', 'corsair-cx650': 'CP-9020278', 'corsair-rm750e': 'CP-9020262', 'corsair-sf750': 'CP-9020284', 'corsair-rm1000x': 'CP-9020271', 'nzxt-c1200-gold-atx31': 'PA-2G2BB',
  };
  assert.deepEqual(Object.keys(CODES).sort(), verified.map((item) => item.productId).sort());
  for (const item of verified) for (const o of item.observations) {
    assert(squash(`${o.listing} ${o.productCode ?? ''}`).includes(squash(CODES[item.productId])), `${item.productId}: ${o.listing} [${o.productCode ?? 'no code'}]`);
    assert(!/\bOEM\b|tray|refurb|open box|combo|bundle/i.test(o.listing), `${item.productId}: ${o.listing}`);
  }
  for (const id of ['nzxt-h5-flow-2024', 'fractal-design-define-7', 'fractal-design-terra', 'fractal-design-north', 'nzxt-h3-flow-2025', 'nzxt-c1200-gold-atx31']) {
    assert(record(id).variant.includes(CODES[id]), `${id} names the variant priced`);
  }
});

test('pricing: the planner finds every priced six-part build, and carries each price flag', () => {
  const result = planBuilds(1e12);
  const builds = [...result.within, ...result.mayExceed];
  assert.equal(builds.length, 2064);
  assert.equal(result.excluded.length, 60 - 36);
  for (const build of builds) {
    assert.equal(build.parts.length, 6);
    for (const part of build.parts) {
      assert.equal(part.lowConfidence, record(part.id).observations.length === 1, part.id);
      assert.equal(part.unusuallyHigh, record(part.id).unusuallyHigh, part.id);
    }
  }
  const cheapest = builds.reduce((low, build) => (build.min < low.min ? build : low));
  assert.deepEqual([cheapest.min, cheapest.median, cheapest.max], [66699, 67152, 67563]);
  assert(builds.some((build) => build.parts.some((part) => part.unusuallyHigh)));
});

test('pricing: priced products make complete six-part builds at affordable, mid-range and high-end totals', () => {
  const builds = [
    // [cpu, board, ram, case, card, supply, lowest listed total]
    ['intel-core-i3-12100f', 'asus-prime-h610m-cs-d4', 'gskill-f4-3200c16s-16gvk', 'nzxt-h3-flow-2025', 'asus-dual-rtx3050-o6g', 'cooler-master-mwe-bronze-550-v3', 66699],
    ['intel-core-i5-12400f', 'msi-pro-b760m-a-wifi-ddr4', 'gskill-f4-3200c16s-16gvk', 'fractal-design-north', 'asus-dual-rtx3050-o6g', 'corsair-rm750e', 97947],
    ['amd-ryzen-5-7500f', 'asus-prime-b650m-a-wifi-ii', 'corsair-cmk16gx5m1e6000z36', 'nzxt-h3-flow-2025', 'sapphire-nitro-plus-rx-9070-xt', 'nzxt-c1200-gold-atx31', 199799],
  ];
  for (const [...row] of builds) {
    const total = row.pop();
    const lists = [CPUS, MOTHERBOARDS, RAM_KITS, CASES, GPUS, PSUS];
    const [cpu, motherboard, ram, pcCase, gpu, psu] = row.map((id, i) => lists[i].find((part) => part.id === id));
    assert.equal(checkExtendedCompatibility({ cpu, motherboard, ram, pcCase, gpu, psu, frontRadiator: false }).overall, 'ALL_CHECKS_PASSED', row.join(' + '));
    assert.equal(row.reduce((sum, id) => sum + record(id).stats.min, 0), total, row.join(' + '));
  }
});

test('pricing: a single price far above other listings of the same model is flagged, and only then', () => {
  const flagged = [];
  for (const item of verified) {
    const others = item.rejected.filter((r) => /^Out of stock$/.test(r.reason) && r.priceInr).map((r) => r.priceInr);
    const high = item.observations.length === 1 && others.length >= 2 && item.observations[0].priceInr > Math.max(...others) * 1.25;
    assert.equal(Boolean(item.unusuallyHigh), high, item.productId);
    if (high) flagged.push(item.productId);
  }
  assert.deepEqual(flagged.sort(), ['asus-prime-rtx5070-o12g', 'asus-rog-astral-rtx5090-o32g']);
  assert.deepEqual([record('asus-rog-astral-rtx5090-o32g').stats.min, record('asus-prime-rtx5070-o12g').stats.min], [950000, 123000]);
});
