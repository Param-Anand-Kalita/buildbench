# Assumptions, limitations and known issues

## Assumptions

| Assumption | Where it applies |
|---|---|
| No front radiator is fitted | Budget planner (stated on the page). The checker asks instead. |
| A build is six parts; storage, CPU cooler and case fans are not part of it | Budget planner totals |
| The graphics card maker's stated power figure is the requirement, with no margin added | Rule R5 |
| An unlisted power supply size does not fit; adapter brackets are ignored | Rule R6 |
| Where a maker's documents disagree, the lower or more restrictive figure is right | Case clearances |
| A card clearance given by a case maker applies as written (the Cooler Master NR200P figure includes the power connector; connector position is not checked) | Rule R4 |

## What is not proven

- Passing six rules does **not** show that parts work together. See [compatibility rules](compatibility-rules.md) for the unchecked list, including BIOS support and total power draw.
- The CMK16GX4M1E3200C16 DDR4 kit's maker lists Intel 300–600 and AMD 300–500 series platforms. Builds pairing it with a 700-series board still pass the memory type rule.
- **Educational effectiveness has not been measured.** No learner study has been run.
- Brute-force comparison shows that the search returns what the rules allow. It does not show that the rules or the catalogue data are correct.

## Catalogue and pricing

- Ten products per category, chosen where the maker's specifications could be read automatically; some makers refused automated reading. ASUS dominates motherboards and graphics cards.
- Specifications were read once from manufacturer pages and documents, mostly by script. No second person has audited them. The three Intel processor pages added in the catalogue expansion could not be re-read automatically.
- 24 of 60 products have no price. No Mini-ITX motherboard is priced, so no Mini-ITX or SFX build is planned. The Fractal Terra and Corsair SF750 are priced but fit no qualifying build.
- 13 priced products rest on one listing. Two graphics card prices are marked unusually high (ASUS ROG Astral RTX 5090, ASUS Prime RTX 5070) and inflate the totals of builds that contain them.
- Two approved retailers were not read. See [pricing methodology](pricing-methodology.md).

## Testing

- Browser tests used headless Chrome with software rendering and device emulation. **No physical phone or tablet and no screen reader was used.**
- The revision's browser regression does not repeat the original project's touch-drag tests in Build mode.
- A deployment to Vercel was not tested after the revision.
- Timings come from one laptop and vary between sessions; only the saved session is quoted.

## Accessibility issues still open

From the axe-core audit saved in `research/results/browser-regression.json`. All are in interface code that the revision did not change.

| Issue | Impact (axe) | Where |
|---|---|---|
| Low colour contrast on the "Bench" part of the logo | serious | Header, all modes |
| Page title strip is not inside a landmark region | moderate | All modes |
| A scrollable details panel cannot be focused with the keyboard | serious | Build mode inspector, desktop width |

`npm run lint` also reports 21 accessibility-rule findings (15 of them `prefer-tag-over-role`) in the inherited interface code.

## Dependency vulnerabilities

`npm audit` on 9 December 2026:

| Scope | Total | Detail |
|---|---|---|
| Production dependencies | 1 low | `esbuild`: file read through its own development server on Windows. No npm script runs that server. |
| Including development tools | 8 (2 critical, 5 high, 1 low) | `tinypool` (critical, through the formatter `oxfmt`); `wrangler`, `miniflare`, `@cloudflare/vite-plugin`, `sharp`, `ws` (the unused Cloudflare tooling); `esbuild` |

Not fixed, because the fixes need large version jumps in tools the application does not use at run time. Removing the unused Cloudflare and Vite tooling would clear most of them. Advisories change; run `npm audit` again before publishing.

## Lint

29 errors and 1 warning, all predating the revision, in inherited interface code and `components/ui/`. The revision added none.

## Licence

Unresolved. The repository has no licence file; see "Licence status" in the [README](../README.md).

## Git history

This repository's history begins on 8 December 2026 with commit `6999693`, a single snapshot of the project as received for the revision. It was created because the folder had no Git repository.

- The commits cited under "Credits and project origins" in the README (`f925d93` to `4f4ac32`, `ebbda34`, `cf363dc`, `01c4386`) belong to an earlier repository and **are not present here**. They have not been verified from this copy.
- `git blame` attributes everything older than the revision to the snapshot commit and its committer. **That is not authorship.** The credits section is the record of who wrote what.
- No history was rewritten.
- If the earlier repository still exists (for example on GitHub), the two histories are unrelated. Do not force-push this one over it.

Commits from the revision carry a `Co-Authored-By` line for the AI assistant used to prepare them.
