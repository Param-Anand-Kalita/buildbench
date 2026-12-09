# Research experiments

Reproducible experiments and validation for the NCDTE-2026 revision (paper TR2036). Results are saved in `results/`; `results/report.md` is the structured report.

## The saved results

`results/` holds one session, measured on 8 December 2026 against the application at commit `d3dd872`. Later commits changed documentation, source comments and the page description, not rules, data or the planner. **Running the scripts again overwrites these files**: copy the folder first if the saved figures are cited anywhere.

| File | Contents |
|---|---|
| `report.md` | The structured report |
| `experiments.json` | All experiment results and the environment |
| `comparison.csv`, `coverage.csv`, `price-records.csv` | Original against upgraded; coverage; price records |
| `rule-outcomes-*.csv`, `radiator-outcomes.csv` | Compatibility rule outcomes |
| `search-efficiency.csv`, `search-orders.csv` | Search measurements; all 720 orders |
| `budgets.csv`, `planned-builds.csv` | Budget results; all priced builds |
| `benchmark-summary.csv`, `benchmark-runs.csv` | Timings |
| `checks.json`, `browser-regression.json`, `screenshots/` | Automated checks, browser results, screenshots |

## Run

From the project root, with dependencies installed (`npm ci`):

```sh
npm run research              # experiments: about 2 minutes; writes experiments.json and the CSV files
npm run research:checks       # tests, type check, lint and production build; writes checks.json
npx next start -p 3150        # in a second terminal, after the build
AXE_PATH=/path/to/axe.min.js npm run research:browser -- http://localhost:3150
npm run research:report       # writes report.md from the saved results
```

`research:browser` needs Google Chrome (`CHROME_PATH` if it is not in the default Windows location). `AXE_PATH` is optional: a copy of axe-core's `axe.min.js` adds an accessibility audit; axe-core is not a project dependency.

## What each script does

- `experiments.mjs`: catalogue, rule and price consistency; the original system (rebuilt from commit `6999693` with `git show`) against the upgraded one; backtracking against brute-force enumeration of all 1,000,000 combinations and of every priced one; planner results against brute force at every build-total boundary; search efficiency; all 720 component search orders; the six budgets; repeated timings. It exits with code 1 if a correctness check fails, and lists data findings under `discrepancies`.
- `run-checks.mjs`: the project's automated checks, with their output recorded.
- `browser-regression.mjs`: all four modes in headless Chrome, with the Compatibility and Planner screens compared against the library; screenshots in `results/screenshots/`.
- `report.mjs`: the Markdown report, built only from the saved results.
- `catalogue-doc.mjs` (`npm run docs:catalogue`): writes `docs/hardware-catalogue.md` from the data.
- `check-docs.mjs` (`npm run docs:check`): checks figures and links in the active documents against the saved results and the code, and the demonstration guide's expected results against the rules.

## Reading the results

- "Compatible" means passing the six implemented rules, not complete hardware compatibility.
- Real prices were read on the date in `experiments.json`; the one experiment with made-up prices is labelled `SYNTHETIC` and only times the search.
- Counts are deterministic. Timings depend on the machine and vary between runs.
- Nothing here measures learning; that is the separate learner study.
