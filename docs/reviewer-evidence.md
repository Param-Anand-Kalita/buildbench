# Evidence for the revision of paper TR2036

*BuildBench: A Web-Based Virtual Laboratory for PC Hardware Assembly with Rule-Based Compatibility Checking and Budget-Constrained Build Planning* (NCDTE-2026, accepted with minor revision).

This summary is based on the reviewer requirements as the authors stated them at the start of the revision: a larger catalogue with graphics cards and power supplies, more compatibility rules, and a learner study. The review text itself was not consulted; check the wording against it before replying.

## Requirement 1: expand the catalogue to about 50–100 real products, including GPUs and PSUs

**Status: met for the software.**

| Before | After |
|---|---|
| 15 products in 4 categories | 60 products in 6 categories, 10 each |
| No graphics cards or power supplies | 10 graphics cards, 10 power supplies |
| 8 priced | 36 priced |

Evidence: [hardware catalogue](hardware-catalogue.md) (every product with manufacturer sources and dates); [research report](../research/results/report.md) sections 3–5; `research/results/price-records.csv`; tests `tests/full-catalogue.test.mjs` and `tests/gpu-psu-catalogue.test.mjs`; commits `cfac102`, `973fa83`, `3885a2f`.

## Requirement 2: additional compatibility rules, particularly GPU length against case clearance and PSU capacity

**Status: met for the software.** Three rules added, six in total.

| Rule | Requested? |
|---|---|
| R4 graphics card length against case clearance | Yes |
| R5 power supply rating against the card maker's stated wattage | Yes (as "PSU capacity") |
| R6 power supply form factor against the case | Added by the authors |

Across every combination of the 60 products, 30,445 of 1,000,000 pass all six rules.

Evidence: [compatibility rules](compatibility-rules.md); [research report](../research/results/report.md) sections 6–7; tests `tests/extended-compatibility.test.mjs`; commits `bc37bad`, `973fa83`, `bb39253`.

**State the scope of R5 in any reply:** it compares one manufacturer figure and does not add up the system's power draw.

## Requirement 3: a learner study of educational effectiveness

**Status: not addressed by this work.** No study has been run and no data about learning exists in this repository. The software results above are not evidence of educational effectiveness.

## Further change: the planner follows the new categories

The budget planner now plans all six parts with all six rules (commit `d3dd872`). It was not requested, but without it the new categories would not appear in planning.

| Measure (research report, sections 3, 7 and 8) | Before | After |
|---|---|---|
| Parts per planned build | 4 | 6 |
| Combinations passing every rule | 24 of 180 | 30,445 of 1,000,000 |
| Search nodes visited, rules only | 70 of 260 | 75,440 of 1,111,110 |
| Priced builds | 2 | 2,064 |
| Prices read | 29 October 2026 | 8 December 2026 |

## Figures from the earlier version that are now out of date

If the paper states any of these, they describe the earlier system: 15 products; three rules; a four-part planner; 180 combinations with 24 compatible; 70 of 260 search nodes; 8 priced products; 2 priced builds; a cheapest build of about ₹53,460. The paper was not read or changed as part of this work.

## What can and cannot be claimed

| Supported by saved evidence | Not supported |
|---|---|
| 60 real products with cited manufacturer sources | That the specifications were independently audited |
| Six rules with three-state results | That a passing build is fully compatible |
| The search matches brute-force enumeration over the full catalogue | That the rules or data are error-free |
| Search visits 93.21% fewer nodes than an unpruned tree on all 60 products | That the planner's search order is optimal (it is best of 720 orders on real prices, not on the full catalogue) |
| Prices are dated retailer listings | That they are current or representative of the market |
| | Any effect on learning |
