# BuildBench: project completion report

Date: 9 December 2026. Covers the software and documentation work for the minor revision of paper TR2036 (NCDTE-2026). The paper itself was not read or changed.

## 1. Outcome

| Reviewer requirement | Status |
|---|---|
| Larger catalogue with graphics cards and power supplies | Done: 60 real products, 10 in each of 6 categories |
| More compatibility rules, including GPU clearance and PSU capacity | Done: 3 rules added, 6 in total |
| Learner study of educational effectiveness | **Not done.** Outside this work; no learning data exists |

Details and the evidence for each: [reviewer evidence](reviewer-evidence.md).

## 2. What was delivered

| Stage | Result | Commits |
|---|---|---|
| Baseline and security | Git repository, validated baseline, Next.js and React security updates | `6999693`, `a23c0aa` |
| Rules | Graphics card clearance, power supply wattage and power supply form factor | `bc37bad` |
| Catalogue | 60 products with manufacturer sources | `cfac102`, `973fa83`, `3885a2f` |
| Checker screen | Six selectors, front radiator question, six results | `bb39253` |
| Prices | 36 products priced from dated retailer listings | `ed6f315`, `209adfe` |
| Planner | Six parts, six rules, 20 results per page | `d3dd872` |
| Validation | Experiments, saved results, report, screenshots | `432df05` |
| Documentation | This documentation set | branch `phase-8/documentation` |

The 3D Explore and Build modes were not changed by the revision work.

## 3. Documentation stage

- README rewritten for the current system. Original credits and licence status kept word for word, with a note on the Git history.
- New: [hardware catalogue](hardware-catalogue.md) (generated from the data), [compatibility rules](compatibility-rules.md), [pricing methodology](pricing-methodology.md), [demonstration guide](demonstration-guide.md), [limitations](limitations-and-known-issues.md), [reviewer evidence](reviewer-evidence.md) and a [documentation index](README.md).
- Pre-revision documents kept unchanged in [history](history/README.md).
- New commands: `npm run docs:catalogue` and `npm run docs:check`.

Corrections made while cross-checking:

- The technical notes quoted timings and search counts that were not in the saved results. They now quote only the saved session.
- The page's metadata description still said "three documented fit rules". It now says six. Nothing visible on screen changed.
- The research report said the brute-force comparison "shares no code with the search". Both use the same rule functions, and it now says so. Rupee amounts and counts are also grouped consistently.
- Outdated source comments were corrected.

## 4. Final validation (9 December 2026)

| Check | Result |
|---|---|
| Unit tests | 114 of 114 pass |
| Type check | Pass |
| Lint | 29 errors, 1 warning: identical to the baseline, none new |
| Production build (clean) | Pass |
| Browser: checker | 49 of 49 |
| Browser: catalogue | 9 of 9 |
| Browser: planner | 42 of 42 |
| Browser: Explore and Build smoke test | Screen text and screenshots identical to the reference taken before the planner change |
| Documents against saved results and code (`npm run docs:check`) | Pass |

The browser suites in this table ran in headless Chrome from temporary scripts that are not in the repository. The repository's own browser regression was not rerun, so that the saved research results stay as measured: it recorded 45 of 45 on 8 December 2026.

## 5. Headline research figures

Measured 8 December 2026 on one laptop; full [report](../research/results/report.md).

| Measure | Value |
|---|---|
| Six-part combinations passing all rules | 30,445 of 1,000,000 |
| Search nodes visited against an unpruned tree | 75,440 of 1,111,110 (93.21% fewer) |
| Rule evaluations against brute force | 122,935 against 6,000,000 (97.95% fewer) |
| Priced builds | 2,064 |
| Planner against brute force, budgets tested | 8,124, no mismatches |

## 6. Remaining limitations

- Six rules do not prove that a computer will work: BIOS support, total power draw, cooler fit and connectors are among the things not checked.
- 24 of 60 products have no price; no Mini-ITX or SFX build can be priced.
- 13 prices rest on one listing and 2 are unusually high. All prices are a single dated snapshot.
- Product data was read once and has not had an independent audit.
- Three accessibility issues and the lint findings in inherited code are open.
- `npm audit` reports 1 low vulnerability in production dependencies and 8 including development tools.
- No physical device, screen reader, deployment or learner testing.
- The licence of the inherited code is unresolved, and its original commits are not in this repository.

Full list: [limitations and known issues](limitations-and-known-issues.md).

## 7. Recommended next steps

**Before submitting the revision**

1. Check [reviewer evidence](reviewer-evidence.md) against the actual review text.
2. Update the paper's figures; the superseded ones are listed in that document.
3. Run the learner study, or state plainly that educational effectiveness has not been evaluated.
4. Check the conference's rules on disclosing AI assistance.
5. Hand-check the two unusually high graphics card prices and a sample of product specifications.

**Before publishing the code**

6. Approve the merge of the documentation branch.
7. Reconnect with the earlier repository without force-pushing over it.
8. Settle the licence with the author of the inherited code.
9. Remove the unused Cloudflare and Vite tooling, then rerun `npm audit`.
10. Verify the Vercel deployment.

**Later improvements**

11. Fix the three open accessibility issues and test with a screen reader and physical devices.
12. Look for prices for the ASUS B650E-I and Cooler Master NR200P by hand at the two retailers that were not read.
