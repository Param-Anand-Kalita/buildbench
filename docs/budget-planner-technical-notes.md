# Budget Planner: technical notes

These notes are for reports and presentations. They hold the detail that the Planner page leaves out: how the search works, what it prunes, how it was verified and where it stops being reliable.

All figures are for the 60-product catalogue and the prices read on **8 December 2026**. Timings were measured on one Windows 11 development machine (Node.js 24.22.1, headless Chrome) and will differ elsewhere.

Source files: `lib/build-planner.ts` (the search and the planner), `lib/price-catalogue.ts` (price data), `lib/compatibility.ts` and `lib/compatibility-catalogue.ts` (rules and catalogue), `components/budget-planner.tsx` (the page), `tests/build-planner.test.mjs` and `tests/pricing.test.mjs`.

## 1. What the Planner does, and what it does not

Given a budget in rupees, it lists combinations of **six parts**: a CPU, a motherboard, a RAM kit, a case, a graphics card and a power supply. Each combination passes all six compatibility rules and has a price range built from retailer listings. Combinations are ranked by estimated cost.

It does **not** include storage, a CPU cooler or case fans, so a total is less than the cost of a working PC. It does not score performance, and it does not track live prices. Cheapest does not mean best or fastest.

It **assumes that no front radiator is fitted**, because a planned build contains no cooler. Any other case condition that a rule cannot settle (for example a side radiator or a drive bracket layout) leaves the check unverified, and the build is excluded.

## 2. How the search works

### 2.1 Data the search is given

- **Slots**, searched in this order: motherboard, CPU, RAM kit, case, graphics card, power supply.
- **Candidates** for each slot: the catalogue models that have a verified price, each with its minimum, median and maximum price.
- **Rules**, each naming the two slots it needs:

| Rule | Check |
|---|---|
| CPU–motherboard | sockets match |
| RAM–motherboard | memory type matches |
| Motherboard–case | form factor listed, and within any documented width |
| Graphics card–case | card length within the strictest clearance that applies |
| Graphics card–power supply | rated wattage at least the figure the card maker states |
| Power supply–case | form factor listed |

The search engine (`searchBuilds`) knows nothing about PCs. It takes slots, candidates, rules and an optional budget. Extending the planner from four parts to six changed the data it is given, not the engine.

### 2.2 The backtracking search

```
search(depth, minSoFar, medianSoFar, maxSoFar):
  if depth == number of slots: record a complete build; return
  for each candidate in the slot at this depth:
      if minSoFar + candidate.min + cheapestPossible(remaining slots) > budget:
          count a budget prune; continue            # branch cannot fit the budget
      choose the candidate
      for each rule whose last needed slot is this depth:
          if the rule does not return PASSED:        # FAILED or UNVERIFIED
              count a rule prune; undo; continue     # abandon this branch
      search(depth + 1, ...)
      undo the choice                                # backtrack
```

- **Rules run as early as possible**, the moment both of their parts are chosen.
- **UNVERIFIED is treated like FAILED.** Missing data is never read as a pass. The two are counted separately.
- **The budget bound is a lower bound.** `cheapestPossible` is the cheapest minimum price in each unchosen slot, ignoring compatibility. It never discards a build whose lowest total fits.

### 2.3 Budget labels, ranking and paging

| Condition | Label |
|---|---|
| highest total <= budget | **within budget** |
| lowest total <= budget < highest total | **may exceed budget** |
| lowest total > budget | not shown |

A budget exactly equal to a total counts as fitting. Within each group, builds are ranked by the sum of median prices, cheapest first; ties break on the lowest total and then on part ids, so the order is the same every time.

The search always runs to completion and counts every qualifying build. The page draws 20 per page.

## 3. Search statistics

### 3.1 Rules only, all 60 products

Ten products in each of six slots give **1,000,000 combinations**.

| | Count |
|---|---|
| Compatible combinations | **30,445** |
| Nodes in a tree with no pruning | 1,111,110 |
| Nodes the search visited | **75,440** |
| Cut by CPU–motherboard | 72 |
| Cut by RAM–motherboard | 140 |
| Cut by motherboard–case | 540 |
| Cut by graphics card–case | 2,095 (775 failed, 1,320 unverified) |
| Cut by graphics card–power supply | 17,545 |
| Cut by power supply–case | 17,060 |

### 3.2 With current prices

Candidates with a verified price: 6 motherboards, 8 CPUs, 4 RAM kits, 5 cases, 7 graphics cards, 6 power supplies, giving **40,320 combinations** (48,246 nodes unpruned). **2,064** are compatible.

| Budget | Within | May exceed | Nodes visited | Cut by a rule | Cut by budget |
|---|---|---|---|---|---|
| ₹60,000 | 0 | 0 | 6 | 0 | 6 |
| ₹75,000 | 23 | 9 | 297 | 18 | 199 |
| ₹1,00,000 (default) | 261 | 29 | 1,172 | 113 | 581 |
| ₹1,50,000 | 1,199 | 87 | 2,568 | 336 | 529 |
| ₹2,00,000 | 1,882 | 38 | 3,864 | 1,084 | 227 |
| ₹3,00,000 | 2,016 | 0 | 3,918 | 1,164 | 96 |
| No limit | 2,064 | 0 | 4,062 | 1,332 | 0 |

The cheapest qualifying build is ₹66,699 to ₹67,563 (median ₹67,152).

### 3.3 Speed

From the saved measurement session of 8 December 2026 on one laptop **on battery power** (`research/results/report.md`, section 10, gives the machine and spread):

- Real data, no budget limit: median 7.0 ms per search, 95th percentile 8.9 ms, slowest of 50 runs 10.4 ms. At ₹1,00,000 the median was 0.70 ms.
- Typing a budget updated the page within 47 ms in each of six single browser measurements.
- Stress case, giving all 60 products a **made-up price** for timing only: 30,445 builds found and sorted in a median of 219 ms.

Timings depend on load and power state; quote them with these conditions.

## 4. Price data

- **Method.** Product pages were found through each retailer's sitemap and read as its `robots.txt` allows. Only in-stock listings of the exact model, or a named variant, are counted, one per retailer. Every other listing seen of that product or a close variant is kept with the reason. Minimum, median and maximum come from the counted listings.
- **Retailers counted:** PC Studio (27 listings), PrimeABGB (23), Vedant Computers (14), Computech Store (10).
- **Not consulted:** MD Computers refused the request for its product list. EliteHubs asks automated agents for a signed identity or registered profile that the research did not have. Computech Store forbids query strings, so only the first page of its product sitemap was read.
- **Coverage:** 36 of 60 products, with 74 counted listings and 243 rejected ones.

| Category | Priced |
|---|---|
| CPU | 8 of 10 |
| Motherboard | 6 of 10 |
| RAM kit | 4 of 10 |
| Case | 5 of 10 |
| Graphics card | 7 of 10 |
| Power supply | 6 of 10 |

- **Unpriced (24):** 15 listed but out of stock, 7 not listed with a price, 1 ambiguous variant, 1 only as a different model.
- **Single listing:** 13 of the 36 priced products rest on one listing. The page marks them.
- **Unusually high:** a single in-stock price more than 25% above at least two other listings of the same model is marked. Two qualify: the ASUS ROG Astral RTX 5090 (₹9,50,000 against ₹5,13,999 and ₹6,98,999) and the ASUS Prime RTX 5070 OC (₹1,23,000 against ₹73,999 and ₹87,622). Both were re-read and confirmed in stock. Builds containing them should not be taken as typical market cost.
- **October 2026 prices** are kept in `tests/fixtures/` so that the older budget tests still assert the same totals.

## 5. Verification

- **Test suite.** `npm test` runs 114 tests: 32 for the planner and 8 for pricing.
- **Brute force, six parts.** On 300 random catalogues, at budgets including those at and around build totals, the planner returns exactly what a separate enumeration returns using the checker, in the same order. All six rules reject something somewhere in the set.
- **Brute force, all 60 products.** Running the full six-rule report on all 1,000,000 combinations gives exactly the same 30,445 builds as the search (`research/experiments.mjs`). Both use the same rule functions, so this verifies the search, not the rules or the data.
- **Search order.** All 720 slot orders find the same builds. The planner's order is the cheapest of the 720 with real prices; on all 60 products it is not the cheapest (see `research/results/search-orders.csv`).
- **Radiator assumption.** Tests show that a front radiator condition does not exclude a build, and that any other unresolved condition does.
- **Boundaries.** Budget equal to the highest total (within), one rupee below it (may exceed), equal to the lowest total (may exceed), one below that (dropped).
- **Browser.** `research/browser-regression.mjs` walks every results page at the default budget and confirms that together they show each qualifying build once, in order.
- **Development-time check, not in the repository.** The tests were seen to fail when the planner was deliberately broken (radiator not assumed absent, UNVERIFIED allowed, a rule dropped, an over-tight budget bound, an unstable sort).

## 6. Technical limitations

1. **Six rules only.** Not checked: BIOS and chipset support, memory speed and qualified memory lists, cooler fit, card thickness, power supply length, power connectors, total system power draw and storage. Passing is not a guarantee that the parts work together.
2. **Wattage is one figure.** The power rule compares the supply's rating with what the card maker states. It does not add up the system's draw.
3. **A recorded platform note.** Corsair's page for the CMK16GX4M1E3200C16 DDR4 kit lists Intel 300 to 600 series and AMD 300 to 500 series platforms. Builds pairing it with a 700-series board pass the memory type rule; platform support is not checked.
4. **Partly priced catalogue.** 24 products have no price, so most compatible combinations cannot be priced (2,064 of 30,445). No Mini-ITX motherboard has a price, so no Mini-ITX or SFX build appears. The Fractal Terra and Corsair SF750 are priced but fit no qualifying build.
5. **Snapshot prices** from four retailers on one date, without shipping or bank offers. Memory and graphics card prices in particular can change quickly.
6. **Ranking is cost only.**
7. **A loose budget bound.** It ignores compatibility. It is safe, not optimal.
8. **Search cost** grows with the product of the candidate counts. It is quick at this size; a much larger catalogue would need indexing.

## 7. Extending the Planner

- **A new model:** add it to `lib/compatibility-catalogue.ts` with its manufacturer source, and add a price record to `lib/price-catalogue.ts`.
- **A new category (for example storage):** add a slot to the search order, give it candidates, and add rules that name the slots they need. `searchBuilds` needs no change.

## 8. Slide-ready summary

- Six parts, one budget, six rules, ranked by estimated cost. Storage and cooling not included; no front radiator assumed.
- On all 60 products, the search visits 75,440 nodes to find the 30,445 compatible builds among 1,000,000 combinations.
- With verified prices, 2,064 builds qualify, found in a few milliseconds.
- Matches brute-force enumeration of all 1,000,000 combinations of the catalogue.
- Limits are stated plainly: partly priced catalogue, single-snapshot prices, rules that do not cover everything.
