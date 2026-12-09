// Price catalogue for the budget planner.
// Data only: no logic lives here. Every entry is keyed by an id from compatibility-catalogue.ts, so no product is described twice.
// There is one record for each of the 60 products. The planner reads all six categories.
//
// Data policy:
// - Prices were read from the product pages of the approved Indian retailers listed in APPROVED_RETAILERS on RESEARCHED,
//   except those in NOT_CONSULTED. Pages were found through each retailer's sitemap and read as its robots.txt allows.
// - Only IN-STOCK listings of the exact catalogue model (or the exact variant named in `variant`) are observations.
//   Every other listing seen of that product or a close variant is kept under `rejected` with the reason.
// - One observation per retailer: where a retailer lists the same product twice, the lower price is counted.
// - Where a case is sold in several colours, one named colour is priced: the one with the most in-stock listings.
// - Amazon.in and Flipkart third-party marketplace listings are not approved sources and are never counted.
// - min, max and median are stored with the record and are checked against the observations by the tests.
// - A model with no usable observation is `unverified`: it is excluded from budget results, never given a guessed price.
// - Prices are a snapshot, not live prices. They are listed prices in rupees (INR); shipping and bank offers are not included.

export const RESEARCHED = '2026-12-08';

export const APPROVED_RETAILERS = ['MD Computers', 'PrimeABGB', 'Vedant Computers', 'EliteHubs', 'Computech Store', 'PC Studio'] as const;
export type Retailer = (typeof APPROVED_RETAILERS)[number];

/** Approved retailers that supplied no observations on RESEARCHED because their pages were not read, and why. */
export const NOT_CONSULTED: { retailer: Retailer; reason: string }[] = [
  { retailer: 'MD Computers', reason: 'Refused (HTTP 403) the request for its product sitemap.' },
  { retailer: 'EliteHubs', reason: 'Asks automated agents to identify themselves with a signed bot identity or a registered agent profile, which this research did not have.' },
];

export type Observation = {
  retailer: Retailer;
  url: string;
  listing: string; // the listing title, as shown on the page
  productCode?: string; // the manufacturer part number or SKU shown on the page
  priceInr: number;
  availability: 'in-stock';
  observed: string; // ISO date the page was read
};

export type RejectedListing = {
  retailer: Retailer | 'Amazon.in';
  url: string;
  listing: string;
  priceInr?: number;
  availability: 'in-stock' | 'out-of-stock';
  reason: string;
};

export type PriceStats = { min: number; median: number; max: number };

export type VerifiedPrice = {
  status: 'verified';
  productId: string;
  variant?: string; // set when the price is for one named variant of the catalogue model
  observations: Observation[];
  stats: PriceStats;
  /**
   * Set when a single in-stock price is more than 25% above every one of at least two other listings of the same model.
   * The price is still the one observed; this says to treat it with caution.
   */
  unusuallyHigh?: string;
  rejected: RejectedListing[];
};

export type UnverifiedReason = 'not-listed' | 'out-of-stock-only' | 'variant-ambiguous' | 'different-model';

export type UnverifiedPrice = {
  status: 'unverified';
  productId: string;
  reason: UnverifiedReason;
  explanation: string;
  rejected: RejectedListing[];
};

export type PriceRecord = VerifiedPrice | UnverifiedPrice;

const AT = RESEARCHED;
const seen = (retailer: Retailer, url: string, listing: string, priceInr: number, productCode?: string): Observation => ({ retailer, url, listing, productCode, priceInr, availability: 'in-stock', observed: AT });

export const PRICE_RECORDS: PriceRecord[] = [
  // ── CPUs ──
  {
    status: 'unverified', productId: 'amd-ryzen-5-7600', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/amd-ryzen-5-7600-processor-with-radeon-graphics-100-100001015box/', listing: 'AMD Ryzen 5 7600 Processor With Radeon Graphics 100-100001015BOX', priceInr: 19390, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/amd-ryzen-5-7600-processor', listing: 'AMD Ryzen 5 7600 Processor With Radeon Graphics', priceInr: 19199, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/amd-ryzen-5-7600-gaming-desktop-processor/', listing: 'Amd Ryzen 5 7600 Desktop Processor with Radeon Graphics(100-100001015BOX)', priceInr: 19850, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/amd-ryzen-5-7600-processor/', listing: 'AMD Ryzen 5 7600 AM5 Desktop Processor (5.1 GHz / 6 Cores / 12 Threads)', priceInr: 18298, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'amd-ryzen-5-5600x',
    observations: [
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/amd-ryzen-5-5600x-desktop-processor-6-cores-12-threads-3-7ghz/', 'AMD Ryzen 5 5600X Desktop Processor (6 Cores/12 Threads/3.7GHz)', 14384, '100-100000065BOX'),
      seen('Vedant Computers', 'https://www.vedantcomputers.com/amd-ryzen-5-5600x-processor-100-100000065box', 'AMD Ryzen 5 5600X Processor', 14550, '100-100000065BOX'),
      seen('PC Studio', 'https://www.pcstudio.in/product/amd-ryzen-5-5600x-processor/', 'Amd Ryzen 5 5600X Processor', 14800, '100-100000065BOX'),
    ],
    stats: { min: 14384, median: 14550, max: 14800 },
    rejected: [
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/amd-ryzen-5-5600x-desktop-processor-6-cores-12-threads-3-7ghz-oem-pack-with-stock-cooler-100-100000065/', listing: 'AMD Ryzen 5 5600X Desktop Processor (6 Cores/12 Threads/3.7GHz) OEM Pack with Stock Cooler 100-100000065', priceInr: 13758, availability: 'out-of-stock', reason: 'OEM or tray pack, a different product from the retail box; also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/amd-ryzen-5-5600x-oem-processor-100-100000065mpk', listing: 'AMD Ryzen 5 5600X OEM Processor (6 Cores, 12 Threads, Max. Boost Clock Up To 4.6GHz, AM4 Socket and 35MB Cache)', priceInr: 12550, availability: 'out-of-stock', reason: 'OEM or tray pack, a different product from the retail box; also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/amd-ryzen-5-5600x-oem-desktop-processor/', listing: 'AMD Ryzen 5 5600X OEM Desktop Processor (100-100000065MPK)', priceInr: 12300, availability: 'out-of-stock', reason: 'OEM or tray pack, a different product from the retail box; also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/amd-ryzen-5-5600x-oem-processor/', listing: 'AMD Ryzen 5 5600X OEM Processor (6 Cores, 12 Threads, Max. Boost Clock Up To 4.6GHz, AM4 Socket and 35MB Cache)', priceInr: 13699, availability: 'in-stock', reason: 'OEM or tray pack, a different product from the retail box' },
    ],
  },
  {
    status: 'unverified', productId: 'intel-core-i5-13400f', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/intel-core-i5-13400f-2-5ghz-ten-core-lga1700-processor-bx8071513400f/', listing: 'Intel Core i5 13400F 2.5GHz Ten Core LGA1700 Processor BX8071513400F', priceInr: 12399, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/intel-core-i5-13400f-processor', listing: 'Intel Core i5-13400F Processor (20M Cache, up to 4.60 GHz)', priceInr: 17470, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/intel-core-i5-13400f-13th-generation-desktop-processor/', listing: 'Intel Core I5 13400F 13th Generation Desktop Processor', priceInr: 12050, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/intel-core-i5-13400f/', listing: 'Intel Core i5-13400F LGA1700 Desktop Processor (4.60 GHz / 10 Cores / 16 Threads)', priceInr: 17399, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'amd-ryzen-5-5600',
    observations: [
      seen('Computech Store', 'https://computechstore.in/product/amd-ryzen-5-5600-desktop-processor/', 'AMD Ryzen 5 5600 AM4 Desktop Processor (4.4 GHz / 6 Cores / 12 Threads)', 12889, '100-100000927BOX'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/amd-ryzen-5-5600-am4-desktop-processor-6-cores-12-threads-100-100000927box/', 'AMD Ryzen 5 5600 AM4 Desktop Processor 6 Cores 12 Threads 100-100000927BOX', 13020, '100-100000927BOX'),
      seen('Vedant Computers', 'https://www.vedantcomputers.com/amd-ryzen-5-5600-processor-100-100000927box', 'AMD Ryzen 5 5600 Processor', 13200, '100-100000927BOX'),
      seen('PC Studio', 'https://www.pcstudio.in/product/amd-ryzen-5-5600-desktop-processor-up-to-3-5ghz/', 'Amd Ryzen 5 5600 Desktop Processor (Up To 3.5Ghz)', 13200, '100-100000927BOX'),
    ],
    stats: { min: 12889, median: 13110, max: 13200 },
    rejected: [
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/amd-ryzen-5-5600-desktop-processor-6-cores-12-threads-3-5ghz-100-100000927box/', listing: 'AMD Ryzen 5 5600 Desktop Processor (6 Cores/12 Threads/3.5GHz) OEM Pack with No Stock Cooler', priceInr: 12140, availability: 'out-of-stock', reason: 'OEM or tray pack, a different product from the retail box; also out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'amd-ryzen-5-5600g',
    observations: [
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/amd-ryzen-5-5600g-desktop-processor-integrated-radeon-graphics-100-100000252box/', 'AMD Ryzen 5 5600G Processor with Radeon Graphics 100-100000252BOX', 19220, '100-100000252BOX'),
      seen('Vedant Computers', 'https://www.vedantcomputers.com/amd-ryzen-5-5600g-processor-100-100000252box', 'AMD Ryzen 5 5600G Processor With Radeon Graphics', 20500, '100-100000252BOX'),
    ],
    stats: { min: 19220, median: 19860, max: 20500 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/amd-ryzen-5-5600g-processor-with-radeon-graphics/', listing: 'AMD Ryzen 5 5600G Processor With Radeon Graphics', priceInr: 16500, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'amd-ryzen-5-7500f',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/amd-ryzen-5-7500f-desktop-processor/', 'AMD Ryzen 5 7500F Desktop Processor (100-100000597BOX)', 14980, '100-100000597BOX'),
      seen('Vedant Computers', 'https://www.vedantcomputers.com/amd-ryzen-5-7500f-100-000000597box', 'AMD Ryzen 5 7500F Processor (6 Cores, 12 Threads, Max. Boost Clock Up To 5GHz, AM5 Socket and 38MB Cache)', 14989, '100-000000597BOX'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/amd-ryzen-5-7500f-7th-generation-processor-6-cores-12-threads-100-100000597box/', 'AMD Ryzen 5 7500F 7th Generation Processor 6 Cores 12 Threads 100-100000597BOX', 15217, '100-100000597BOX'),
    ],
    stats: { min: 14980, median: 14989, max: 15217 },
    rejected: [],
  },
  {
    status: 'verified', productId: 'amd-ryzen-5-9600x',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/amd-ryzen-5-9600x-desktop-processor/', 'AMD Ryzen 5 9600X Desktop Processor (100-100001405WOF)', 19000, '100-100001405WOF'),
      seen('Vedant Computers', 'https://www.vedantcomputers.com/amd-ryzen-5-9600x-100-100001405wof', 'AMD Ryzen 5 9600X Processor with Radeon Graphics (6 Cores, 12 Threads, Max. Boost Clock Up To 5.4GHz, AM5 Socket and 38MB Cache)', 19690, '100-100001405WOF'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/amd-ryzen-5-9600x-3-9-ghz-6-core-am5-processor-100-100001405wof/', 'AMD Ryzen 5 9600X 3.9 GHz 6-Core AM5 Processor 100-100001405WOF', 19840, '100-100001405WOF'),
    ],
    stats: { min: 19000, median: 19690, max: 19840 },
    rejected: [],
  },
  {
    status: 'verified', productId: 'intel-core-i3-12100f',
    observations: [
      seen('Computech Store', 'https://computechstore.in/product/intel-core-i3-12100f-processor/', 'Intel Core i3-12100F LGA1700 Desktop Processor (4.30 GHz / 4 Cores / 8 Threads)', 10489, 'BX8071512100F'),
      seen('PC Studio', 'https://www.pcstudio.in/product/intel-core-i3-12100f-desktop-processor-12m-cache-up-to-4-30ghz/', 'Intel Core I3-12100F Desktop Processor (12M Cache, Up To 4.30Ghz) (BX8071512100F)', 10570, 'BX8071512100F'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/intel-core-i3-12100f-12th-gen-alder-lake-quad-core-desktop-processor-bx8071512100f/', 'Intel Core i3-12100F 12th Gen Alder Lake Quad-Core Desktop Processor BX8071512100F', 10571, 'BX8071512100F'),
    ],
    stats: { min: 10489, median: 10570, max: 10571 },
    rejected: [
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/intel-core-i3-12100f-processor', listing: 'Intel Core i3-12100F Processor (12M Cache, up to 4.30 GHz)', priceInr: 9199, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'intel-core-i5-12400f',
    observations: [
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/intel-core-i5-12400f-12th-gen-alder-lake-6-core-2-5-ghz-lga-1700-desktop-processor-bx8071512400f/', 'Intel Core i5-12400F 12th Gen Alder Lake 6-Core 2.5 GHz LGA 1700 Desktop Processor BX8071512400F', 14260, 'BX8071512400F'),
      seen('PC Studio', 'https://www.pcstudio.in/product/intel-core-i5-12400f-processor/', 'Intel Core i5-12400F Processor', 14300, 'BX8071512400F'),
      seen('Vedant Computers', 'https://www.vedantcomputers.com/intel-core-i5-12400f-processor', 'Intel Core i5-12400F Processor (18M Cache, up to 4.40 GHz)', 14490, 'BX8071512400F'),
    ],
    stats: { min: 14260, median: 14300, max: 14490 },
    rejected: [],
  },
  {
    status: 'verified', productId: 'intel-core-ultra-5-225f',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/intel-core-ultra-5-225f-desktop-processor-20m-cache-up-to-4-90-ghz/', 'Intel Core Ultra 5 225F Desktop Processor (20M Cache, Up to 4.90 GHz)', 13150, 'BX80768225F'),
      seen('Vedant Computers', 'https://www.vedantcomputers.com/intel-core-ultra-5-225f-bx80768225f', 'Intel Core Ultra 5 Processor 225F (20M Cache, up to 4.90 GHz)', 13389, 'BX80768225F'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/intel-core-ultra-5-225f-processor-bx80768225f/', 'Intel Core Ultra 5 225F Processor BX80768225F', 13640, 'BX80768225F'),
    ],
    stats: { min: 13150, median: 13389, max: 13640 },
    rejected: [],
  },

  // ── Motherboards ──
  {
    status: 'unverified', productId: 'asus-rog-strix-b650-a-gaming-wifi', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-rog-strix-b650-a-gaming-wifi-am5-atx-motherboard/', listing: 'Asus Rog Strix B650-A Gaming Wifi AM5 ATX Motherboard', priceInr: 31500, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'asus-rog-strix-b650e-i-gaming-wifi', reason: 'not-listed',
    explanation: 'The one retailer consulted that lists this board shows it out of stock with no price.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-rog-strix-b650e-i-gaming-wifi-am5-mini-itx-motherboard/', listing: 'Asus Rog Strix B650E-I Gaming Wifi AM5 Mini-ITX Motherboard', availability: 'out-of-stock', reason: 'Out of stock, no price shown' },
    ],
  },
  {
    status: 'unverified', productId: 'asus-rog-maximus-z790-extreme', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-rog-maximus-z790-extreme-lga1700-eatx-motherboard/', listing: 'Asus Rog Maximus Z790 Extreme LGA1700 EATX Motherboard (ROG-MAXIMUS-Z790-EXTREME)', priceInr: 103900, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'msi-mag-b550-tomahawk', reason: 'variant-ambiguous',
    explanation: 'No in-stock listing is for the exact MAG B550 TOMAHAWK. The in-stock listings are for the WIFI board, which is treated as a different model.',
    rejected: [
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/msi-mag-b550-tomahawk-amd-b550-motherboard/', listing: 'MSI MAG B550 TOMAHAWK AMD Motherboard', priceInr: 16438, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/msi-mag-b550-tomahawk-max-wifi-motherboard/', listing: 'MSI MAG B550 Tomahawk MAX WIFI Motherboard', priceInr: 17700, availability: 'out-of-stock', reason: 'Different model (WIFI or MAX variant); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/msi-mag-b550-tomahawk-wifi-ddr4-atx-motherboard/', listing: 'MSI MAG B550 Tomahawk WIFI DDR4 ATX Motherboard', priceInr: 20460, availability: 'in-stock', reason: 'Different model (WIFI or MAX variant)' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/msi-mag-b550-tomahawk-max-wifi-motherboard', listing: 'MSI MAG B550 Tomahawk Max Wifi Motherboard', priceInr: 17675, availability: 'out-of-stock', reason: 'Different model (WIFI or MAX variant); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/msi-mag-b550-tomahawk-motherboard', listing: 'MSI MAG B550 Tomahawk Motherboard', priceInr: 18970, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/msi-mag-b550-tomahawk-wifi', listing: 'MSI MAG B550 Tomahawk Wifi Motherboard', priceInr: 18690, availability: 'in-stock', reason: 'Different model (WIFI or MAX variant)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/msi-mag-b550-tomahawk-wifi-am4-atx-motherboard/', listing: 'MSI MAG B550 Tomahawk WiFi AM4 ATX Motherboard', priceInr: 18900, availability: 'in-stock', reason: 'Different model (WIFI or MAX variant)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/msi-mag-b550-tomahawk-max-wifi-am4-atx-motherboard/', listing: 'Msi Mag B550 Tomahawk Max Wifi Am4 Atx Motherboard (MAG-B550-TOMAHAWK-MAX-WIFI)', priceInr: 18000, availability: 'out-of-stock', reason: 'Different model (WIFI or MAX variant); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/msi-mag-b550-tomahawk-motherboard/', listing: 'Msi Mag B550 Tomahawk Motherboard', priceInr: 16300, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'msi-pro-b760m-a-wifi-ddr4',
    observations: [
      seen('Vedant Computers', 'https://www.vedantcomputers.com/msi-pro-b760m-a-wifi-ddr4-motherboard', 'MSI Pro B760M-A Wifi DDR4 Motherboard', 15190),
      seen('PC Studio', 'https://www.pcstudio.in/product/msi-pro-b760m-a-wifi-ddr4-lga1700-matx-motherboard/', 'Msi Pro B760M-A Wifi Ddr4 Lga1700 Matx Motherboard (PRO-B760M-A-WIFI-DDR4)', 15200, 'PRO-B760M-A-WIFI-DDR4'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/msi-pro-b760m-a-wifi-ddr4-proseries-motherboard/', 'MSI PRO B760M-A WiFi DDR4 ProSeries Motherboard', 16740, 'PRO B760M-A WiFi DDR4'),
    ],
    stats: { min: 15190, median: 15200, max: 16740 },
    rejected: [],
  },
  {
    status: 'verified', productId: 'asus-prime-b550m-k-argb',
    observations: [
      seen('Computech Store', 'https://computechstore.in/product/fasus-prime-b550m-k-argb/', 'Asus Prime B550M-K ARGB M-ATX Motherboard', 7938, 'PRIME-B550M-K-ARGB'),
      seen('PC Studio', 'https://www.pcstudio.in/product/asus-prime-b550m-k-argb-am4-micro-atx-motherboard/', 'Asus Prime B550M-K Argb AM4 Micro Atx Motherboard (PRIME-B550M-K-ARGB)', 8800, 'PRIME-B550M-K-ARGB'),
    ],
    stats: { min: 7938, median: 8369, max: 8800 },
    rejected: [
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/asus-prime-b550m-k-amd-b550-motherboard/', listing: 'ASUS Prime B550M-K AMD B550 Motherboard', priceInr: 7567, availability: 'out-of-stock', reason: 'Different model (non-ARGB board); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-prime-b550m-k-argb', listing: 'Asus Prime B550M-K ARGB Motherboard', priceInr: 6950, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-prime-b550m-k-motherboard', listing: 'Asus Prime B550M-K Motherboard', priceInr: 8570, availability: 'out-of-stock', reason: 'Different model (non-ARGB board); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-prime-b550m-k-motherboard/', listing: 'Asus Prime B550M-K Motherboard', priceInr: 10900, availability: 'out-of-stock', reason: 'Different model (non-ARGB board); also out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'asus-prime-b650m-a-wifi-ii',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/asus-prime-b650m-a-wifi-ii-am5-micro-atx-motherboard/', 'Asus Prime B650M-A Wifi II Am5 Micro Atx Motherboard (PRIME-B650M-A-WIFI-II)', 15600, 'PRIME-B650M-A-WIFI-II'),
    ],
    stats: { min: 15600, median: 15600, max: 15600 },
    rejected: [
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/asus-tuf-gaming-b650m-a-wifi-amd-ryzen-b650-am5-micro-atx-motherboard/', listing: 'ASUS Prime B650M-A WIFI II AMD Ryzen B650 Gaming Motherboard', priceInr: 16100, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-prime-b650m-a-wifi-ii-motherboard', listing: 'Asus Prime B650M-A Wifi II Motherboard', priceInr: 16010, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-prime-b650m-a-wifi-motherboard', listing: 'Asus Prime B650M-A Wifi Motherboard', priceInr: 18030, availability: 'out-of-stock', reason: 'Different model (not the WIFI II board); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-prime-b650m-a-wifi-am5-matx-motherboard/', listing: 'Asus Prime B650M-A Wifi AM5 MATX Motherboard (PRIME-B650M-A-WIFI)', priceInr: 18200, availability: 'out-of-stock', reason: 'Different model (not the WIFI II board); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-prime-b650m-a-ax-am5-matx-motherboard/', listing: 'Asus Prime B650M-A AX AM5 MATX Motherboard (PRIME-B650M-A-AX)', availability: 'out-of-stock', reason: 'Different model (not the WIFI II board); also out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'asus-prime-h610m-cs-d4',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/asus-prime-h610m-cs-d4-lga1700-micro-atx-motherboard/', 'Asus Prime H610M-CS D4 LGA1700 Micro-ATX Motherboard (PRIME H610M-CS D4)', 6050, 'PRIME H610M-CS D4'),
      seen('Computech Store', 'https://computechstore.in/product/asus-prime-h610m-cs-d4/', 'Asus Prime H610M-CS D4 Intel Motherboard Supports Intel 12th, 13th & 14th Gen Processors', 6249, 'PRIME-H610M-CS-D4'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/asus-prime-h610m-cs-d4-motherboard/', 'ASUS Prime H610M-CS D4 Motherboard', 6386, 'PRIME H610M-CS D4'),
    ],
    stats: { min: 6050, median: 6249, max: 6386 },
    rejected: [
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-prime-h610m-cs-d4-motherboard', listing: 'Asus Prime H610M-CS D4 Motherboard', priceInr: 6040, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-prime-h610m-cs', listing: 'Asus Prime H610M-CS Motherboard', availability: 'out-of-stock', reason: 'Different model (DDR5 board); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-prime-h610m-cs-lga1700-micro-atx-ddr5-motherboard/', listing: 'Asus Prime H610M-CS Lga1700 Micro Atx Ddr5 Motherboard (PRIME-H610M-CS)', priceInr: 6750, availability: 'in-stock', reason: 'Different model (DDR5 board)' },
    ],
  },
  {
    status: 'verified', productId: 'asus-prime-b760m-k',
    observations: [
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/asus-prime-b760m-k-ddr5-motherboard/', 'Asus Prime B760M-K DDR5 B760 Motherboard', 8432, 'Prime B760M-K DDR5'),
      seen('PC Studio', 'https://www.pcstudio.in/product/asus-prime-b760m-k-ddr5-lga1700-micro-atx-motherboard/', 'Asus Prime B760M-K Ddr5 Lga1700 Micro Atx Motherboard (PRIME-B760M-K)', 10000, 'PRIME-B760M-K'),
    ],
    stats: { min: 8432, median: 9216, max: 10000 },
    rejected: [
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/asus-prime-b760m-k-d4-m-atx-ddr4-motherboard/', listing: 'Asus Prime B760M-K D4 M-ATX DDR4 Motherboard', priceInr: 9486, availability: 'in-stock', reason: 'Different model (DDR4 board)' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-prime-b760m-k-ddr5', listing: 'Asus Prime B760M-K Motherboard', priceInr: 10250, availability: 'out-of-stock', reason: 'Ambiguous: the listing does not say whether it is the DDR4 or DDR5 board; also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-prime-b760m-k-d4-lga1700-matx-motherboard/', listing: 'Asus Prime B760M-K D4 Lga1700 Matx Motherboard (PRIME-B760M-K-D4)', availability: 'out-of-stock', reason: 'Different model (DDR4 board); also out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'asus-prime-b860m-k-csm',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/asus-prime-b860m-k-csm-lga1851-micro-atx-motherboard/', 'Asus Prime B860M-K-CSM LGA1851 Micro-ATX Motherboard', 11900, 'PRIME B860M-K-CSM'),
    ],
    stats: { min: 11900, median: 11900, max: 11900 },
    rejected: [],
  },

  // ── RAM kits ──
  {
    status: 'unverified', productId: 'corsair-cmk16gx4m2b3200c16', reason: 'not-listed',
    explanation: 'No retailer consulted lists this exact 2 x 8GB part number.',
    rejected: [
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-vengeance-lpx-16gb-8gbx2-ddr4-dram-3200mhz-c16-memory-kit-black-cmk16gx4m2z3200c16', listing: 'Corsair Vengeance LPX 16GB (8GBX2) DDR4 3200MHz C16 RAM - Black', priceInr: 7050, availability: 'out-of-stock', reason: 'Different part number (CMK16GX4M2Z3200C16); also out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'corsair-cmk32gx5m2b6000c30', reason: 'not-listed',
    explanation: 'No retailer consulted lists this exact CL30 kit. Other timings are different products.',
    rejected: [
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/corsair-vengeance-cmk32gx5m2b6000c40/', listing: 'Corsair Vengeance 32GB (16GBx2) DDR5 6000MHz Desktop RAM (Black)', priceInr: 56981, availability: 'in-stock', reason: 'Different model (another timing or revision of the 32GB DDR5-6000 kit)' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/corsair-vengeance-32gb-2x16gb-ddr5-6000mhz-c40-black-memory-kit-cmk32gx5m2b6000c40/', listing: 'Corsair Vengeance 32GB (2x16GB) DDR5 6000MHz C40 Black Memory Kit CMK32GX5M2B6000C40', priceInr: 37500, availability: 'out-of-stock', reason: 'Different model (another timing or revision of the 32GB DDR5-6000 kit); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-vengeance-32gb-16gbx2-ddr5-dram-6000mhz-c40-memory-kit-black-cmk32gx5m2b6000c40', listing: 'Corsair Vengeance 32GB (16GBX2) DDR5 6000MHz C40 RAM - Black', priceInr: 9550, availability: 'out-of-stock', reason: 'Different model (another timing or revision of the 32GB DDR5-6000 kit); also out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'corsair-cmk16gx4m1e3200c16',
    observations: [
      seen('Vedant Computers', 'https://www.vedantcomputers.com/corsair-vengeance-lpx-16gb-16gbx1-ddr4-dram-3200mhz-c16-memory-kit-black-cmk16gx4m1e3200c16', 'Corsair Vengeance LPX 16GB (16GBX1) DDR4 3200MHz C16 RAM - Black', 12940, 'CMK16GX4M1E3200C16'),
    ],
    stats: { min: 12940, median: 12940, max: 12940 },
    rejected: [],
  },
  {
    status: 'verified', productId: 'corsair-cmk16gx5m1e6000z36',
    observations: [
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/corsair-vengeance-16gb-16gbx1-ddr5-6000mhz-cl36-desktp-memory-cmk16gx5m1e6000z36/', 'Corsair Vengeance 16GB (16GBX1) DDR5 6000MHz CL36 Desktp Memory CMK16GX5M1E6000Z36', 28419, 'CMK16GX5M1E6000Z36'),
      seen('Vedant Computers', 'https://www.vedantcomputers.com/corsair-vengeance-16gbx1-6000mhz-cmk16gx5m1e6000z36', 'Corsair Vengeance 16GB (16GBX1) DDR5 6000MHz CL36 RAM - Grey', 28989, 'CMK16GX5M1E6000Z36'),
    ],
    stats: { min: 28419, median: 28704, max: 28989 },
    rejected: [],
  },
  {
    status: 'unverified', productId: 'kingston-kf432c16bb-8', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/kingston-fury-beast-8gb-8gbx1-ddr4-3200mhz-black/', listing: 'Kingston Fury Beast 8GB (8GBx1) Ddr4 3200MHz (Black) (Kf432c16bb-8)', priceInr: 9150, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/kingston-fury-beast-8gb-ddr4-3200mhz-288pin-dimm-memory-module-kf432c16bb-8/', listing: 'Kingston Fury Beast 8GB DDR4 3200MHz 288pin DIMM Memory Module KF432C16BB/8', priceInr: 6259, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/kingston-fury-beast-8gb-ddr4-3200mhz-288pin-dimm-memory-module-kf432c16bb-8wp/', listing: 'Kingston Fury Beast 8GB DDR4 3200MHz 288pin DIMM Memory Module KF432C16BB/8WP', priceInr: 6259, availability: 'out-of-stock', reason: 'Different part number (KF432C16BB/8WP); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/kingston-fury-beast-1x8gb-3200mhz-ddr4-kf432c16bb-8wp', listing: 'Kingston Fury Beast 8GB (1x8GB) 3200MHz DDR4 RAM', priceInr: 7518, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/kingston-fury-beast-8gb-1x8gb-3200mhz-ddr4-memory-kf432c16bb-8', listing: 'Kingston Fury Beast 8GB (1x8GB) 3200MHz DDR4 RAM', priceInr: 6777, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'crucial-ct8g4dfra32a', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/crucial-8gb-1x8gb-desktop-ddr4-3200-mhz-udimm-memory-ct8g4dfra32a/', listing: 'Crucial 8GB (1x8GB) Desktop DDR4 3200 MHz UDIMM Memory CT8G4DFRA32A', priceInr: 1499, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'kingston-kf556c40bb-16',
    observations: [
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/kingston-fury-beast-16gb-5600mhz-cl40-ddr5-ram-kf556c40bb-16/', 'Kingston Fury Beast 16GB 5600MHz CL40 DDR5 RAM KF556C40BB-16', 30668, 'KF556C40BB-16'),
    ],
    stats: { min: 30668, median: 30668, max: 30668 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/kingston-fury-beast-16gb-16gbx1-ddr5-5600mhz-desktop-ram/', listing: 'Kingston Fury Beast 16GB (16Gbx1) DDR5 5600MHz Desktop RAM (KF556C40BB-16)', priceInr: 4850, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/kingston-fury-beast-32gb-16gbx2-ddr5-5600mhz-desktop-ram/', listing: 'Kingston Fury Beast 32GB (16GBx2) Ddr5 5600MHz Desktop Ram (KF556C40BBK2-32)', priceInr: 20500, availability: 'out-of-stock', reason: 'Different model (another capacity, speed or RGB part number); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/kingston-fury-beast-rgb-16gb-16gbx1-ddr5-5600mhz-desktop-ram-black-kf556c40bba-16/', listing: 'Kingston Fury Beast RGB 16GB (16GBx1) DDR5 5600MHz Desktop RAM (Black) KF556C40BBA-16', priceInr: 6933, availability: 'out-of-stock', reason: 'Different model (another capacity, speed or RGB part number); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/kingston-fury-beast-rgb-16gb-16gbx1-ddr5-5600mhz-white-desktop-ram-kf556c40bwa-16/', listing: 'Kingston Fury Beast RGB 16GB (16GBx1) DDR5 5600MHz White Desktop RAM KF556C40BWA-16', priceInr: 6933, availability: 'out-of-stock', reason: 'Different model (another capacity, speed or RGB part number); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/kingston-fury-beast-32gb-16gb-x2-ddr5-5600mhz-memory-kf556c40bbk2-32/', listing: 'Kingston Fury Beast 32GB (16GB x2) DDR5 5600MHz Memory KF556C40BBK2/32', priceInr: 20027, availability: 'out-of-stock', reason: 'Different model (another capacity, speed or RGB part number); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/kingston-fury-beast-16gb-16gbx1-ddr5-5600mhz-desktop-ram-memory-kf556c36bbde-16/', listing: 'Kingston Fury Beast 16GB 5200MHz CL36 DDR5 RAM KF552C36BBE-16', priceInr: 27661, availability: 'in-stock', reason: 'Different model (another capacity, speed or RGB part number)' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/kingston-fury-beast-32gb-32gbx1-ddr5-5600mhz-desktop-ram-memory-kf556c40bb2-32/', listing: 'Kingston Fury Beast 32GB (32GBx1) DDR5 5600MHz Desktop RAM Memory KF556C40BB2-32', priceInr: 55924, availability: 'in-stock', reason: 'Different model (another capacity, speed or RGB part number)' },
    ],
  },
  {
    status: 'verified', productId: 'gskill-f4-3200c16s-16gvk',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/gskill-ripjaws-v-16gb-16x1-ddr4-3200mhz-desktop-ram/', 'GSkill Ripjaws V 16Gb (16Gb X 1) Ddr4 3200Mhz Desktop Ram (F4-3200C16S-16GVK)', 12300, 'F4-3200C16S-16GVK'),
    ],
    stats: { min: 12300, median: 12300, max: 12300 },
    rejected: [
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/g-skill-ripjawsv-f4-3200c16s-16gvk-16-gb-ddr4-ram-memory/', listing: 'G.Skill RipjawsV F4-3200C16S-16GVK 16 GB DDR4 RAM Memory', priceInr: 12152, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/g-skill-ripjaws-v-16gb-16gbx1-ddr4-3200mhz-memory-f4-3200c16s-16gvk', listing: 'G.Skill Ripjaws V 16GB (16GBX1) DDR4 3200MHz RAM', priceInr: 12400, availability: 'in-stock', reason: 'Ambiguous identity: the listing shows no part number' },
    ],
  },
  {
    status: 'unverified', productId: 'gskill-f5-6000j3038f16gx2-fx5', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/g-skill-flare-x5-32gb-16gb-x-2-ddr5-6000mhz-desktop-ram-matte-black/', listing: 'G.Skill Flare X5 32Gb (16Gbx2) Ddr5 6000MHz Desktop Ram (Matte Black) (F5-6000J3636F16GX2-FX5)', priceInr: 58450, availability: 'in-stock', reason: 'Different model (another capacity, timing or part number)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/g-skill-flare-x5-series-ddr5-ram-amd-expo-xmp-3-0-32gb-1x32gb-6000mt-s-cl38/', listing: 'G.Skill Flare X5 32GB 6000MHz CL38 DDR5 RAM (AMD Expo)', priceInr: 54300, availability: 'in-stock', reason: 'Different model (another capacity, timing or part number)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/g-skill-flare-x5-64gb-32gbx2-ddr5-6000mhz-desktop-ram/', listing: 'G Skill Flare X5 64Gb (32Gbx2) DDR5 6000Mhz Desktop RAM (F5-6000J3636F32GX2-FX5)', priceInr: 126000, availability: 'in-stock', reason: 'Different model (another capacity, timing or part number)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/gskill-flare-x5-32gb-16gbx2-ddr5-6000mhz-desktop-ram/', listing: 'GSkill Flare X5 32Gb (16Gbx2) Ddr5 6000Mhz Desktop Ram (F5-6000J3038F16GX2-FX5)', priceInr: 46500, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/gskill-flare-x5-32gb-16gbx2-ddr5-6000mhz-desktop-ram-matte-black/', listing: 'GSkill Flare X5 32Gb (16Gbx2) DDR5 6000MHz Desktop Ram (Matte Black) (F5-6000J3648D16GX2-FX5)', priceInr: 11900, availability: 'out-of-stock', reason: 'Different model (another capacity, timing or part number); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/gskill-flare-x5-32gb-16gbx2-ddr5-6000mhz-desktop-ram-2/', listing: 'GSkill Flare X5 32GB (16GBX2) DDR5 6000MHz Desktop RAM (F5-6000J3036F16GX2-FX5)', priceInr: 11750, availability: 'out-of-stock', reason: 'Different model (another capacity, timing or part number); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/g-skill-flare-x5-32gb-2x16gb-6000mhz-ddr5-memory-f5-6000j3238f16gx2-fx5/', listing: 'G.Skill Flare X5 32GB (2x16GB) 6000MHz DDR5 Memory F5-6000J3238F16GX2-FX5', priceInr: 10600, availability: 'out-of-stock', reason: 'Different model (another capacity, timing or part number); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/g-skill-flare-x5-32gb-2x16gb-6000mhz-ddr5-memory-f5-6000j3038f16gx2-fx5/', listing: 'G.Skill Flare X5 32GB (2x16GB) 6000MHz DDR5 Memory F5-6000J3038F16GX2-FX5', priceInr: 13700, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/g-skill-flare-x5-64gb-2x32gb-6000mhz-ddr5-memory-f5-6000j3040g32gx2-fx5/', listing: 'G.Skill Flare X5 64GB (2x32GB) 6000MHz DDR5 Memory F5-6000J3040G32GX2-FX5', priceInr: 21899, availability: 'out-of-stock', reason: 'Different model (another capacity, timing or part number); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/g-skill-flare-x5-32gb-16gbx2-ddr5-6000mhz-matte-black-memory-f5-6000j3636f16gx2-fx5/', listing: 'G.Skill Flare X5 32GB (16GBx2) DDR5 6000MHz (Matte Black) Memory F5-6000J3636F16GX2-FX5', priceInr: 10999, availability: 'out-of-stock', reason: 'Different model (another capacity, timing or part number); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/gskill-flare-x5-32gb-16gbx1-ddr5-6000mhz-memory-f5-6000j3038f16gh1-fx5', listing: 'G.Skill Flare X5 16GB (16GBX1) DDR5 6000MHz CL30 RAM', priceInr: 30434, availability: 'in-stock', reason: 'Different model (another capacity, timing or part number)' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/gskill-flare-x5-32gb-16gbx2-ddr5-6000mhz-memory-f5-6000j3038f16gh2-fx5', listing: 'G.Skill Flare X5 32GB (16GBX2) DDR5 6000MHz CL30 RAM', priceInr: 61728, availability: 'in-stock', reason: 'Different model (another capacity, timing or part number)' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/gskill-flare-x5-32gb-ddr5-6000mhz-f5-6000j3648d16gx2-fx5', listing: 'G.Skill Flare X5 32GB (16GBX2) DDR5 6000MHz RAM', priceInr: 40400, availability: 'out-of-stock', reason: 'Different model (another capacity, timing or part number); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/gskill-flare-x5-32gb-16gbx2-ddr5-6000mhz-memory-f5-6000j3038f16gx2-fx5', listing: 'G.Skill Flare X5 32GB (16GBX2) DDR5 6000MHz RAM', priceInr: 40790, availability: 'out-of-stock', reason: 'Different model (another capacity, timing or part number); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/gskill-flare-x5-32gb-16gbx2-ddr5-6000mhz-memory-f5-6000j3636f16gx2-fx5', listing: 'G.Skill Flare X5 32GB (16GBX2) DDR5 6000MHz RAM', priceInr: 29300, availability: 'out-of-stock', reason: 'Different model (another capacity, timing or part number); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/gskill-flare-x5-32gbx2-ddr5-6000mhz-f5-6000j3040g32gx2-fx5', listing: 'G.Skill Flare X5 64GB (32GBX2) DDR5 6000MHz RAM', priceInr: 59280, availability: 'out-of-stock', reason: 'Different model (another capacity, timing or part number); also out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'crucial-ct16g56c46u5', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/crucial-16gb-ddr5-5600mhz-16gbx1-desktop-ram/', listing: 'Crucial 16Gb Ddr5 5600MHz (16Gbx1) Desktop Ram (CT16G56C46U5)', priceInr: 7000, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },

  // ── Cases ──
  {
    status: 'verified', productId: 'nzxt-h5-flow-2024', variant: 'White, CC-H52FW-01',
    observations: [
      seen('Vedant Computers', 'https://www.vedantcomputers.com/nzxt-h5-flow-cc-h52fw-01', 'NZXT H5 Flow Mid Tower Cabinet - White', 7270, 'CC-H52FW-01'),
      seen('PC Studio', 'https://www.pcstudio.in/product/nzxt-h5-flow-2024-edition-eatx-mid-tower-cabinet-white/', 'NZXT H5 Flow 2024 Edition E-ATX Mid Tower Cabinet White (CC-H52FW-01)', 7280, 'CC-H52FW-01'),
    ],
    stats: { min: 7270, median: 7275, max: 7280 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/nzxt-h5-flow-rgb-2024-edition-eatx-mid-tower-cabinet-white/', listing: 'NZXT H5 Flow RGB 2024 E-ATX Mid Tower Cabinet White (CC-H52FW-R1)', priceInr: 8900, availability: 'in-stock', reason: 'RGB variant, a different product from the H5 Flow' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/nzxt-h5-flow-rgb-2024-edition-eatx-mid-tower-cabinet-black/', listing: 'NZXT H5 Flow RGB 2024 Edition E-ATX Mid Tower Cabinet Black (CC-H52FB-R1)', priceInr: 10000, availability: 'in-stock', reason: 'RGB variant, a different product from the H5 Flow' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/nzxt-h5-flow-compact-mid-tower-atx-cabinet-black/', listing: 'NZXT H5 Flow Compact Mid Tower ATX Cabinet Black (CC-H52FB-01)', priceInr: 7780, availability: 'out-of-stock', reason: 'Different variant (black); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/nzxt-h5-flow-e-atx-mid-tower-cabinet-white/', listing: 'Nzxt H5 Flow E-Atx Mid Tower Cabinet (White) (CC-H51FW-01)', priceInr: 6700, availability: 'out-of-stock', reason: 'Different model (earlier H5 Flow revision); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/nzxt-h5-flow-rgb-atx-mid-tower-cabinet-black/', listing: 'Nzxt H5 Flow Rgb Atx Mid Tower Cabinet (Black) (CC-H51FB-R1)', priceInr: 10000, availability: 'in-stock', reason: 'RGB variant, a different product from the H5 Flow' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/nzxt-h5-flow-rgb-atx-mid-tower-cabinet-white/', listing: 'Nzxt H5 Flow Rgb Atx Mid Tower Cabinet (White) (CC-H51FW-R1)', priceInr: 10000, availability: 'in-stock', reason: 'RGB variant, a different product from the H5 Flow' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/nzxt-h5-flow-e-atx-mid-tower-cabinet-black/', listing: 'Nzxt H5 Flow E-Atx Mid Tower Cabinet (Black) (CC-H51FB-01)', priceInr: 6700, availability: 'out-of-stock', reason: 'Different model (earlier H5 Flow revision); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/nzxt-h5-flow-2024-case-black/', listing: 'NZXT H5 Flow 2024 Compact ATX Mid-Tower PC Gaming Case (Black)', priceInr: 6999, availability: 'in-stock', reason: 'Different variant (black)' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/nzxt-h5-flow-e-atx-cabinet/', listing: 'NZXT H5 Flow (E-ATX) Mid Tower Cabinet (White)', priceInr: 6080, availability: 'out-of-stock', reason: 'Different model (earlier H5 Flow revision); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/nzxt-h5-flow-rgb-2024-all-white/', listing: 'NZXT H5 Flow RGB 2024 Edition ATX Mid Tower Chassis (All White)', priceInr: 8849, availability: 'in-stock', reason: 'RGB variant, a different product from the H5 Flow' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/nzxt-h5-flow-rgb-cabinet-white/', listing: 'NZXT H5 Flow RGB (ATX) Mid Tower Cabinet (White)', priceInr: 9999, availability: 'out-of-stock', reason: 'RGB variant, a different product from the H5 Flow; also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/nzxt-h5-flow-compact-mid-tower-airflow-black-cabinet-cc-h51fb-01/', listing: 'NZXT H5 Flow Compact Mid-Tower Airflow Black Cabinet CC-H51FB-01', priceInr: 7499, availability: 'out-of-stock', reason: 'Different model (earlier H5 Flow revision); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/nzxt-h5-flow-compact-mid-tower-airflow-white-cabinet-cc-h51fw-01/', listing: 'NZXT H5 Flow Compact Mid-Tower Airflow White Cabinet CC-H51FW-01', priceInr: 7499, availability: 'out-of-stock', reason: 'Different model (earlier H5 Flow revision); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/nzxt-h5-flow-2024-edition-e-atx-mid-tower-case-cabinet-cc-h52fb-01/', listing: 'Nzxt H5 Flow 2024 Edition E-ATX Mid Tower Case Cabinet CC-H52FB-01', priceInr: 6254, availability: 'out-of-stock', reason: 'Ambiguous: the listing does not identify the white CC-H52FW-01; also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/nzxt-h5-flow-compact-mid-tower-atx-cabinet-white-cc-h52fw-01/', listing: 'NZXT H5 Flow Compact Mid Tower ATX Cabinet White CC-H52FW-01', priceInr: 4340, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/nzxt-h5-flow-rgb-compact-atx-mid-tower-cabinet-black-cc-h52fb-r1/', listing: 'NZXT H5 Flow RGB Compact ATX Mid Tower Cabinet Black CC-H52FB-R1', priceInr: 10726, availability: 'in-stock', reason: 'RGB variant, a different product from the H5 Flow' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/nzxt-h5-flow-cc-h52fb-01', listing: 'NZXT H5 Flow Mid Tower Cabinet - Black', priceInr: 7690, availability: 'out-of-stock', reason: 'Different variant (black); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/nzxt-h5-flow-mid-tower-cabinet-black-cc-h51fb-01', listing: 'NZXT H5 Flow Mid Tower Cabinet - Black', priceInr: 6860, availability: 'out-of-stock', reason: 'Different variant (black); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/nzxt-h5-flow-mid-tower-cabinet-white-cc-h51fw-01', listing: 'NZXT H5 Flow Mid Tower Cabinet - White', priceInr: 7100, availability: 'out-of-stock', reason: 'Ambiguous: the listing does not identify the white CC-H52FW-01; also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/nzxt-h5-flow-rgb-mid-tower-cabinet-black-cc-h51fb-r1', listing: 'NZXT H5 Flow RGB Mid Tower Cabinet - Black', priceInr: 10315, availability: 'out-of-stock', reason: 'RGB variant, a different product from the H5 Flow; also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/nzxt-h5-flow-rgb-cc-h52fb-r1', listing: 'NZXT H5 Flow RGB Mid Tower Cabinet - Black', priceInr: 10360, availability: 'out-of-stock', reason: 'RGB variant, a different product from the H5 Flow; also out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'cooler-master-masterbox-q300l', reason: 'different-model',
    explanation: 'The retailers consulted list only the Q300L V3, which is a different model.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/cooler-master-q300l-v3-m-atx-240mm-cabinet-black-q300lv3-kgnn-s00/', listing: 'Cooler Master Q300L V3 M-ATX 240mm Cabinet Black (Q300LV3-KGNN-S00)', priceInr: 4080, availability: 'in-stock', reason: 'Different model (V3)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/cooler-master-q300l-v3-m-atx-240mm-cabinet-white-q300lv3-wgnn-s00/', listing: 'Cooler Master Q300L V3 M-ATX 240mm Cabinet White (Q300LV3-WGNN-S00)', priceInr: 4180, availability: 'in-stock', reason: 'Different model (V3)' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/cooler-master-q300lv3-kgnn-s00', listing: 'Cooler Master Q300L V3 mATX Cabinet - Black', priceInr: 4090, availability: 'in-stock', reason: 'Different model (V3)' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/cooler-master-q300lv3-wgnn-s00', listing: 'Cooler Master Q300L V3 mATX Cabinet - White', priceInr: 4170, availability: 'in-stock', reason: 'Different model (V3)' },
    ],
  },
  {
    status: 'verified', productId: 'fractal-design-define-7', variant: 'Black Solid, FD-C-DEF7A-01',
    observations: [
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-define-7-atx-mid-tower-case-fd-c-def7a-01/', 'Fractal Design Define 7 ATX Mid Tower Case FD-C-DEF7A-01', 23490, 'FD-C-DEF7A-01'),
    ],
    stats: { min: 23490, median: 23490, max: 23490 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/fractal-design-define-7-e-atx-mid-tower-cabinet-white/', listing: 'Fractal Design Define 7 E-Atx Mid Tower Cabinet (White) (FD-C-DEF7A-09)', priceInr: 19000, availability: 'out-of-stock', reason: 'Different variant (not the Black Solid FD-C-DEF7A-01); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/fractal-design-define-7-dark-atx-mid-tower-cabinet/', listing: 'Fractal Design Define 7 Dark Atx Mid Tower Cabinet (Fd-C-Def7A-03)', priceInr: 16500, availability: 'out-of-stock', reason: 'Different variant (not the Black Solid FD-C-DEF7A-01); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/fractal-design-define-7-dark-case/', listing: 'Fractal Design Define 7 TG Dark Tint ATX Mid Tower Case (Black)', priceInr: 22464, availability: 'in-stock', reason: 'Different variant (not the Black Solid FD-C-DEF7A-01)' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-define-7-clear-e-atx-mid-tower-white-cabinet-tempered-glass-side-panel-fd-c-def7a-06/', listing: 'Fractal Design DEFINE 7 CLEAR (E-ATX) Mid Tower White Cabinet With Tempered Glass Side Panel FD-C-DEF7A-06', priceInr: 21490, availability: 'out-of-stock', reason: 'Different variant (not the Black Solid FD-C-DEF7A-01); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-define-7-clear-tempered-glass-mid-tower-case-black-white-fd-c-def7a-05/', listing: 'Fractal Design Define 7 Clear Tempered Glass Mid Tower Case Black-White FD-C-DEF7A-05', priceInr: 21490, availability: 'out-of-stock', reason: 'Different variant (not the Black Solid FD-C-DEF7A-01); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-define-7-mid-tower-case-white-fd-c-def7a-09/', listing: 'Fractal Design Define 7 Mid-Tower Case White FD-C-DEF7A-09', priceInr: 20090, availability: 'out-of-stock', reason: 'Different variant (not the Black Solid FD-C-DEF7A-01); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-define-7-dark-atx-mid-tower-case-fd-c-def7a-03/', listing: 'Fractal Design Define 7 Dark ATX Mid Tower Case FD-C-DEF7A-03', priceInr: 24990, availability: 'out-of-stock', reason: 'Different variant (not the Black Solid FD-C-DEF7A-01); also out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'corsair-3000d-airflow', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-3000d-airflow-si-edition-atx-mid-tower-cabinet-white/', listing: 'Corsair 3000D Airflow SI Edition Atx Mid Tower Cabinet (White) (CC-9011253-WW)', priceInr: 6000, availability: 'in-stock', reason: 'Different variant (SI Edition)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-3000d-airflow-mid-tower-atx-cabinet-with-tempered-glass-side-panel-white/', listing: 'Corsair 3000D Airflow Mid-Tower Atx Cabinet With Tempered Glass Side Panel White (CC-9011252-WW)', priceInr: 7060, availability: 'out-of-stock', reason: 'Different variant (colour); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-3000d-airflow-mid-tower-atx-cabinet-with-tempered-glass-side-panel-black/', listing: 'Corsair 3000D Airflow Mid-Tower Atx Cabinet With Tempered Glass Side Panel Black( CC-9011251-WW)', priceInr: 6850, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-3000d-rgb-airflow-mid-tower-atx-cabinet-with-tempered-glass-side-panel-white/', listing: 'Corsair 3000D Rgb Airflow Mid-Tower Atx Cabinet With Tempered Glass Side Panel White(CC-9011256-WW)', priceInr: 7950, availability: 'out-of-stock', reason: 'Different variant (RGB model); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-3000d-rgb-airflow-mid-tower-atx-cabinet-with-tempered-glass-side-panel/', listing: 'Corsair 3000D Rgb Airflow Mid-Tower Atx Cabinet With Tempered Glass Side Panel (CC-9011255-WW)', priceInr: 8550, availability: 'out-of-stock', reason: 'Different variant (RGB model); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-3000d-airflow-si-edition-atx-mid-tower-cabinet-black/', listing: 'Corsair 3000D Airflow SI Edition Atx Mid Tower Cabinet (Black) (CC-9011254-WW)', priceInr: 5500, availability: 'out-of-stock', reason: 'Different variant (SI Edition); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/corsair-3000d-airflow-si-white/', listing: 'Corsair 3000D Airflow SI Edition (ATX) Mid Tower Cabinet (White)', priceInr: 4999, availability: 'out-of-stock', reason: 'Different variant (SI Edition); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/corsair-3000d-rgb-airflow-white/', listing: 'Corsair 3000D RGB Airflow Mid-Tower (ATX) Cabinet (White)', priceInr: 7495, availability: 'in-stock', reason: 'Different variant (RGB model)' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/corsair-3000d-rgb-airflow-black/', listing: 'Corsair 3000D RGB Airflow Mid-Tower (ATX) Cabinet (Black)', priceInr: 8360, availability: 'in-stock', reason: 'Different variant (RGB model)' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/corsair-3000d-airflow-si-black/', listing: 'Corsair 3000D Airflow SI Edition (ATX) Mid Tower Cabinet (Black)', priceInr: 4799, availability: 'out-of-stock', reason: 'Different variant (SI Edition); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/corsair-3000d-rgb-airflow-mid-tower-atx-cabinet-black-cc-9011255-ww/', listing: 'Corsair 3000D RGB Airflow Mid-Tower (ATX) Cabinet (Black) CC-9011255-WW', priceInr: 9238, availability: 'in-stock', reason: 'Different variant (RGB model)' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/corsair-3000d-rgb-airflow-mid-tower-atx-cabinet-white-cc-9011256-ww/', listing: 'Corsair 3000D RGB Airflow Mid-Tower (ATX) Cabinet (White) CC-9011256-WW', priceInr: 9614, availability: 'in-stock', reason: 'Different variant (RGB model)' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/corsair-3000d-airflow-mid-tower-atx-cabinet-white-cc-9011252-ww/', listing: 'Corsair 3000D Airflow Mid-Tower (ATX) Cabinet (White) CC-9011252-WW', priceInr: 7048, availability: 'out-of-stock', reason: 'Different variant (colour); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/corsair-3000d-airflow-tempered-glass-mid-tower-black-cabinet-cc-9011254-ww/', listing: 'Corsair 3000D Airflow Tempered Glass Mid-Tower Black Cabinet CC-9011254-WW', priceInr: 3899, availability: 'out-of-stock', reason: 'Different variant (colour); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-3000d-airflow-mid-tower-atx-case-black-cc-9011251-ww', listing: 'Corsair 3000D Airflow Mid-Tower ATX Case - Black', priceInr: 6665, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-3000d-airflow-mid-tower-atx-case-white-cc-9011252-ww', listing: 'Corsair 3000D Airflow Mid-Tower ATX Case - White', priceInr: 4090, availability: 'out-of-stock', reason: 'Different variant (colour); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-3000d-rgb-airflow-tempered-glass-mid-tower-atx-case-black-cc-9011255-ww', listing: 'Corsair 3000D RGB Airflow Tempered Glass Mid-Tower ATX Case - Black', priceInr: 8365, availability: 'out-of-stock', reason: 'Different variant (RGB model); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-3000d-rgb-airflow-tempered-glass-mid-tower-atx-case-white-cc-9011256-ww', listing: 'Corsair 3000D RGB Airflow Tempered Glass Mid-Tower ATX Case - White', priceInr: 4989, availability: 'out-of-stock', reason: 'Different variant (RGB model); also out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'cooler-master-masterbox-nr200p', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/cooler-master-masterbox-nr200p-cabinet-black/', listing: 'Cooler Master Masterbox Nr200P Cabinet (Black) (Mcb-Nr200P-Kgnn-S00)', priceInr: 7780, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/cooler-master-masterbox-nr200p-cabinet-white/', listing: 'Cooler Master Masterbox Nr200P Cabinet (White) (Mcb-Nr200P-Wgnn-S00)', priceInr: 8900, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/cooler-master-masterbox-nr200p-v2-mini-itx-cabinet-white-grey/', listing: 'Cooler Master MasterBox NR200P V2 Mini ITX Cabinet White/Grey (NR200PV2-WCNN-S00)', availability: 'out-of-stock', reason: 'Different model (V2 or Max); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/cooler-master-masterbox-nr200p-v2-mini-itx-cabinet-black/', listing: 'Cooler Master MasterBox NR200P V2 Mini ITX Cabinet (Black) (NR200PV2-KCNN-S00)', availability: 'out-of-stock', reason: 'Different model (V2 or Max); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/cooler-master-masterbox-nr200p-max-m-itx-mini-tower-cabinet-black/', listing: 'Cooler Master Masterbox Nr200P Max (M-Itx) Mini Tower Cabinet (Black) (Nr200P-Mcnn85-Sl0)', priceInr: 28500, availability: 'out-of-stock', reason: 'Different model (V2 or Max); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/cooler-master-atx-power-supply-bracket-for-the-masterbox-nr200-nr200p-black/', listing: 'Cooler Master Atx Power Supply Bracket For The Masterbox Nr200 & Nr200P (Black) (Mca-Nr200C-Kpsu00)', priceInr: 1700, availability: 'out-of-stock', reason: 'Different product (accessory); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/cooler-master-atx-power-supply-bracket-for-the-masterbox-nr200-nr200p-white/', listing: 'Cooler Master Atx Power Supply Bracket For The Masterbox Nr200 & Nr200P (White) (Mca-Nr200C-Wpsu00)', priceInr: 1800, availability: 'out-of-stock', reason: 'Different product (accessory); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/cooler-master-masterbox-nr200p-white/', listing: 'Cooler Master MasterBox NR200P Cabinet (White)', priceInr: 8299, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/cooler-master-masterbox-nr200p-cabinet-black/', listing: 'Cooler Master MasterBox NR200P Cabinet (Black) MCB-NR200P-KGNN-S00', priceInr: 7780, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/cooler-master-masterbox-nr200p-cabinet-white/', listing: 'Cooler Master MasterBox NR200P Cabinet (White)', priceInr: 8020, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/cooler-master-nr200p-max-mini-tower-cabinet-nr200p-mcnn85-sl0', listing: 'Cooler Master NR200P Max Mini Tower Cabinet', priceInr: 27495, availability: 'out-of-stock', reason: 'Different model (V2 or Max); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/cooler-master-masterbox-nr200p-mini-itx-black-mcb-nr200p-kgnn-s00', listing: 'Cooler Master MasterBox NR200P Mini ITX - Black', priceInr: 7780, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/cooler-master-masterbox-nr200p-mini-itx-white-mcb-nr200p-wgnn-s00', listing: 'Cooler Master MasterBox NR200P Mini ITX - White', priceInr: 8020, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'fractal-design-terra', variant: 'Jade, FD-C-TER1N-03',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/fractal-design-terra-mini-itx-cabinet-jade/', 'Fractal Design Terra Mini Itx Cabinet (Jade) (FD-C-TER1N-03)', 25900, 'FD-C-TER1N-03'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-terra-mini-itx-cabinet-jade-fd-c-ter1n-03/', 'Fractal Design Terra Mini-ITX Cabinet Jade FD-C-TER1N-03', 27390, 'FD-C-TER1N-03'),
    ],
    stats: { min: 25900, median: 26645, max: 27390 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/fractal-design-terra-mini-itx-cabinet-graphite/', listing: 'Fractal Design Terra Mini Itx Cabinet (Graphite) (FD-C-TER1N-01)', priceInr: 25900, availability: 'in-stock', reason: 'Different variant (not the Jade FD-C-TER1N-03)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/fractal-design-terra-mini-itx-cabinet-silver/', listing: 'Fractal Design Terra Mini Itx Cabinet (Silver) (FD-C-TER1N-02)', priceInr: 25900, availability: 'in-stock', reason: 'Different variant (not the Jade FD-C-TER1N-03)' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/fractal-design-terra-cabinet-graphite/', listing: 'Fractal Design Terra Mini ITX Cabinet (Graphite)', priceInr: 23495, availability: 'out-of-stock', reason: 'Different variant (not the Jade FD-C-TER1N-03); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/fractal-design-terra-jade/', listing: 'Fractal Design Terra Mini Itx Cabinet (Jade) (FD-C-TER1N-03)', priceInr: 23469, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-terra-mini-itx-cabinet-graphite-fd-c-ter1n-01/', listing: 'Fractal Design Terra Mini-ITX Cabinet Graphite FD-C-TER1N-01', priceInr: 27390, availability: 'out-of-stock', reason: 'Different variant (not the Jade FD-C-TER1N-03); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-terra-mini-itx-cabinet-silver-fd-c-ter1n-02/', listing: 'Fractal Design Terra Mini-ITX Cabinet Silver FD-C-TER1N-02', priceInr: 27390, availability: 'out-of-stock', reason: 'Different variant (not the Jade FD-C-TER1N-03); also out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'fractal-design-north', variant: 'Chalk White TG Clear, FD-C-NOR1C-04',
    observations: [
      seen('Computech Store', 'https://computechstore.in/product/fractal-design-north-white/', 'Fractal Design North Chalk White TG Clear Mid-Tower Case', 18198, 'FD-C-NOR1C-04'),
      seen('PC Studio', 'https://www.pcstudio.in/product/fractal-design-north-chalk-white-clear-tg-atx-mid-tower-cabinet/', 'Fractal Design North Chalk White Clear TG Atx Mid Tower Cabinet (Chalk White) (FD-C-NOR1C-04)', 20100, 'FD-C-NOR1C-04'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-north-chalk-white-clear-tg-case-cabinet-fd-c-nor1c-04/', 'Fractal Design North Chalk White Clear TG Case Cabinet FD-C-NOR1C-04', 20190, 'FD-C-NOR1C-04'),
    ],
    stats: { min: 18198, median: 20100, max: 20190 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/fractal-design-north-xl-e-atx-mid-tower-cabinet-chalk-white-tg-clear/', listing: 'Fractal Design North XL E-Atx Mid Tower Cabinet Chalk White Tg Clear (FD-C-NOR1X-04)', priceInr: 24200, availability: 'in-stock', reason: 'Different model (North XL)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/fractal-design-north-xl-e-atx-mid-tower-cabinet-charcoal-black-tg-dark/', listing: 'Fractal Design North XL E-Atx Mid Tower Cabinet Charcoal Black Tg Dark (FD-C-NOR1X-02)', priceInr: 24200, availability: 'in-stock', reason: 'Different model (North XL)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/fractal-design-north-charcoal-black-tg-dark-atx-mid-tower-cabinet/', listing: 'Fractal Design North Charcoal Black Tg Dark Atx Mid Tower Cabinet( FD-C-NOR1C-02)', priceInr: 20100, availability: 'in-stock', reason: 'Different variant (not the Chalk White FD-C-NOR1C-04)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/fractal-design-north-xl-e-atx-mid-tower-cabinet-charcoal-black/', listing: 'Fractal Design North XL E-Atx Mid Tower Cabinet Charcoal Black (FD-C-NOR1X-01)', priceInr: 19850, availability: 'out-of-stock', reason: 'Different model (North XL); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/fractal-design-north-xl-e-atx-mid-tower-cabinet-chalk-white/', listing: 'Fractal Design North XL E-Atx Mid Tower Cabinet Chalk White (FD-C-NOR1X-03)', availability: 'out-of-stock', reason: 'Different model (North XL); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/fractal-design-north-xl-tg-clear-white/', listing: 'Fractal Design North XL Chalk White TG Clear (E-ATX) Mid Tower Cabinet', priceInr: 21888, availability: 'in-stock', reason: 'Different model (North XL)' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-north-xl-e-atx-mid-tower-cabinet-black-fd-c-nor1x-01/', listing: 'Fractal Design North XL (E-ATX) Mid Tower Cabinet (Black) FD-C-NOR1X-01', priceInr: 21390, availability: 'out-of-stock', reason: 'Different model (North XL); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-north-xl-e-atx-mid-tower-cabinet-white-fd-c-nor1x-03/', listing: 'Fractal Design North XL (E-ATX) Mid Tower Cabinet (White) FD-C-NOR1X-03', priceInr: 21390, availability: 'out-of-stock', reason: 'Different model (North XL); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-north-charcoal-black-tg-dark-case-cabinet-fd-c-nor1c-02/', listing: 'Fractal Design North Charcoal Black TG Dark Case Cabinet FD-C-NOR1C-02', priceInr: 20190, availability: 'in-stock', reason: 'Different variant (not the Chalk White FD-C-NOR1C-04)' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-north-xl-tg-dark-e-atx-mid-tower-cabinet-black-fd-c-nor1x-02/', listing: 'Fractal Design North XL TG Dark E-ATX Mid Tower Case', priceInr: 24890, availability: 'out-of-stock', reason: 'Different model (North XL); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-north-xl-tg-clear-e-atx-mid-tower-cabinet-white-fd-c-nor1x-04/', listing: 'Fractal Design North XL TG Clear (E-ATX) Mid Tower Cabinet (White) FD-C-NOR1X-04', priceInr: 24890, availability: 'in-stock', reason: 'Different model (North XL)' },
    ],
  },
  {
    status: 'verified', productId: 'nzxt-h3-flow-2025', variant: 'White, CC-H31FW-01',
    observations: [
      seen('Computech Store', 'https://computechstore.in/product/nzxt-h3-flow-micro-atx-mid-tower-pc-case-white/', 'NZXT H3 Flow Micro-ATX Mid Tower PC Case (White)', 4810, 'CC-H31FW-01'),
    ],
    stats: { min: 4810, median: 4810, max: 4810 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/nzxt-h3-flow-micro-atx-mid-tower-cabinet-white/', listing: 'NZXT H3 Flow Micro-Atx Mid Tower Cabinet White (CC-H31FW-01)', priceInr: 5550, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/nzxt-h3-flow-micro-atx-mid-tower-cabinet-black/', listing: 'NZXT H3 Flow Micro-Atx Mid Tower Cabinet Black (CC-H31FB-01)', priceInr: 5550, availability: 'out-of-stock', reason: 'Different variant (not the white CC-H31FW-01); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/nzxt-h3-flow-m-atx-mini-tower-case-2025-edition-cc-h31fb-01/', listing: 'NZXT H3 Flow M-ATX Mini Tower Case 2025 Edition CC-H31FB-01', priceInr: 5472, availability: 'out-of-stock', reason: 'Different variant (not the white CC-H31FW-01); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/nzxt-h3-flow-micro-atx-mid-tower-cabinet-white-cc-h31fw-01/', listing: 'NZXT H3 Flow Micro-Atx Mid Tower Cabinet White CC-H31FW-01', priceInr: 4999, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'fractal-design-pop-mini-air', reason: 'not-listed',
    explanation: 'No retailer consulted lists the exact product with a price.',
    rejected: [
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-pop-mini-air-rgb-black-tg-clear-tint-tempered-glass-side-panel-mid-tower-cabinet-fd-c-por1m-06/', listing: 'Fractal Design Pop Mini Air RGB Black TG Clear Tint Tempered Glass Side Panel Mid Tower Cabinet FD-C-POR1M-06', availability: 'out-of-stock', reason: 'Out of stock, no price shown' },
    ],
  },
  {
    status: 'unverified', productId: 'fractal-design-node-304', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/fractal-design-node-304-m-itx-mini-tower-cabinet-black/', listing: 'Fractal Design Node 304 M-Itx Mini Tower Cabinet (Black) (FD-CA-NODE-304-BL)', priceInr: 9860, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/fractal-design-node-304-m-itx-mini-tower-cabinet-white/', listing: 'Fractal Design Node 304 M-Itx Mini Tower Cabinet (White) (FD-CA-NODE-304-WH)', priceInr: 9980, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-node-304-mini-itx-tower-white-case-fd-ca-node-304-wh/', listing: 'Fractal Design Node 304 Mini ITX Tower White Case FD-CA-NODE-304-WH', priceInr: 10990, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/fractal-design-node-304-m-itx-mini-tower-cabinet-black-fd-ca-node-304-bl/', listing: 'Fractal Design Node 304 (M-ITX) Mini Tower Cabinet (Black) FD-CA-NODE-304-BL', priceInr: 11890, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },

  // ── Graphics cards ──
  {
    status: 'verified', productId: 'asus-dual-rtx3050-o6g',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/asus-dual-rtx-3050-oc-edition-6gb-gaming-graphics-card/', 'Asus Dual Rtx 3050 Oc Edition 6Gb Gaming Graphics Card (DUAL-RTX3050-O6G)', 28900, 'DUAL-RTX3050-O6G'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/asus-dual-rtx-3050-oc-edition-6gb-gaming-graphics-card-dual-rtx3050-o6g/', 'Asus Dual RTX 3050 OC Edition 6GB Gaming Graphics Card DUAL-RTX3050-O6G', 29146, 'DUAL-RTX3050-O6G'),
    ],
    stats: { min: 28900, median: 29023, max: 29146 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-dual-geforce-rtx-3050-8gb-gddr6-graphics-card/', listing: 'Asus Dual Geforce Rtx 3050 8Gb Gddr6 Graphics Card', priceInr: 37000, availability: 'out-of-stock', reason: 'Different model (8GB or non-OC card); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-dual-rtx3050-o6g', listing: 'Asus Dual GeForce RTX 3050 OC Edition 6GB GDDR6', priceInr: 23500, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'asus-dual-rtx5060-o8g',
    observations: [
      seen('Computech Store', 'https://computechstore.in/product/asus-dual-rtx-5060-8gb-oc/', 'ASUS Dual RTX 5060 8GB OC Edition GDDR7 Graphics Card', 58999, 'DUAL-RTX5060-O8G'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/asus-dual-geforce-rtx-5060-8gb-gddr7-oc-edition-graphic-card-dual-rtx5060-o8g/', 'ASUS Dual GeForce RTX 5060 8GB GDDR7 OC Edition Graphic Card DUAL-RTX5060-O8G', 60660, 'DUAL-RTX5060-O8G'),
    ],
    stats: { min: 58999, median: 59829.5, max: 60660 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-dual-rtx-5060-8gb-oc-edition-gddr7-graphics-card/', listing: 'ASUS Dual RTX 5060 8GB OC Edition GDDR7 Graphics Card (DUAL-RTX5060-O8G)', priceInr: 34790, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-dual-rtx-5060-8gb-gddr7-graphics-card/', listing: 'ASUS Dual RTX 5060 8GB GDDR7 Graphics Card (DUAL-RTX5060-8G)', availability: 'out-of-stock', reason: 'Different model (non-OC card); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/asus-dual-rtx-5060-8gb/', listing: 'ASUS Dual RTX 5060 8GB GDDR7 Graphics Card', priceInr: 33999, availability: 'out-of-stock', reason: 'Different model (non-OC card); also out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'sapphire-pulse-rx-9060-xt-oc-16gb',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/sapphire-pulse-radeon-rx-9060-xt-oc-16gb-gddr6-graphics-card/', 'Sapphire Pulse Radeon RX 9060 XT OC 16GB GDDR6 Graphics Card (11350-03-20G)', 72600, '11350-03-20G'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/sapphire-pulse-amd-radeon-rx-9060-xt-16gb-graphic-card-11350-03-20g/', 'Sapphire PULSE AMD Radeon RX 9060 XT 16GB Graphic Card 11350-03-20G', 76570, '11350-03-20G'),
    ],
    stats: { min: 72600, median: 74585, max: 76570 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/sapphire-pulse-radeon-rx-9060-xt-8gb-gddr6-graphics-card/', listing: 'Sapphire Pulse Radeon RX 9060 XT 8GB GDDR6 Graphics Card (11350-04-20G)', priceInr: 38900, availability: 'out-of-stock', reason: 'Different model (8GB card); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/sapphire-pulse-amd-radeon-rx-9060-xt-8gb-graphic-card-11350-04-20g/', listing: 'Sapphire PULSE AMD Radeon RX 9060 XT 8GB Graphic Card 11350-04-20G', priceInr: 52386, availability: 'out-of-stock', reason: 'Different model (8GB card); also out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'sparkle-arc-b580-titan-oc', reason: 'not-listed',
    explanation: 'No retailer consulted lists the exact product with a price.',
    rejected: [],
  },
  {
    status: 'verified', productId: 'asus-prime-rtx5070-o12g', unusuallyHigh: 'A single in-stock listing, more than 25% above the 2 out-of-stock listings of the same model (₹73,999 and ₹87,622).',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/asus-prime-rtx-5070-oc-edition-12gb-gddr7-graphics-card/', 'Asus Prime Rtx 5070 Oc Edition 12Gb GDDR7 Graphics Card', 123000, 'PRIME-RTX5070-O12G'),
    ],
    stats: { min: 123000, median: 123000, max: 123000 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-prime-rtx-5070-white-oc-edition-12gb-gddr7-graphics-card/', listing: 'ASUS Prime RTX 5070 White OC Edition 12GB GDDR7 Graphics Card', priceInr: 96900, availability: 'out-of-stock', reason: 'Different variant (white); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/asus-prime-geforce-rtx-5070-12gb-gddr7/', listing: 'ASUS PRIME GeForce RTX 5070 12GB GDDR7', priceInr: 99999, availability: 'out-of-stock', reason: 'Different model (non-OC card); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/asus-prime-rtx-5070-12gb-gddr7-oc/', listing: 'ASUS PRIME RTX 5070 12GB GDDR7 OC Edition', priceInr: 73999, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/asus-prime-rtx-5070-oc-edition-12gb-gddr7-graphics-card-prime-rtx5070-o12g/', listing: 'ASUS Prime RTX 5070 OC Edition 12GB GDDR7 Graphics Card PRIME-RTX5070-O12G', priceInr: 87622, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-prime-rtx5070-12g', listing: 'Asus Prime GeForce RTX 5070 12GB GDDR7', availability: 'out-of-stock', reason: 'Different model (non-OC card); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-prime-rtx5070-o12g', listing: 'Asus Prime GeForce RTX 5070 OC Edition 12GB GDDR7', availability: 'out-of-stock', reason: 'Out of stock, no price shown' },
    ],
  },
  {
    status: 'verified', productId: 'sapphire-pulse-rx-9070-xt',
    observations: [
      seen('Computech Store', 'https://computechstore.in/product/sapphire-pulse-amd-radeon-rx-9070-xt/', 'Sapphire Pulse AMD Radeon RX 9070 XT 16Gb GDDR6 Graphics Card', 107999, 'Pulse-RX-9070-XT'),
      seen('PC Studio', 'https://www.pcstudio.in/product/sapphire-pulse-amd-radeon-rx-9070-xt-16gb-gddr6-graphics-card/', 'Sapphire Pulse AMD Radeon RX 9070 XT 16Gb GDDR6 Graphics Card', 111000, '11348-03-20G'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/sapphire-pulse-amd-radeon-rx-9070-xt-oc-graphic-card-11348-03-20g/', 'Sapphire Pulse AMD Radeon RX 9070 XT Graphic Card 11348-03-20G', 114130, '11348-03-20G'),
    ],
    stats: { min: 107999, median: 111000, max: 114130 },
    rejected: [],
  },
  {
    status: 'verified', productId: 'sapphire-nitro-plus-rx-9070-xt',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/sapphire-nitro-amd-radeon-rx-9070-xt-oc-16gb-gddr6-graphics-card/', 'Sapphire Nitro+ AMD Radeon RX 9070 XT OC 16Gb GDDR6 Graphics Card', 119000, '11348-01-20G'),
    ],
    stats: { min: 119000, median: 119000, max: 119000 },
    rejected: [
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/sapphire-nitro-amd-radeon-rx-9070-xt-graphic-card-11348-01-20g/', listing: 'Sapphire Nitro Plus AMD Radeon RX 9070 XT 16GB Graphic Card 11348-01-20G', priceInr: 110099, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'asus-tuf-rtx5080-o16g', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-tuf-gaming-geforce-rtx-5080-16gb-gddr7-graphics-card/', listing: 'Asus Tuf Gaming Geforce Rtx 5080 16GB GDDR7 Graphics Card', availability: 'out-of-stock', reason: 'Different model (non-OC card); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-tuf-gaming-geforce-rtx-5080-16gb-gddr7-oc-edition-graphics-card/', listing: 'Asus Tuf Gaming GeForce Rtx 5080 16Gb GDDR7 OC Edition Graphics Card', priceInr: 154500, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/asus-tuf-gaming-rtx-5080-16gb-oc/', listing: 'ASUS TUF Gaming RTX 5080 16GB GDDR7 OC Edition Graphics Card', priceInr: 228999, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/asus-tuf-gaming-rtx-5080-16gb/', listing: 'ASUS TUF Gaming Rtx 5080 16GB GDDR7 Graphics Card', priceInr: 194999, availability: 'out-of-stock', reason: 'Different model (non-OC card); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/asus-tuf-gaming-rtx-5080-oc-16gb-gddr7-graphics-card-tuf-rtx5080-o16g-gaming/', listing: 'ASUS TUF Gaming RTX 5080 OC 16GB GDDR7 Graphics Card TUF-RTX5080-O16G-GAMING', priceInr: 176699, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-tuf-rtx5080-16g-gaming', listing: 'Asus TUF Gaming GeForce RTX 5080 16GB GDDR7', availability: 'out-of-stock', reason: 'Different model (non-OC card); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-tuf-rtx5080-o16g-gaming', listing: 'Asus TUF Gaming GeForce RTX 5080 OC Edition 16GB GDDR7', availability: 'out-of-stock', reason: 'Out of stock, no price shown' },
    ],
  },
  {
    status: 'verified', productId: 'asus-rog-astral-rtx5090-o32g', unusuallyHigh: 'A single in-stock listing, more than 25% above the 2 out-of-stock listings of the same model (₹5,13,999 and ₹6,98,999).',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/asus-rog-astral-rtx-5090-oc-edition-32gb-gddr7-graphics-card/', 'Asus Rog Astral Rtx 5090 Oc Edition 32Gb GDDR7 Graphics Card', 950000, 'ROG-ASTRAL-RTX5090-O32G-GAMING'),
    ],
    stats: { min: 950000, median: 950000, max: 950000 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-rog-astral-rtx-5090-oc-edition-20-32gb-gddr7-graphics-card-with-curved-amoled-display/', listing: 'Asus ROG Astral RTX 5090 OC Edition 20 32GB GDDR7 Graphics Card With Curved AMOLED Display', priceInr: 1047139, availability: 'out-of-stock', reason: 'Different variant (liquid-cooled, white or anniversary card); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-rog-astral-lc-geforce-rtx-5090-oc-edition-32gb-gddr7-graphics-card/', listing: 'Asus Rog Astral LC GeForce Rtx 5090 Oc Edition 32Gb GDDR7 Graphics Card', availability: 'out-of-stock', reason: 'Different variant (liquid-cooled, white or anniversary card); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-rog-astral-rtx-5090-32gb-gddr7-white-oc-edition-graphics-card/', listing: 'ASUS ROG Astral RTX 5090 32GB GDDR7 White OC Edition Graphics Card', priceInr: 498900, availability: 'out-of-stock', reason: 'Different variant (liquid-cooled, white or anniversary card); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-rog-astral-lc-rtx-5090-32gb-gddr7-graphics-card/', listing: 'Asus ROG Astral LC RTX 5090 32GB GDDR7 Graphics Card', availability: 'out-of-stock', reason: 'Different variant (liquid-cooled, white or anniversary card); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-rog-astral-rtx-5090-32gb-gddr7-graphics-card/', listing: 'Asus ROG Astral RTX 5090 32GB GDDR7 Graphics Card', availability: 'out-of-stock', reason: 'Different model (non-OC card); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/asus-rog-astral-rtx-5090-oc-32gb/', listing: 'Asus Rog Astral Rtx 5090 OC Edition 32Gb GDDR7 Graphics Card', priceInr: 698999, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/asus-rog-astral-lc-rtx-5090-oc-32gb/', listing: 'ASUS ROG Astral LC Rtx 5090 OC Edition 32Gb GDDR7 Graphics Card', priceInr: 524999, availability: 'out-of-stock', reason: 'Different variant (liquid-cooled, white or anniversary card); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/asus-rog-astral-lc-rtx-5090-32gb/', listing: 'Asus ROG Astral LC RTX 5090 32GB GDDR7 Graphics Card', priceInr: 504999, availability: 'out-of-stock', reason: 'Different variant (liquid-cooled, white or anniversary card); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/asus-rog-astral-geforce-rtx-5090-32gb-gddr7-oc-edition-graphic-card-rog-astral-rtx5090-o32g-gaming/', listing: 'ASUS ROG Astral GeForce RTX 5090 32GB GDDR7 OC Edition Graphic Card ROG-Astral-RTX5090-O32G-Gaming', priceInr: 513999, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/asus-rog-astral-geforce-rtx-5090-32gb-gddr7-white-oc-edition-graphic-card-rog-astral-rtx5090-o32g-white/', listing: 'ASUS ROG Astral GeForce RTX 5090 32GB GDDR7 WHITE OC Edition Graphic Card ROG-ASTRAL-RTX5090-O32G-WHITE', priceInr: 453131, availability: 'out-of-stock', reason: 'Different variant (liquid-cooled, white or anniversary card); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-rog-astral-rtx5090-32g-gaming', listing: 'Asus ROG Astral GeForce RTX 5090 32GB GDDR7', availability: 'out-of-stock', reason: 'Different model (non-OC card); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-rog-astral-rtx5090-o32g-gaming', listing: 'Asus ROG Astral GeForce RTX 5090 OC Edition 32GB GDDR7', availability: 'out-of-stock', reason: 'Out of stock, no price shown' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-rog-astral-lc-rtx5090-32g-gaming', listing: 'Asus ROG Astral LC GeForce RTX 5090 32GB GDDR7', availability: 'out-of-stock', reason: 'Different variant (liquid-cooled, white or anniversary card); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/asus-rog-astral-lc-rtx5090-o32g-gaming', listing: 'Asus ROG Astral LC GeForce RTX 5090 OC Edition 32GB GDDR7', availability: 'out-of-stock', reason: 'Different variant (liquid-cooled, white or anniversary card); also out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'asus-rog-matrix-rtx5090-30th', reason: 'not-listed',
    explanation: 'The one retailer consulted that lists this card shows it out of stock with no price.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-rog-matrix-platinum-geforce-rtx-5090-asus-graphics-cards-30th-anniversary-edition/', listing: 'Asus ROG Matrix Platinum GeForce RTX™ 5090 – ASUS Graphics Cards 30th Anniversary Edition', availability: 'out-of-stock', reason: 'Out of stock, no price shown' },
    ],
  },

  // ── Power supplies ──
  {
    status: 'unverified', productId: 'corsair-cv450', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-cv450-450-watt-80-plus-bronze-certified-psu/', listing: 'Corsair Cv450 – 450 Watt 80 Plus® Bronze Certified Psu (CP-9020209-UK)', priceInr: 3175, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/corsair-cv-series-cv450-450-watt-80-plus-bronze-certified-psu-cp-9020209-na/', listing: 'Corsair CV Series CV450 450 Watt 80 Plus Bronze Certified PSU CP-9020209-NA', priceInr: 3099, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-cv-series-cv450-450-watt-80-plus-bronze-certified-power-supply-cp-9020209-uk', listing: 'Corsair CV Series CV450 — 450 Watt 80 Plus Bronze Certified Power Supply', priceInr: 3090, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'cooler-master-mwe-bronze-550-v3',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/cooler-master-mwe-bronze-550-watt-v3-atx-3-1-80-plus-bronze-power-supply/', 'Cooler Master MWE Bronze 550 Watt V3 ATX 3.1 80 Plus Bronze Power Supply (MPE-5501-ACABW-3BIN)', 4150, 'MPE-5501-ACABW-3BIN'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/cooler-master-mwe-550-v3-atx-3-1-230v-80-plus-bronze-smps-mpe-5501-acabw-3bin/', 'Cooler Master MWE 550 V3 ATX 3.1 230V 80 Plus Bronze SMPS MPE-5501-ACABW-3BIN', 4200, 'MPE-5501-ACABW-3BIN'),
      seen('Vedant Computers', 'https://www.vedantcomputers.com/cooler-master-mwe-bronze-550-v3-230v-mpe-5501-acabw-3bin', 'Cooler Master MWE Bronze 550 V3 230V 80 Plus Bronze 550 Watt ATX 3.1 Power Supply', 4350, 'MPE-5501-ACABW'),
    ],
    stats: { min: 4150, median: 4200, max: 4350 },
    rejected: [
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/cooler-master-mwe-550-v3-atx-3-1-smps/', listing: 'Cooler Master MWE 550 V3 ATX 3.1 230V 80 Plus Bronze SMPS', priceInr: 3944, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/cooler-master-mwe-bronze-550-watt-v3/', listing: 'Cooler Master MWE Bronze 550 Watt V3 Power Supply', priceInr: 4019, availability: 'in-stock', reason: 'Different part number (MPE-5501-ACAAW)' },
    ],
  },
  {
    status: 'verified', productId: 'corsair-cx650',
    observations: [
      seen('Vedant Computers', 'https://www.vedantcomputers.com/corsair-cx-series-cx650-650-watt-80-plus-bronze-atx-power-supply-cp-9020278-in', 'Corsair CX Series CX650 – 650 Watt 80 PLUS Bronze ATX Power Supply', 5210, 'CP-9020278'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/corsair-cx650-650-watt-80-plus-bronze-power-supply-cp-9020278-in/', 'Corsair CX SERIES CX650 650 Watt 80 Plus Bronze Power Supply CP-9020278-IN', 5456, 'CP-9020278-IN'),
    ],
    stats: { min: 5210, median: 5333, max: 5456 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-cx650-650-watt-cx-series-80-plus-bronze-atx-power-supply/', listing: 'Corsair CX650 650 Watt Cx Series 80 Plus Bronze Atx Power Supply (CP-9020278-IN)', priceInr: 5400, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'corsair-rm750e',
    observations: [
      seen('Computech Store', 'https://computechstore.in/product/corsair-rm750e-atx3-1/', 'Corsair RM750e 750 Watt 80 Plus Gold ATX 3.1 Power Supply', 9099, 'CP-9020262'),
    ],
    stats: { min: 9099, median: 9099, max: 9099 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-rm750e-atx-3-1-750-watt-fully-modular-low-noise-atx-power-supply-white/', listing: 'Corsair RM750E ATX 3.1 750 Watt Fully Modular Low Noise ATX Power Supply White (CP-9020292-IN)', priceInr: 10000, availability: 'in-stock', reason: 'Different part number (another RM750e revision or colour)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-rm750e-750-watt-cybenetics-gold-fully-modular-atx-3-1-power-supply/', listing: 'Corsair RM750E 750 Watt Cybenetics Gold Fully Modular ATX 3.1 Power Supply (CP-9020295-IN)', priceInr: 9600, availability: 'in-stock', reason: 'Different part number (another RM750e revision or colour)' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-rm750e-750-watt-80-plus-gold-atx-3-0-power-supply/', listing: 'Corsair RM750E 750 Watt 80 Plus Gold ATX 3.0 Power Supply (CP-9020262-IN)', priceInr: 9900, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-rme-rm750e-750-watt-fully-modular-atx-power-supply/', listing: 'Corsair Rme RM750E 750 Watt Fully Modular Atx Power Supply (CP-9020248-IN)', priceInr: 8620, availability: 'out-of-stock', reason: 'Different part number (another RM750e revision or colour); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/corsair-rm750e-atx-3-1-gold-fully-modular-white-smps-cp-9020292-in/', listing: 'Corsair RM750e ATX 3.1 Gold Fully Modular White SMPS CP-9020292-IN', priceInr: 9920, availability: 'in-stock', reason: 'Different part number (another RM750e revision or colour)' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/corsair-rm750e-atx-3-1-cybenetics-gold-fully-modular-smps-cp-9020295-in/', listing: 'Corsair RM750e ATX 3.1 Cybenetics Gold Fully Modular SMPS CP-9020295-IN', priceInr: 9176, availability: 'in-stock', reason: 'Different part number (another RM750e revision or colour)' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-rme-series-rm750e-750-watt-80-plus-gold-fully-modular-atx-power-supply-cp-9020262-in', listing: 'Corsair RMe Series RM750e - 750 Watt 80 Plus Gold Fully Modular ATX Power Supply', priceInr: 9424, availability: 'out-of-stock', reason: 'Ambiguous: the listing does not identify CP-9020262; also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-rme-series-rm750e-750-watt-fully-modular-atx-power-supply-cp-9020248-in', listing: 'Corsair RMe Series RM750e - 750 Watt 80 Plus Gold Fully Modular ATX Power Supply', priceInr: 8640, availability: 'out-of-stock', reason: 'Ambiguous: the listing does not identify CP-9020262; also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-rm750e-750w-cp-9020295-in', listing: 'Corsair RMe Series RM750e - 750 Watt Cybenetics Gold Fully Modular ATX 3.1 Power Supply', priceInr: 9590, availability: 'in-stock', reason: 'Different part number (CP-9020295)' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-rm750e-750w-cp-9020292-in', listing: 'Corsair RMe Series RM750e - 750 Watt Cybenetics Gold Fully Modular ATX 3.1 Power Supply - White', priceInr: 10099, availability: 'out-of-stock', reason: 'Ambiguous: the listing does not identify CP-9020262; also out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'corsair-sf750',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/corsair-sf-series-sf750-fully-modular-80-plus-platinum-sfx-atx-3-1-power-supply/', 'Corsair SF Series SF750 Fully Modular 80 Plus Platinum SFX ATX 3.1 Power Supply (CP-9020284-IN)', 15300, 'CP-9020284-IN'),
    ],
    stats: { min: 15300, median: 15300, max: 15300 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-sf750-80-plus-platinum-750w-fully-modular-power-supply/', listing: 'Corsair Sf750 80 Plus Platinum 750W Fully Modular Power Supply (Cp-9020186-Uk)', priceInr: 17000, availability: 'out-of-stock', reason: 'Different model (earlier SF750, CP-9020186); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/corsair-sf750-750-watt-80-plus-platinum-certified-fully-modular-smps-cp-9020186-uk/', listing: 'CORSAIR SF750 750 WATT 80 PLUS Platinum Certified Fully Modular SMPS CP-9020186-UK', priceInr: 14500, availability: 'out-of-stock', reason: 'Different model (earlier SF750, CP-9020186); also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/corsair-sf750-80-plus-platinum-fully-modular-750w-sfx-power-supply-black-cp-9020284-in/', listing: 'CORSAIR SF750 80 PLUS Platinum Fully Modular 750W SFX Power Supply (Black) CP-9020284-IN', priceInr: 14200, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'seasonic-focus-gx-850-atx31', reason: 'not-listed',
    explanation: 'No retailer consulted lists the exact product with a price.',
    rejected: [],
  },
  {
    status: 'unverified', productId: 'cooler-master-v850-sfx-gold', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/cooler-master-v850-sfx-gold-power-supply/', listing: 'Cooler Master V850 Sfx Gold Power Supply (Mpy-8501-Sfhagv-In)', priceInr: 13140, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/cooler-master-v850-sfx-smps/', listing: 'Cooler Master V850 SFX Gold 80 Plus Gold SMPS', priceInr: 13140, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/cooler-master-v850-sfx-gold-850-watt-80-plus-gold-certification-fully-modular-smps-mpy-8501-sfhagv/', listing: 'Cooler Master V850 SFX Gold 850 Watt 80 PLUS Gold Certification Fully Modular SMPS MPY-8501-SFHAGV-IN', priceInr: 15499, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/cooler-master-v850-gold-full-modular-850-watt-80-plus-gold-sfx-certified-mpy-8501-sfhagv', listing: 'Cooler Master V850 Gold Full Modular - 850 Watt 80 Plus Gold SFX Certified SMPS', priceInr: 13140, availability: 'out-of-stock', reason: 'Out of stock' },
    ],
  },
  {
    status: 'unverified', productId: 'asus-rog-loki-sfx-l-1000w-platinum', reason: 'out-of-stock-only',
    explanation: 'The exact product is listed, but no retailer consulted had it in stock.',
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/asus-rog-sfx-loki-1000p-1000-watt-platinum-atx-3-0-power-supply/', listing: 'Asus Rog Sfx Loki 1000P 1000 Watt Platinum ATX 3.0 Power Supply (ROG-LOKI-1000P-SFX-L-GAMING)', priceInr: 21300, availability: 'out-of-stock', reason: 'Out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/asus-rog-loki-sfx-l-850-smps/', listing: 'Asus ROG Loki SFX-L 850 Watt 80 Plus Platinum ATX 3.0 SMPS', priceInr: 17599, availability: 'out-of-stock', reason: 'Different model (lower wattage); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/asus-rog-loki-sfx-l-smps/', listing: 'Asus ROG Loki SFX-L 750 Watt 80 Plus Platinum ATX 3.0 SMPS', priceInr: 14799, availability: 'out-of-stock', reason: 'Different model (lower wattage); also out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'corsair-rm1000x',
    observations: [
      seen('Computech Store', 'https://computechstore.in/product/corsair-rm1000x-power-supply-black/', 'Corsair RM1000x 1000W 80 Plus Gold Fully Modular ATX Power Supply (Black)', 15399, 'CP-9020271-IN'),
      seen('PC Studio', 'https://www.pcstudio.in/product/corsair-rm1000x-1000-watts-fully-modular-80-plus-gold-atx-3-1-power-supply/', 'Corsair RM1000X 1000 Watts Fully Modular 80+ Gold ATX 3.1 Power Supply (CP-9020271-IN)', 15500, 'CP-9020271-IN'),
      seen('PrimeABGB', 'https://www.primeabgb.com/online-price-reviews-india/corsair-rm1000x-gold-atx-3-1-1000w-fully-modular-power-supply-cp-9020271-in/', 'Corsair RM1000x Gold ATX 3.1 1000W Fully Modular Power Supply CP-9020271-IN', 15500, 'CP-9020271-IN'),
      seen('Vedant Computers', 'https://www.vedantcomputers.com/corsair-rm1000x-1000w-cp-9020271-in', 'Corsair RMx Series RM1000x — 1000 Watt Fully Modular 80+ Gold ATX 3.1 Power Supply', 15500, 'CP-9020271'),
    ],
    stats: { min: 15399, median: 15500, max: 15500 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-rmx-shift-series-rm1000x-1000-watt-fully-modular-80-plus-gold-power-supply-white/', listing: 'Corsair RMx Shift Series RM1000x 1000 Watt Fully Modular 80 Plus Gold ATX 3.1 Power Supply White ( CP-9020275-IN)', priceInr: 17500, availability: 'out-of-stock', reason: 'Different model (RM1000x Shift); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-rmx-series-rm1000x-1000-watt-80-gold-fully-modular-power-supply/', listing: 'Corsair Rmx Series Rm1000X 1000 Watt 80+ Gold Fully Modular Power Supply (Cp-9020201-In)', priceInr: 16000, availability: 'out-of-stock', reason: 'Different part number or an unidentified revision; also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/corsair-smps-rm1000x/', listing: 'Corsair Rmx Series Rm1000X — 1000 Watt Fully Modular Psu', priceInr: 17000, availability: 'out-of-stock', reason: 'Different part number or an unidentified revision; also out of stock' },
      { retailer: 'PrimeABGB', url: 'https://www.primeabgb.com/online-price-reviews-india/corsair-rm1000x-1000w-fully-modular-power-supply-cp-9020094-uk/', listing: 'Corsair RM1000x 1000W Fully Modular Power Supply CP-9020094-IN', priceInr: 14799, availability: 'out-of-stock', reason: 'Different part number or an unidentified revision; also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-rmx-series-rm1000x-1000-watt-80-plus-gold-fully-modular-power-supply-cp-9020201-in', listing: 'Corsair RMx Series RM1000x — 1000 Watt 80+ Gold Fully Modular Power Supply', priceInr: 14880, availability: 'out-of-stock', reason: 'Different part number or an unidentified revision; also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-rmx-series-rm1000x-1000-watt-fully-modular-80-gold-power-supply-cp-9020094-in', listing: 'Corsair RMx Series RM1000x — 1000 Watt Fully Modular 80+ Gold Power Supply', priceInr: 14300, availability: 'out-of-stock', reason: 'Different part number or an unidentified revision; also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-rmx-series-rm1000x-1000-watt-fully-modular-power-supply', listing: 'Corsair RMx Series RM1000x — 1000 Watt Fully Modular Power Supply', priceInr: 15200, availability: 'out-of-stock', reason: 'Different part number or an unidentified revision; also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-rm1000x-cp-9020253-in', listing: 'Corsair RMx Shift Series RM1000x — 1000 Watt Fully Modular 80+ Gold Power Supply', priceInr: 14950, availability: 'out-of-stock', reason: 'Different model (RM1000x Shift); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/corsair-rm1000x-cp-9020275-in', listing: 'Corsair RMx Shift Series RM1000x — 1000 Watt Fully Modular 80+ Gold Power Supply (White)', priceInr: 15800, availability: 'out-of-stock', reason: 'Different model (RM1000x Shift); also out of stock' },
    ],
  },
  {
    status: 'verified', productId: 'nzxt-c1200-gold-atx31', variant: 'Black, PA-2G2BB-UK',
    observations: [
      seen('PC Studio', 'https://www.pcstudio.in/product/nzxt-c1200-1200-watt-80-plus-gold-atx-3-1-power-supply-matte-black/', 'NZXT C1200 1200 Watt 80 Plus Gold ATX 3.1 Power Supply Matte Black (PA-2G2BB-UK)', 16990, 'PA-2G2BB-UK'),
    ],
    stats: { min: 16990, median: 16990, max: 16990 },
    rejected: [
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/nzxt-c1200-1200-watt-80-plus-gold-atx-3-1-power-supply-matte-white/', listing: 'NZXT C1200 1200 Watt 80 Plus Gold ATX 3.1 Power Supply Matte White (PA-2G2BW-UK)', priceInr: 20400, availability: 'out-of-stock', reason: 'Different variant (white, or colour not identified); also out of stock' },
      { retailer: 'PC Studio', url: 'https://www.pcstudio.in/product/nzxt-c1200-gold-1200-watt-fully-modular-power-supply-matte-black/', listing: 'Nzxt C1200 ATX 3.0 -1200 Watt 80 Plus Gold Fully Modular Power Supply (Matte Black) (PA-2G1BB-UK)', priceInr: 21500, availability: 'out-of-stock', reason: 'Different model (ATX 3.0 revision); also out of stock' },
      { retailer: 'Computech Store', url: 'https://computechstore.in/product/nzxt-c1200-gold-atx-3-1-white/', listing: 'NZXT C1200 Gold ATX 3.1 Fully Modular Low-Noise PC Gaming Power Supply (White)', priceInr: 18299, availability: 'out-of-stock', reason: 'Different variant (white, or colour not identified); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/nzxt-c1200-gold-pa-2g2bb-uk', listing: 'NZXT C1200 Gold ATX 3.1 1200 Watt 80 PLUS Gold Fully Modular Power Supply', priceInr: 16810, availability: 'out-of-stock', reason: 'Different variant (white, or colour not identified); also out of stock' },
      { retailer: 'Vedant Computers', url: 'https://www.vedantcomputers.com/nzxt-c1200-gold-power-supply-pa-2g1bb-uk', listing: 'NZXT C1200 Gold Power Supply', priceInr: 19240, availability: 'out-of-stock', reason: 'Different variant (white, or colour not identified); also out of stock' },
    ],
  },
];
