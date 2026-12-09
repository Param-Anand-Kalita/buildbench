// Hardware catalogue for the rule-based compatibility checker.
// Data only: no logic lives here. It is deliberately separate from the generic teaching parts in components-data.ts.
//
// Data policy:
// - 'manufacturer' sources were read on the recorded date from an official manufacturer page or document.
// - 'demo' entries are illustrative, are not manufacturer-verified, and must be shown as demo data.
// - A specification that could not be confirmed is left undefined (never guessed), so the checker reports UNVERIFIED.

export type Socket = 'AM4' | 'AM5' | 'LGA1700' | 'LGA1851';
export type MemoryType = 'DDR4' | 'DDR5';
export type FormFactor = 'E-ATX' | 'ATX' | 'Micro-ATX' | 'Mini-ITX';
export type PsuFormFactor = 'ATX' | 'SFX' | 'SFX-L';

export type Source =
  | { kind: 'manufacturer'; url: string; checked: string; note?: string; label?: string } // checked = ISO date read; label tells one maker's documents apart
  | { kind: 'demo'; note: string };

type Base = { id: string; brand: string; model: string; sources: Source[] };
export type Cpu = Base & { socket?: Socket };
// widthMm: board dimension from the rear I/O edge towards the front of the case (the second number of a vendor's "30.5 cm x 24.4 cm" pair).
export type Motherboard = Base & { socket?: Socket; memoryType?: MemoryType; formFactor?: FormFactor; widthMm?: number };
export type RamKit = Base & { memoryType?: MemoryType };
/**
 * One graphics card length limit that the case manufacturer documents.
 * - Record every documented limit that can apply to a card in the standard expansion slots (not vertical-mount-only
 *   figures), each with the configuration it depends on in `condition` (a front radiator, fans, a drive cage).
 * - Leave `maxLengthMm` undefined when the case supports a configuration that takes up card space and the
 *   manufacturer gives no figure for it. The condition is then required, and a card cannot pass in that configuration.
 * - Set `frontRadiator` on an entry that applies only with a front radiator fitted; it is ignored when the checker is
 *   told that none is.
 * - Where a manufacturer's documents disagree, use the lower figures and say so in the case's `gpuClearanceNote`.
 */
export type GpuClearance = { maxLengthMm?: number; condition?: string; frontRadiator?: true };
// maxBoardWidthMm: only widths the manufacturer documents, keyed by form factor, e.g. { 'E-ATX': 277 }.
export type PcCase = Base & {
  supportedFormFactors?: FormFactor[];
  maxBoardWidthMm?: Partial<Record<FormFactor, number>>;
  gpuClearance?: GpuClearance[];
  gpuClearanceNote?: string;
  supportedPsuFormFactors?: PsuFormFactor[];
};
/**
 * The system power supply wattage the graphics card's manufacturer states, never an estimate of our own. `basis` is the
 * manufacturer's own wording: a recommendation, a stated minimum or a requirement. `note` qualifies the figure.
 */
export type PsuRequirement = { watts: number; basis: 'recommended' | 'minimum' | 'required'; note?: string };
export type Gpu = Base & { lengthMm?: number; psuRequirement?: PsuRequirement };
// wattageW: the power supply's rated wattage.
export type Psu = Base & { wattageW?: number; formFactor?: PsuFormFactor };

const CHECKED = '2026-10-28';
const PLANNER_CHECKED = '2026-10-29'; // the two RAM kits added for the budget planner were read a day later
// Graphics cards, power supplies, and the cases' graphics card and power supply data. Where a note on an older source
// says "Read 2026-12-08", that page was read again on this date for the added facts only.
const EXPANSION_CHECKED = '2026-12-08';
const FULL_CHECKED = '2026-12-08'; // the CPUs, motherboards, RAM kits and cases that completed the 60-product catalogue

export const CPUS: Cpu[] = [
  {
    id: 'amd-ryzen-5-7600', brand: 'AMD', model: 'Ryzen™ 5 7600', socket: 'AM5',
    sources: [{ kind: 'manufacturer', url: 'https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-5-7600.html', checked: CHECKED, note: 'CPU Socket: AM5' }],
  },
  {
    id: 'amd-ryzen-5-5600x', brand: 'AMD', model: 'Ryzen™ 5 5600X', socket: 'AM4',
    sources: [{ kind: 'manufacturer', url: 'https://www.amd.com/en/products/processors/desktops/ryzen/5000-series/amd-ryzen-5-5600x.html', checked: CHECKED, note: 'CPU Socket: AM4' }],
  },
  {
    id: 'intel-core-i5-13400f', brand: 'Intel', model: 'Core™ i5-13400F', socket: 'LGA1700',
    sources: [{ kind: 'manufacturer', url: 'https://www.intel.com/content/www/us/en/products/sku/230501/intel-core-i513400f-processor-20m-cache-up-to-4-60-ghz/specifications.html', checked: CHECKED, note: 'Sockets Supported: FCLGA1700 (flip-chip package of LGA1700), entered as LGA1700. Read through a page-fetch tool; Intel returns 403 to plain HTTP requests.' }],
  },
  {
    id: 'amd-ryzen-5-5600', brand: 'AMD', model: 'Ryzen™ 5 5600',
    socket: 'AM4',
    sources: [
      { kind: 'manufacturer', url: 'https://www.amd.com/en/support/downloads/drivers.html/processors/ryzen/ryzen-5000-series/amd-ryzen-5-5600.html', checked: FULL_CHECKED, note: 'Specifications on the support page: CPU Socket AM4; System Memory Type DDR4.' },
    ],
  },
  {
    id: 'amd-ryzen-5-5600g', brand: 'AMD', model: 'Ryzen™ 5 5600G',
    socket: 'AM4',
    sources: [
      { kind: 'manufacturer', url: 'https://www.amd.com/en/support/downloads/drivers.html/processors/ryzen/ryzen-5000-series/amd-ryzen-5-5600g.html', checked: FULL_CHECKED, note: 'Specifications on the support page: CPU Socket AM4; System Memory Type DDR4.' },
    ],
  },
  {
    id: 'amd-ryzen-5-7500f', brand: 'AMD', model: 'Ryzen™ 5 7500F',
    socket: 'AM5',
    sources: [
      { kind: 'manufacturer', url: 'https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-5-7500f.html', checked: FULL_CHECKED, note: 'CPU Socket AM5; System Memory Type DDR5.' },
    ],
  },
  {
    id: 'amd-ryzen-5-9600x', brand: 'AMD', model: 'Ryzen™ 5 9600X',
    socket: 'AM5',
    sources: [
      { kind: 'manufacturer', url: 'https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-5-9600x.html', checked: FULL_CHECKED, note: 'CPU Socket AM5; System Memory Type DDR5.' },
    ],
  },
  {
    id: 'intel-core-i3-12100f', brand: 'Intel', model: 'Core™ i3-12100F',
    socket: 'LGA1700',
    sources: [
      { kind: 'manufacturer', url: 'https://www.intel.com/content/www/us/en/products/sku/132223/intel-core-i312100f-processor-12m-cache-up-to-4-30-ghz/specifications.html', checked: FULL_CHECKED, note: 'Sockets Supported: FCLGA1700 (flip-chip package of LGA1700), entered as LGA1700. Read through a page-fetch tool; Intel returns 403 to plain HTTP requests.' },
    ],
  },
  {
    id: 'intel-core-i5-12400f', brand: 'Intel', model: 'Core™ i5-12400F',
    socket: 'LGA1700',
    sources: [
      { kind: 'manufacturer', url: 'https://www.intel.com/content/www/us/en/products/sku/134587/intel-core-i512400f-processor-18m-cache-up-to-4-40-ghz/specifications.html', checked: FULL_CHECKED, note: 'Sockets Supported: FCLGA1700, entered as LGA1700. Read through a page-fetch tool; Intel returns 403 to plain HTTP requests.' },
    ],
  },
  {
    id: 'intel-core-ultra-5-225f', brand: 'Intel', model: 'Core™ Ultra 5 225F',
    socket: 'LGA1851',
    sources: [
      { kind: 'manufacturer', url: 'https://www.intel.com/content/www/us/en/products/sku/241069/intel-core-ultra-5-processor-225f-20m-cache-up-to-4-90-ghz/specifications.html', checked: FULL_CHECKED, note: 'Sockets Supported: FCLGA1851, entered as LGA1851. Read through a page-fetch tool; Intel returns 403 to plain HTTP requests.' },
    ],
  },
];

export const MOTHERBOARDS: Motherboard[] = [
  {
    id: 'asus-rog-strix-b650-a-gaming-wifi', brand: 'ASUS', model: 'ROG STRIX B650-A GAMING WIFI',
    socket: 'AM5', memoryType: 'DDR5', formFactor: 'ATX', widthMm: 244,
    sources: [{ kind: 'manufacturer', url: 'https://rog.asus.com/motherboards/rog-strix/rog-strix-b650-a-gaming-wifi-model/spec/', checked: CHECKED, note: 'AM5 Socket; DDR5; ATX Form Factor, 12 inch x 9.6 inch (30.5 cm x 24.4 cm) → widthMm 244' }],
  },
  {
    id: 'asus-rog-strix-b650e-i-gaming-wifi', brand: 'ASUS', model: 'ROG STRIX B650E-I GAMING WIFI',
    socket: 'AM5', memoryType: 'DDR5', formFactor: 'Mini-ITX', widthMm: 170,
    sources: [{ kind: 'manufacturer', url: 'https://rog.asus.com/motherboards/rog-strix/rog-strix-b650e-i-gaming-wifi-model/spec/', checked: CHECKED, note: 'AMD Socket AM5; DDR5; Mini-ITX Form Factor, 6.7 inch x 6.7 inch (17 cm x 17 cm) → widthMm 170' }],
  },
  {
    id: 'asus-rog-maximus-z790-extreme', brand: 'ASUS', model: 'ROG MAXIMUS Z790 EXTREME',
    socket: 'LGA1700', memoryType: 'DDR5', formFactor: 'E-ATX', widthMm: 277,
    sources: [{ kind: 'manufacturer', url: 'https://rog.asus.com/motherboards/rog-maximus/rog-maximus-z790-extreme-model/spec/', checked: CHECKED, note: 'Socket LGA1700; DDR5; E-ATX Form Factor, 12 inch x 10.9 inch (30.5 cm x 27.7 cm) → widthMm 277' }],
  },
  {
    id: 'msi-mag-b550-tomahawk', brand: 'MSI', model: 'MAG B550 TOMAHAWK',
    socket: 'AM4', memoryType: 'DDR4', formFactor: 'ATX', widthMm: 244,
    sources: [
      { kind: 'manufacturer', url: 'https://download-2.msi.com/archive/mnu_exe/mb/MAGB550TOMAHAWK.pdf', checked: CHECKED, note: 'User guide: AM4 socket; 4x DDR4 memory slots; ATX Form Factor, 12 in. x 9.6 in. (30.5 cm x 24.4 cm) → widthMm 244' },
      { kind: 'manufacturer', url: 'https://storage-asset.msi.com/datasheet/mb/global/MAG-B550-TOMAHAWK.pdf', checked: CHECKED, note: 'Datasheet: CPU Socket AMD Socket AM4; DDR4. The datasheet does not state a form factor.' },
    ],
  },
  {
    id: 'msi-pro-b760m-a-wifi-ddr4', brand: 'MSI', model: 'PRO B760M-A WIFI DDR4',
    socket: 'LGA1700', memoryType: 'DDR4', formFactor: 'Micro-ATX', widthMm: 244,
    sources: [
      { kind: 'manufacturer', url: 'https://download-2.msi.com/archive/mnu_exe/mb/PROB760M-AWIFIDDR4.pdf', checked: CHECKED, note: 'User guide (DDR4 variant): LGA1700; 4x DDR4 memory slots; Micro-ATX Form Factor, 9.6 in. x 9.6 in. (244 mm x 244 mm)' },
      { kind: 'manufacturer', url: 'https://storage-asset.msi.com/datasheet/mb/global/PRO-B760M-A-WIFI-DDR4.pdf', checked: CHECKED, note: 'Datasheet: CPU Socket LGA 1700; DDR4. The datasheet does not state a form factor.' },
    ],
  },
  {
    id: 'asus-prime-b550m-k-argb', brand: 'ASUS', model: 'PRIME B550M-K ARGB',
    socket: 'AM4', memoryType: 'DDR4', formFactor: 'Micro-ATX', widthMm: 221,
    sources: [
      { kind: 'manufacturer', url: 'https://www.asus.com/motherboards-components/motherboards/prime/prime-b550m-k-argb/techspec/', checked: FULL_CHECKED, note: 'AMD Socket AM4; 2 x DIMM DDR4; micro-ATX Form Factor, 9.6 inch x 8.7 inch (24.4 cm x 22.1 cm) → widthMm 221' },
    ],
  },
  {
    id: 'asus-prime-b650m-a-wifi-ii', brand: 'ASUS', model: 'PRIME B650M-A WIFI II',
    socket: 'AM5', memoryType: 'DDR5', formFactor: 'Micro-ATX', widthMm: 244,
    sources: [
      { kind: 'manufacturer', url: 'https://www.asus.com/motherboards-components/motherboards/prime/prime-b650m-a-wifi-ii/techspec/', checked: FULL_CHECKED, note: 'AMD Socket AM5; 4 x DIMM DDR5; mATX Form Factor, 9.6 inch x 9.6 inch (24.4 cm x 24.4 cm) → widthMm 244' },
    ],
  },
  {
    id: 'asus-prime-h610m-cs-d4', brand: 'ASUS', model: 'PRIME H610M-CS D4',
    socket: 'LGA1700', memoryType: 'DDR4', formFactor: 'Micro-ATX', widthMm: 193,
    sources: [
      { kind: 'manufacturer', url: 'https://www.asus.com/in/motherboards-components/motherboards/prime/prime-h610m-cs-d4/techspec/', checked: FULL_CHECKED, note: 'Intel Socket LGA1700; 2 x DIMM DDR4; mATX Form Factor, 8.9 inch x 7.6 inch (22.6 cm x 19.3 cm) → widthMm 193' },
    ],
  },
  {
    id: 'asus-prime-b760m-k', brand: 'ASUS', model: 'PRIME B760M-K',
    socket: 'LGA1700', memoryType: 'DDR5', formFactor: 'Micro-ATX', widthMm: 211,
    sources: [
      { kind: 'manufacturer', url: 'https://www.asus.com/motherboards-components/motherboards/prime/prime-b760m-k/techspec/', checked: FULL_CHECKED, note: 'Intel Socket LGA1700; 2 x DIMM DDR5; mATX Form Factor, 9.6 inch x 8.3 inch (24.4cm x 21.1cm) → widthMm 211. The separate B760M-K D4 is a DDR4 board.' },
    ],
  },
  {
    id: 'asus-prime-b860m-k-csm', brand: 'ASUS', model: 'PRIME B860M-K-CSM',
    socket: 'LGA1851', memoryType: 'DDR5', formFactor: 'Micro-ATX', widthMm: 222,
    sources: [
      { kind: 'manufacturer', url: 'https://www.asus.com/motherboards-components/motherboards/prime/prime-b860m-k-csm/techspec/', checked: FULL_CHECKED, note: 'Intel Core Ultra Processors (Series 2), LGA1851; 2 x DIMM DDR5; micro-ATX Form Factor, 9.6 inch x 8.75 inch (24.4cm x 22.2cm) → widthMm 222' },
    ],
  },
];

export const RAM_KITS: RamKit[] = [
  {
    id: 'corsair-cmk16gx4m2b3200c16', brand: 'Corsair', model: 'VENGEANCE® LPX 16GB (2 x 8GB) DDR4 DRAM 3200MHz C16 Memory Kit - Black (CMK16GX4M2B3200C16)', memoryType: 'DDR4',
    sources: [{ kind: 'manufacturer', url: 'https://www.corsair.com/us/en/p/memory/cmk16gx4m2b3200c16/vengeancea-lpx-16gb-2-x-8gb-ddr4-dram-3200mhz-c16-memory-kit-black-cmk16gx4m2b3200c16', checked: CHECKED, note: 'Memory Type: DDR4' }],
  },
  {
    id: 'corsair-cmk32gx5m2b6000c30', brand: 'Corsair', model: 'VENGEANCE® 32GB (2x16GB) DDR5 DRAM Up To 6000MT/s CL30 Memory Kit - Black (CMK32GX5M2B6000C30)', memoryType: 'DDR5',
    sources: [{ kind: 'manufacturer', url: 'https://www.corsair.com/us/en/p/memory/cmk32gx5m2b6000c30/vengeance-32gb-2x16gb-ddr5-dram-6000mt-s-c30-memory-kit-black-cmk32gx5m2b6000c30', checked: CHECKED, note: 'Memory Type: DDR5' }],
  },
  {
    // Added for the budget planner, as a kit that approved Indian retailers stocked when it was added.
    id: 'corsair-cmk16gx4m1e3200c16', brand: 'Corsair', model: 'VENGEANCE® LPX 16GB (1 x 16GB) DDR4 DRAM 3200MHz C16 Memory Kit - Black (CMK16GX4M1E3200C16)', memoryType: 'DDR4',
    sources: [{ kind: 'manufacturer', url: 'https://www.corsair.com/us/en/p/memory/cmk16gx4m1e3200c16/vengeancea-lpx-16gb-1-x-16gb-ddr4-dram-3200mhz-c16-memory-kit-black-cmk16gx4m1e3200c16', checked: PLANNER_CHECKED, note: 'Memory Type: DDR4; 16GB (1 x 16GB) UDIMM; tested speed 3200, tested latency 16. The page lists Intel 300–600 series and AMD 300–500 series platform compatibility; the checker compares memory type only.' }],
  },
  {
    id: 'corsair-cmk16gx5m1e6000z36', brand: 'Corsair', model: 'VENGEANCE® 16GB (1x16GB) DDR5 DRAM 6000MT/s CL36 AMD EXPO & Intel XMP Memory Kit (CMK16GX5M1E6000Z36)', memoryType: 'DDR5',
    sources: [{ kind: 'manufacturer', url: 'https://www.corsair.com/us/en/p/memory/cmk16gx5m1e6000z36/vengeance-16gb-1x16gb-ddr5-dram-6000mts-cl36-amd-expo-intel-xmp-memory-kit-cmk16gx5m1e6000z36', checked: PLANNER_CHECKED, note: 'Memory Type: DDR5; 16GB (1 x 16GB) UDIMM; tested speed 6000, tested latency 36.' }],
  },
  {
    id: 'kingston-kf432c16bb-8', brand: 'Kingston', model: 'FURY 8GB DDR4-3200 CL16 DIMM (KF432C16BB/8)',
    memoryType: 'DDR4',
    sources: [
      { kind: 'manufacturer', url: 'https://www.kingston.com/datasheets/KF432C16BB_8.pdf', checked: FULL_CHECKED, note: 'Datasheet: DDR4-3200 CL16 288-Pin DIMM; 8GB.' },
    ],
  },
  {
    id: 'crucial-ct8g4dfra32a', brand: 'Crucial', model: '8GB DDR4-3200 UDIMM (CT8G4DFRA32A)',
    memoryType: 'DDR4',
    sources: [
      { kind: 'manufacturer', url: 'https://www.crucial.com/memory/ddr4/ct8g4dfra32a', checked: FULL_CHECKED, note: 'Crucial 8GB DDR4-3200 UDIMM.' },
    ],
  },
  {
    id: 'kingston-kf556c40bb-16', brand: 'Kingston', model: 'FURY 16GB DDR5-5600 CL40 DIMM (KF556C40BB-16)',
    memoryType: 'DDR5',
    sources: [
      { kind: 'manufacturer', url: 'https://www.kingston.com/datasheets/KF556C40BB-16.pdf', checked: FULL_CHECKED, note: 'Datasheet: DDR5-5600 CL40 288-Pin DIMM; 16GB.' },
    ],
  },
  {
    id: 'gskill-f4-3200c16s-16gvk', brand: 'G.Skill', model: 'Ripjaws V 16GB (1x16GB) DDR4-3200 CL16 (F4-3200C16S-16GVK)',
    memoryType: 'DDR4',
    sources: [
      { kind: 'manufacturer', url: 'https://www.gskill.com/specification/165/184/1535687484/F4-3200C16S-16GVK-Specification', checked: FULL_CHECKED, note: 'Memory Type DDR4; Capacity 16GB (16GBx1).' },
    ],
  },
  {
    id: 'gskill-f5-6000j3038f16gx2-fx5', brand: 'G.Skill', model: 'Flare X5 32GB (2x16GB) DDR5-6000 CL30 (F5-6000J3038F16GX2-FX5)',
    memoryType: 'DDR5',
    sources: [
      { kind: 'manufacturer', url: 'https://www.gskill.com/product/165/396/1673491242/F5-6000J3038F16GX2-FX5', checked: FULL_CHECKED, note: 'Desktop Memory: Up to DDR5-6000 CL30-38-38-96, 32GB (2x16GB).' },
    ],
  },
  {
    id: 'crucial-ct16g56c46u5', brand: 'Crucial', model: '16GB DDR5-5600 UDIMM (CT16G56C46U5)',
    memoryType: 'DDR5',
    sources: [
      { kind: 'manufacturer', url: 'https://www.crucial.com/memory/ddr5/ct16g56c46u5', checked: FULL_CHECKED, note: 'Crucial 16GB DDR5-5600 UDIMM.' },
    ],
  },
];

export const CASES: PcCase[] = [
  {
    id: 'nzxt-h5-flow-2024', brand: 'NZXT', model: 'H5 Flow (2024)',
    supportedFormFactors: ['E-ATX', 'ATX', 'Micro-ATX', 'Mini-ITX'], maxBoardWidthMm: { 'E-ATX': 277 },
    gpuClearance: [{ maxLengthMm: 410 }, { condition: 'with a front radiator fitted', frontRadiator: true }],
    gpuClearanceNote: 'NZXT documents disagree: the 2024 user manual says up to 425 mm, the specification and product pages say 410 mm. The lower figure is used.',
    supportedPsuFormFactors: ['ATX'],
    sources: [
      { kind: 'manufacturer', url: 'https://support.nzxt.com/hc/en-us/articles/40225168535451-H5-Flow-2024-Specs', checked: CHECKED, note: 'Motherboard Compatibility: E-ATX (Up to 277 mm wide), ATX, Micro-ATX, Mini-ITX. NZXT\'s older H5 Flow manual lists only ATX, Micro-ATX and Mini-ITX with different case dimensions, so the revision matters. Read 2026-12-08: Clearance, GPU Length: Up to 410 mm. NZXT states no reduced figure with a front radiator (up to 360 mm) fitted. The older manual\'s 365 mm belongs to the earlier revision and is not used.' },
      { kind: 'manufacturer', url: 'https://nzxt.com/products/h5-flow', checked: CHECKED, note: 'Motherboard Support: E-ATX (Up to 277 mm), ATX, Micro-ATX, Mini-ITX. Read 2026-12-08: GPU Length: Up to 410 mm; Power Supply Type: ATX.' },
      { kind: 'manufacturer', label: 'user manual', url: 'https://cdn-g.nzxt.com/dl/1724123146-h5-flow-h5-flow-rgb-2024-digital-manual_240401_v1.pdf', checked: EXPANSION_CHECKED, note: 'H5 Flow and H5 Flow RGB 2024 manual: GPU Clearance Up to 425mm. Higher than the 410 mm on the specification and product pages, so it is not used.' },
    ],
  },
  {
    // maxBoardWidthMm is undefined: the manufacturer states no width limit.
    id: 'cooler-master-masterbox-q300l', brand: 'Cooler Master', model: 'MasterBox Q300L Mini Tower PC Case',
    supportedFormFactors: ['Mini-ITX', 'Micro-ATX'],
    gpuClearance: [{ maxLengthMm: 360 }, { condition: 'with a front radiator fitted', frontRadiator: true }],
    supportedPsuFormFactors: ['ATX'],
    sources: [{ kind: 'manufacturer', url: 'https://www.coolermaster.com/en-global/products/masterbox-q300l.html', checked: CHECKED, note: 'Motherboard Support: Mini-ITX, Micro-ATX. No maximum board width is stated. Read 2026-12-08: graphics cards up to a length of 360mm (Clearance - GFX 360mm); Power Supply Support: Bottom Mount, ATX PS2. No reduced figure is stated with a front radiator (up to 240mm) fitted.' }],
  },
  {
    id: 'fractal-design-define-7', brand: 'Fractal Design', model: 'Define 7',
    supportedFormFactors: ['E-ATX', 'ATX', 'Micro-ATX', 'Mini-ITX'], maxBoardWidthMm: { 'E-ATX': 285 },
    gpuClearance: [
      { maxLengthMm: 290, condition: 'Storage Layout' },
      { maxLengthMm: 445, condition: 'Open Layout with a front fan' },
      { maxLengthMm: 470, condition: 'Open Layout' },
      { condition: 'with a front radiator fitted', frontRadiator: true },
    ],
    gpuClearanceNote: 'Fractal documents disagree: the product sheet says 315, 467 and 491 mm where the user guide says 290, 445 and 470 mm. The user guide\'s lower figures are used.',
    supportedPsuFormFactors: ['ATX'],
    sources: [
      { kind: 'manufacturer', url: 'https://www.fractal-design.com/products/cases/define/define-7/', checked: CHECKED, note: 'Motherboard compatibility: E-ATX, ATX, Micro ATX, Mini ITX (Define 7 Black product page). Read 2026-12-08: GPU max length 470 mm; PSU compatibility ATX.' },
      { kind: 'manufacturer', url: 'https://support.fractal-design.com/support/solutions/articles/4000158697-define-7-meshify-2-fitment-of-an-eatx-motherboard', checked: CHECKED, note: 'The Define 7 and Meshify 2 can support EATX motherboards up to 285mm wide. Boards wider than a standard ATX board (244mm) block part of the cable routing grommets.' },
      { kind: 'manufacturer', label: 'user guide', url: 'https://assets.fractal-design.com/files/uxzbxy2o/production/1c1c7c6003846c168c0eba00ab065ae154946a4f.pdf', checked: EXPANSION_CHECKED, note: 'User guide: Power supply type ATX; GPU max length 290 mm storage layout, 470 mm open layout, 445 mm open layout with fan.' },
      { kind: 'manufacturer', label: 'product sheet', url: 'https://assets.fractal-design.com/files/uxzbxy2o/production/852dd68250fda2057eea5ec696e97507d568f1e7.pdf', checked: EXPANSION_CHECKED, note: 'GPU max length: Storage layout 315 mm; Open layout 491 mm (467 mm w/ front fan). Higher than the user guide for the same layouts, so these are not used.' },
    ],
  },
  {
    id: 'corsair-3000d-airflow', brand: 'Corsair', model: '3000D AIRFLOW (CC-9011251-WW)',
    supportedFormFactors: ['ATX', 'Micro-ATX', 'Mini-ITX'],
    gpuClearance: [
      { maxLengthMm: 360 },
      { condition: 'with a front radiator fitted', frontRadiator: true },
    ],
    gpuClearanceNote: 'Corsair\'s manual marks its radiator table "GPU dependent" without giving a card length for any radiator.',
    supportedPsuFormFactors: ['ATX'],
    sources: [
      { kind: 'manufacturer', url: 'https://www.corsair.com/us/en/p/pc-cases/cc-9011251-ww/3000d-airflow-mid-tower-pc-case-black-cc-9011251-ww', checked: FULL_CHECKED, note: 'Maximum GPU Length 360mm; Case Power Supply ATX; Radiator Support - Front 360mm, 280mm, 240mm.' },
      { kind: 'manufacturer', label: 'manual', url: 'https://www.corsair.com/us/en/explorer/diy-builder/cases/3000d-airflow-mid-tower-case/', checked: FULL_CHECKED, note: 'Manual: Maximum GPU length 360mm. Radiator compatibility footnote: *GPU dependent.' },
      { kind: 'manufacturer', label: 'comparison', url: 'https://www.corsair.com/us/en/explorer/diy-builder/cases/3000-series-vs-4000-series-whats-the-difference/', checked: FULL_CHECKED, note: 'Comparison table, CORSAIR 3000 Series: Motherboard Support Mini ITX, Micro ATX, ATX.' },
    ],
  },
  {
    id: 'cooler-master-masterbox-nr200p', brand: 'Cooler Master', model: 'MasterBox NR200P Mini-ITX',
    supportedFormFactors: ['Mini-ITX'],
    gpuClearance: [
      { maxLengthMm: 330, condition: 'including the power connector' },
    ],
    gpuClearanceNote: 'Cooler Master\'s length includes the power connector; the checker compares card length only and does not know where a card\'s connector sits.',
    supportedPsuFormFactors: ['SFX', 'SFX-L'],
    sources: [
      { kind: 'manufacturer', url: 'https://www.coolermaster.com/en-global/products/masterbox-nr200p.html', checked: FULL_CHECKED, note: 'Motherboard Support: Mini-ITX, Mini-DTX; Clearance - GFX L: 330mm (incl. power connector); Power Supply Support: SFX, SFX-L. Vertical mounting is not considered.' },
    ],
  },
  {
    id: 'fractal-design-terra', brand: 'Fractal Design', model: 'Terra',
    supportedFormFactors: ['Mini-ITX'],
    gpuClearance: [
      { maxLengthMm: 322 },
      { maxLengthMm: 200, condition: 'with a 120 mm side radiator' },
    ],
    gpuClearanceNote: 'The side radiator limit comes from the user guide; the front radiator question does not cover it.',
    supportedPsuFormFactors: ['SFX', 'SFX-L'],
    sources: [
      { kind: 'manufacturer', url: 'https://www.fractal-design.com/products/cases/terra-series/terra/terra-silver/', checked: FULL_CHECKED, note: 'Motherboard compatibility m-ITX; PSU compatibility SFX, SFX-L; GPU max length 322 mm.' },
      { kind: 'manufacturer', label: 'user guide', url: 'https://assets.fractal-design.com/files/uxzbxy2o/production/8e13311ba49350bea72a93cfa8d7c70f67b608dc.pdf', checked: FULL_CHECKED, note: 'User guide: Power supply type SFX, SFX-L; GPU max length 322 mm; Side radiator 120 mm (200 mm GPU).' },
    ],
  },
  {
    id: 'fractal-design-north', brand: 'Fractal Design', model: 'North',
    supportedFormFactors: ['ATX', 'Micro-ATX', 'Mini-ITX'],
    gpuClearance: [
      { maxLengthMm: 355 },
      { maxLengthMm: 300, condition: 'with a 360 mm front radiator', frontRadiator: true },
    ],
    gpuClearanceNote: 'Fractal documents disagree: one example build in the user guide allows 325 mm with a radiator, the product page and sheet say 300 mm with a 360 mm front radiator. The lower figure is used.',
    supportedPsuFormFactors: ['ATX'],
    sources: [
      { kind: 'manufacturer', url: 'https://www.fractal-design.com/products/cases/north-series/north/north-charcoal-black/', checked: FULL_CHECKED, note: 'Motherboard compatibility ATX, Micro ATX, Mini ITX; PSU compatibility ATX; up to 355 mm, or up to 300 mm with a 360 mm front radiator.' },
      { kind: 'manufacturer', label: 'product sheet', url: 'https://assets.fractal-design.com/files/uxzbxy2o/production/23a01a08f4b1cecd7b3efda20f85d8dcee09d891.pdf', checked: FULL_CHECKED, note: 'Product sheet: GPU max length 355 mm with front fan mounted / 300 mm with 360 mm front mounted radiator.' },
      { kind: 'manufacturer', label: 'user guide', url: 'https://assets.fractal-design.com/files/uxzbxy2o/production/6f9ccb3a36843c7b3e696a62dfa5e7370db78da7.pdf', checked: FULL_CHECKED, note: 'User guide: GPU max length 355 mm; its all-in-one example build says up to 325 mm possible.' },
    ],
  },
  {
    id: 'nzxt-h3-flow-2025', brand: 'NZXT', model: 'H3 Flow (2025)',
    supportedFormFactors: ['Micro-ATX', 'Mini-ITX'],
    gpuClearance: [
      { maxLengthMm: 377, condition: 'without front fans' },
      { maxLengthMm: 352, condition: 'with front fans' },
      { maxLengthMm: 314, condition: 'with a front radiator and fans', frontRadiator: true },
    ],
    gpuClearanceNote: 'NZXT documents disagree with a front radiator: the specification and product pages say 317 mm, the user manual says 314 mm with a 63 mm thick radiator and fans. The lower figure is used.',
    supportedPsuFormFactors: ['ATX'],
    sources: [
      { kind: 'manufacturer', url: 'https://support.nzxt.com/hc/en-us/articles/40302055730715-H3-Flow-2025-Specs', checked: FULL_CHECKED, note: 'Motherboard Compatibility Micro-ATX, Mini-ITX; GPU Length up to 377 mm (without front fans), 352 mm (with front fans), 317 mm (with front fans + radiator).' },
      { kind: 'manufacturer', url: 'https://nzxt.com/en-intl/products/h3-flow', checked: FULL_CHECKED, note: 'Motherboard Support: Micro-ATX, Mini-ITX; Power Supply Type ATX; GPU clearance 377 / 352 / 317 mm.' },
      { kind: 'manufacturer', label: 'user manual', url: 'https://cdn-g.nzxt.com/dl/H3%20Flow_Digital%20Manual_241225_V1.pdf', checked: FULL_CHECKED, note: 'User manual: GPU Length up to 377 mm (without front fans); up to 314 mm (with 63 mm thick 280 mm AIO and fans installed at the front).' },
    ],
  },
  {
    id: 'fractal-design-pop-mini-air', brand: 'Fractal Design', model: 'Pop Mini Air',
    supportedFormFactors: ['Micro-ATX', 'Mini-ITX'],
    gpuClearance: [
      { maxLengthMm: 365 },
      { maxLengthMm: 310, condition: 'with a front radiator', frontRadiator: true },
    ],
    gpuClearanceNote: 'The radiator figure is from the user guide\'s example build with a 240 mm radiator, the largest the front takes.',
    supportedPsuFormFactors: ['ATX'],
    sources: [
      { kind: 'manufacturer', url: 'https://www.fractal-design.com/products/cases/pop-series/pop-mini-air/pop-mini-air-rgb-black-tg-clear-tint/', checked: FULL_CHECKED, note: 'Motherboard compatibility Micro ATX, Mini ITX; PSU compatibility ATX; GPU max length 365 mm.' },
      { kind: 'manufacturer', label: 'user guide', url: 'https://assets.fractal-design.com/files/uxzbxy2o/production/2805a576bd01092cb18fa1777afd1be6433d05f5.pdf', checked: FULL_CHECKED, note: 'User guide: GPU max length Pop Mini Air - 365 mm; all-in-one build: up to 310 mm possible with front radiator installed (240 mm, push and pull).' },
    ],
  },
  {
    id: 'fractal-design-node-304', brand: 'Fractal Design', model: 'Node 304',
    supportedFormFactors: ['Mini-ITX'],
    gpuClearance: [
      { maxLengthMm: 170, condition: 'with all three drive brackets installed' },
      { maxLengthMm: 310, condition: 'with drive brackets removed' },
    ],
    gpuClearanceNote: 'Fractal documents disagree on how many drive brackets must come out for a 310 mm card (user guide: two trays installed; product sheet: two removed). Cards over 170 mm also limit the power supply to 160 mm long, which is not checked.',
    supportedPsuFormFactors: ['ATX'],
    sources: [
      { kind: 'manufacturer', url: 'https://www.fractal-design.com/products/cases/node-series/node-304/node-304-black/', checked: FULL_CHECKED, note: 'Motherboard compatibility Mini ITX, Mini DTX; PSU compatibility ATX; GPU max length 310 mm.' },
      { kind: 'manufacturer', label: 'user guide', url: 'https://assets.fractal-design.com/files/uxzbxy2o/production/b24fe0620976bd1ccfe258b64ab36b78b6f7c870.pdf', checked: FULL_CHECKED, note: 'User guide: GPU max length 310 mm with two HDD trays installed, 170 mm with three HDD trays installed; Power supply type ATX.' },
      { kind: 'manufacturer', label: 'product sheet', url: 'https://assets.fractal-design.com/files/uxzbxy2o/production/78df4d8ff40f886a8a869ccb44bd9a93ba6c15e5.pdf', checked: FULL_CHECKED, note: 'Product sheet: graphics cards up to 310mm when 2 HDD brackets are removed; cards longer than 170 mm conflict with PSUs longer than 160mm.' },
    ],
  },
];

export const GPUS: Gpu[] = [
  {
    id: 'asus-dual-rtx3050-o6g', brand: 'ASUS', model: 'Dual GeForce RTX™ 3050 OC Edition 6GB GDDR6 (DUAL-RTX3050-O6G)', lengthMm: 201, psuRequirement: { watts: 450, basis: 'recommended' },
    sources: [{ kind: 'manufacturer', url: 'https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx3050-o6g/techspec/', checked: EXPANSION_CHECKED, note: 'Dimensions 201 x 120 x 37 mm; Recommended PSU 450W. ASUS states its wattage recommendation is based on a fully overclocked GPU and CPU system configuration.' }],
  },
  {
    id: 'asus-dual-rtx5060-o8g', brand: 'ASUS', model: 'Dual GeForce RTX™ 5060 8GB GDDR7 OC Edition (DUAL-RTX5060-O8G)', lengthMm: 228, psuRequirement: { watts: 550, basis: 'recommended' },
    sources: [{ kind: 'manufacturer', url: 'https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx5060-o8g/techspec/', checked: EXPANSION_CHECKED, note: 'Dimensions 228 x 123 x 50 mm; Recommended PSU 550W. ASUS states its wattage recommendation is based on a fully overclocked GPU and CPU system configuration.' }],
  },
  {
    id: 'sapphire-pulse-rx-9060-xt-oc-16gb', brand: 'Sapphire', model: 'PULSE AMD Radeon™ RX 9060 XT OC 16GB (11350-03-20G)', lengthMm: 240, psuRequirement: { watts: 450, basis: 'minimum' },
    sources: [{ kind: 'manufacturer', url: 'https://www.sapphiretech.com/en/consumer/pulse-radeon-rx-9060-xt-16g-gddr6', checked: EXPANSION_CHECKED, note: 'Dimension: 240(L) X 111.25(W) X 46.08(H)mm. System Requirement: Minimum 450 Watt Power Supply. Sapphire publishes this as a minimum; it gives no separate recommended figure.' }],
  },
  {
    id: 'sparkle-arc-b580-titan-oc', brand: 'Sparkle', model: 'Intel® Arc™ B580 TITAN OC 12GB (SB580T-12GOC)', lengthMm: 315, psuRequirement: { watts: 600, basis: 'required' },
    sources: [{ kind: 'manufacturer', url: 'https://www.sparkle.com.tw/files/20241203213858182.pdf', checked: EXPANSION_CHECKED, note: 'Spec sheet: Dimension 315 x 117 x 44mm. Requirements: 600W or greater PSU with 1x 8-pin PCIe power connector.' }],
  },
  {
    id: 'asus-prime-rtx5070-o12g', brand: 'ASUS', model: 'Prime GeForce RTX™ 5070 OC Edition 12GB GDDR7 (PRIME-RTX5070-O12G)', lengthMm: 304, psuRequirement: { watts: 750, basis: 'recommended' },
    sources: [{ kind: 'manufacturer', url: 'https://www.asus.com/motherboards-components/graphics-cards/prime/prime-rtx5070-o12g/techspec/', checked: EXPANSION_CHECKED, note: 'Dimensions 304 x 126 x 50 mm; Recommended PSU 750W. ASUS states its wattage recommendation is based on a fully overclocked GPU and CPU system configuration.' }],
  },
  {
    id: 'sapphire-pulse-rx-9070-xt', brand: 'Sapphire', model: 'PULSE AMD Radeon™ RX 9070 XT 16GB (11348-03-20G)', lengthMm: 320, psuRequirement: { watts: 750, basis: 'minimum' },
    sources: [{ kind: 'manufacturer', url: 'https://www.sapphiretech.com/en/consumer/pulse-radeon-rx-9070-xt-16g-gddr6', checked: EXPANSION_CHECKED, note: 'Dimension: 320(L)X 120.25(W)X 61.6 (H)mm. Minimum 750 Watt Power Supply. Sapphire publishes this as a minimum; it gives no separate recommended figure.' }],
  },
  {
    id: 'sapphire-nitro-plus-rx-9070-xt', brand: 'Sapphire', model: 'NITRO+ AMD Radeon™ RX 9070 XT OC 16GB (11348-01-20G)', lengthMm: 330.8, psuRequirement: { watts: 850, basis: 'minimum' },
    sources: [{ kind: 'manufacturer', url: 'https://www.sapphiretech.com/en/consumer/nitro-radeon-rx-9070-xt-16g-gddr6', checked: EXPANSION_CHECKED, note: 'Dimension: 330.8(L)X 128.5(W)X 65.68 (H)mm. Minimum 850 Watt Power Supply. Sapphire publishes this as a minimum; it gives no separate recommended figure.' }],
  },
  {
    id: 'asus-tuf-rtx5080-o16g', brand: 'ASUS', model: 'TUF Gaming GeForce RTX™ 5080 16GB GDDR7 OC Edition (TUF-RTX5080-O16G-GAMING)', lengthMm: 348, psuRequirement: { watts: 850, basis: 'recommended' },
    sources: [{ kind: 'manufacturer', url: 'https://www.asus.com/motherboards-components/graphics-cards/tuf-gaming/tuf-rtx5080-o16g-gaming/techspec/', checked: EXPANSION_CHECKED, note: 'Dimensions 348 x 146 x 72 mm; Recommended PSU 850W. ASUS states its wattage recommendation is based on a fully overclocked GPU and CPU system configuration.' }],
  },
  {
    id: 'asus-rog-astral-rtx5090-o32g', brand: 'ASUS', model: 'ROG Astral GeForce RTX™ 5090 32GB GDDR7 OC Edition (ROG-ASTRAL-RTX5090-O32G-GAMING)', lengthMm: 357.6, psuRequirement: { watts: 1000, basis: 'recommended' },
    sources: [{ kind: 'manufacturer', url: 'https://rog.asus.com/graphics-cards/graphics-cards/rog-astral/rog-astral-rtx5090-o32g-gaming/spec/', checked: EXPANSION_CHECKED, note: 'Dimensions 357.6 x 149.3 x 76 mm; Recommended PSU 1000W. ASUS states its wattage recommendation is based on a fully overclocked GPU and CPU system configuration. ASUS\'s general PSU calculator page says 1200W or higher for the RTX 5090 series (its table shows 1000W to 1200W by processor); this card\'s own figure is used.' }],
  },
  {
    id: 'asus-rog-matrix-rtx5090-30th', brand: 'ASUS', model: 'ROG Matrix Platinum GeForce RTX™ 5090 30th Anniversary Edition', lengthMm: 370.3, psuRequirement: { watts: 1200, basis: 'recommended', note: 'ASUS writes this as 1200W+, meaning 1200 W or higher. For the card\'s 800 W dual-power mode, which needs an advanced BTF motherboard, ASUS\'s calculator shows 1600 W; that mode is not checked.' },
    sources: [{ kind: 'manufacturer', url: 'https://rog.asus.com/graphics-cards/graphics-cards/rog-matrix/rog-matrix-rtx5090-p32g-30th/spec/', checked: EXPANSION_CHECKED, note: 'Dimensions 370.3 x 150.5 x 77.3 mm; Recommended PSU 1200W+. ASUS states its wattage recommendation is based on a fully overclocked GPU and CPU system configuration.' },
      { kind: 'manufacturer', label: 'PSU calculator', url: 'https://rog.asus.com/event/psu/asus-power-supply-calculator/global/index.html', checked: EXPANSION_CHECKED, note: 'GeForce RTX 5090: Recommended PSU wattage is 1200W or higher. Its table shows 1600W for the RTX 5090 at 800W.' }],
  },
];

export const PSUS: Psu[] = [
  {
    id: 'corsair-cv450', brand: 'Corsair', model: 'CV Series™ CV450 (CP-9020209)', wattageW: 450, formFactor: 'ATX',
    sources: [{ kind: 'manufacturer', url: 'https://www.corsair.com/us/en/p/psu/cp-9020209-na/cv-series-cv450-450-watt-80-plus-bronze-certified-psu-cp-9020209-na', checked: EXPANSION_CHECKED, note: 'PSU Wattage 450 Watts; PSU Form Factor ATX.' }],
  },
  {
    id: 'cooler-master-mwe-bronze-550-v3', brand: 'Cooler Master', model: 'MWE Bronze 550 V3 230V (MPE-5501-ACABW-3B)', wattageW: 550, formFactor: 'ATX',
    sources: [{ kind: 'manufacturer', url: 'https://www.coolermaster.com/en-global/products/mwe-bronze-550-v3-230v.html', checked: EXPANSION_CHECKED, note: 'Form Factor ATX; Watts 550W.' }],
  },
  {
    id: 'corsair-cx650', brand: 'Corsair', model: 'CX Series CX650 (CP-9020278)', wattageW: 650, formFactor: 'ATX',
    sources: [{ kind: 'manufacturer', url: 'https://www.corsair.com/us/en/p/psu/cp-9020278-na/cx-series-cx650-650-watt-80-plus-bronze-atx-power-supply-cp-9020278-na', checked: EXPANSION_CHECKED, note: 'Continuous Power 650 Watts; PSU Form Factor ATX.' }],
  },
  {
    id: 'corsair-rm750e', brand: 'Corsair', model: 'RMe Series™ RM750e (CP-9020262)', wattageW: 750, formFactor: 'ATX',
    sources: [{ kind: 'manufacturer', url: 'https://www.corsair.com/us/en/p/psu/cp-9020262-na/rme-series-rm750e-fully-modular-low-noise-atx-power-supply-cp-9020262-na', checked: EXPANSION_CHECKED, note: 'Continuous Power 750 Watts. Form factor from the page title, "Fully Modular Low-Noise ATX Power Supply"; the page has no separate form factor field.' }],
  },
  {
    id: 'corsair-sf750', brand: 'Corsair', model: 'SF Series SF750 Platinum (CP-9020284)', wattageW: 750, formFactor: 'SFX',
    sources: [{ kind: 'manufacturer', url: 'https://www.corsair.com/ww/en/p/psu/cp-9020284-in/sf-series-sf750-fully-modular-80-plus-platinum-sfx-power-supply-in-cp-9020284-in', checked: EXPANSION_CHECKED, note: 'Continuous Power 750 Watts; PSU Form Factor SFX.' }],
  },
  {
    id: 'seasonic-focus-gx-850-atx31', brand: 'Seasonic', model: 'FOCUS GX-850 ATX 3.1', wattageW: 850, formFactor: 'ATX',
    sources: [{ kind: 'manufacturer', url: 'https://seasonic.com/focus-gx-atx-3-1/', checked: EXPANSION_CHECKED, note: 'FOCUS GX ATX 3.1, 850 W: Total continuous power 850 W; Form Factor ATX/EPS, entered as ATX. The separately listed v5 series is a different product.' }],
  },
  {
    id: 'cooler-master-v850-sfx-gold', brand: 'Cooler Master', model: 'V850 SFX Gold (MPY-8501-SFHAGV)', wattageW: 850, formFactor: 'SFX',
    sources: [{ kind: 'manufacturer', url: 'https://www.coolermaster.com/en-global/products/v850-sfx-gold.html', checked: EXPANSION_CHECKED, note: 'Form Factor SFX; Watts 850W.' }],
  },
  {
    id: 'asus-rog-loki-sfx-l-1000w-platinum', brand: 'ASUS', model: 'ROG LOKI SFX-L 1000W Platinum', wattageW: 1000, formFactor: 'SFX-L',
    sources: [{ kind: 'manufacturer', url: 'https://rog.asus.com/power-supply-units/rog-loki/rog-loki-1000p-sfx-l-gaming-model/spec/', checked: EXPANSION_CHECKED, note: 'Intel Form Factor SFX-L; Total Output 1000W.' }],
  },
  {
    id: 'corsair-rm1000x', brand: 'Corsair', model: 'RMx Series RM1000x (CP-9020271)', wattageW: 1000, formFactor: 'ATX',
    sources: [{ kind: 'manufacturer', url: 'https://www.corsair.com/ww/en/p/psu/cp-9020271-in/rmx-series-rm1000x-fully-modular-power-supply-in-cp-9020271-in', checked: EXPANSION_CHECKED, note: 'Continuous Power 1000 Watts. Form factor from the page category "ATX Power Supplies (PSUs)" and its guide text "Fully Modular ATX Power Supply"; the page has no separate form factor field.' }],
  },
  {
    id: 'nzxt-c1200-gold-atx31', brand: 'NZXT', model: 'C1200 Gold ATX 3.1', wattageW: 1200, formFactor: 'ATX',
    sources: [{ kind: 'manufacturer', url: 'https://nzxt.com/en-intl/products/c1200-gold-atx', checked: EXPANSION_CHECKED, note: 'Wattage: 1200 W; Form Factor ATX.' }],
  },
];
