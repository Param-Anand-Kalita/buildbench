# BuildBench — Virtual PC Assembly Lab

A browser-based Three.js lab for learning how a typical ATX desktop computer fits together. It has four modes:

| Mode | What it does |
|---|---|
| **Explore** | Rotate, isolate and take apart a generic 3D PC |
| **Build** | Assemble one from an empty workbench by dragging parts onto their mounts |
| **Compatibility** | Check six real parts against six documented rules |
| **Planner** | List builds of those six parts that fit a budget in rupees |

The catalogue holds 60 real products with cited manufacturer sources; 36 have a dated retail price. "Compatible" means passing the six implemented rules, not proof that a computer will work. No study of whether the lab helps people learn has been carried out.

The inherited project this repository builds on was titled "Inside the PC" (see [Credits and project origins](#credits-and-project-origins)). The npm package name is `buildbench`.

## Install and run

Requires Node.js 22.18 or newer (the `engines` field in `package.json`). The tests load TypeScript directly through Node's type stripping. The project was developed and tested on Node.js 24.22.1.

```sh
npm ci            # install the locked dependencies
npm run dev       # development server, http://localhost:3000
```

For a production build:

```sh
npm run build
npm start
```

The Three.js scene loads on the client. Fonts, geometry and textures are in the build; the model downloads no external 3D assets. A ten-minute walkthrough is in the [demonstration guide](docs/demonstration-guide.md).

## Technology stack

- **Framework:** Next.js 16.4.6 (App Router; Turbopack for `npm run dev` and `npm run build`).
- **Language and UI:** TypeScript 5.9.3 (strict mode), React 19.2.9, shadcn-style components in `components/ui/` (most built on Base UI), lucide-react icons.
- **3D:** three 0.185, client only.
- **Styling:** Tailwind CSS 4.2.1 plus a global stylesheet, `app/globals.css`, holding the Blueprint Bench design tokens. Geist Sans and Geist Mono through `next/font`.
- **Tooling:** oxlint, oxfmt and Node's built-in test runner.
- **Deployment:** configured for Vercel (`vercel.json`). `vite.config.ts`, `.openai/hosting.json` and the `vinext`, `vite`, `wrangler` and Cloudflare packages remain in the repository but no npm script uses them.

## Explore

- Drag to orbit; right-drag to pan; scroll or pinch to zoom.
- Select a component in the model or component list to read its role and connections.
- Isolate any component to examine it from every side.
- Remove and reinstall parts individually, or spread out the complete assembly with the spacing slider.
- Start guided disassembly for a nine-step sequence, leaving the chassis as the final structure.
- Show labels, hide individual parts, choose front/side camera views, or enter focus mode for projection.
- Keyboard: R resets, L toggles labels, Escape exits isolation/focus. Focus the canvas for arrow-key panning and +/− zoom.

The 10 component groups are the chassis, side panel, motherboard, CPU, CPU cooler, RAM pair, graphics card, NVMe SSD, PSU and front fan pair. It is a generic teaching model, not a manufacturer-specific CAD assembly. Cables and fasteners are simplified and the connections are not a physical repair procedure.

## Build

Choose **Build** in the header. The workspace starts **empty**: no part is drawn in the 3D view and progress reads 0 / 10. All ten parts wait in the parts tray, in assembly order.

- **Order is enforced.** A part can be installed only when the parts it sits in or on are already installed: the chassis comes first, the CPU needs the motherboard, the CPU cooler needs the CPU, and so on. Locked cards say what they still need. The next part is marked NEXT, and an assembly rail with one segment per part shows what is installed, what is next and what remains.
- **Drag the real 3D part.** Drag a ready card (with a mouse or a finger) into the 3D view. The actual model follows the pointer and the part's mount highlights: blue while you search, green when you are over the correct mount, and a red flash if you let go elsewhere. Releasing over the mount installs the part.
- **A missed drop is recoverable.** Releasing the part elsewhere in the workspace leaves it **loose**: it stays where you let go, is marked Loose, is not installed and is not counted in progress. Pick it up again in the 3D view, or from its tray card, and retry. Releasing outside the workspace, or pressing Escape, cancels the drag.
- **Other ways to install.** Every ready card has an Install button, and the inspector offers the same action. Removing an installed part also removes anything that sits on it (never the chassis). Reset starts the build again, and R resets from the keyboard.
- **Installation guidance.** Select any part, installed or not, and the inspector shows where it belongs (its mount), which prerequisites are installed or still missing, whether the part is in the tray, loose in the workspace or installed, and what to do next. Specifications in the inspector describe illustrative hardware.
- **Finishing.** When all ten parts are installed the dock reports "PC assembled!" and offers to build again or to explore the finished PC.

## Compatibility checker

Choose **Compatibility** to check a CPU, motherboard, RAM kit, case, graphics card and power supply. Each rule reports `PASSED`, `FAILED` or `UNVERIFIED`, with an explanation and its evidence.

1. **CPU–motherboard:** the sockets match.
2. **RAM–motherboard:** the memory type (DDR4 or DDR5) matches.
3. **Motherboard–case:** the case takes the board's form factor, within any documented width.
4. **Graphics card–case:** the card is within the strictest clearance the case documents.
5. **Graphics card–power supply:** the rating is at least the figure the card maker states. This **does not guarantee that the complete system is power compatible**.
6. **Power supply–case:** the case takes the supply's form factor.

Where a case's clearance depends on a front radiator, the checker asks whether one is fitted; "not stated" is never read as "none". A part that is not selected leaves its rules unverified. Full semantics and what is not checked: [compatibility rules](docs/compatibility-rules.md).

## Hardware catalogue

Ten each of CPUs, motherboards, RAM kits, cases, graphics cards and power supplies, covering AM4, AM5, LGA1700 and LGA1851. A fact that could not be confirmed is left undefined, which gives `UNVERIFIED`. Where a maker's documents disagree, the lower or more restrictive figure is used and shown with the case.

Every product, source and price: [hardware catalogue](docs/hardware-catalogue.md). Data lives in `lib/compatibility-catalogue.ts` and `lib/price-catalogue.ts`.

## Budget planner

Choose **Planner** to list six-part builds under a budget. The box starts at ₹1,00,000. **Storage, a CPU cooler and case fans are not included**, and **no front radiator is assumed**. Builds are ranked by estimated cost; the planner does not score performance.

- **Search.** `lib/build-planner.ts` runs a depth-first backtracking search, applying each rule as soon as both of its parts are chosen and dropping branches that cannot fit the budget. FAILED and UNVERIFIED combinations are excluded.
- **Budget labels.** **Within budget**: the highest total fits. **May exceed budget**: only the lowest total fits.
- **Results.** Every qualifying build is found and counted; the page shows 20 at a time.
- **Prices.** In-stock listings of the exact model read on 8 December 2026, with minimum, median and maximum. Single-listing and unusually high prices are marked. See [pricing methodology](docs/pricing-methodology.md).

Search statistics and verification: [technical notes](docs/budget-planner-technical-notes.md).

## Responsive layout and touch

- **1200 px and wider:** the component library or parts tray on the left, the flexible 3D view in the middle and the inspector on the right. **900–1199 px** keeps three columns with narrower side panels.
- **640–899 px:** the 3D view takes the full width at a fixed height, with the library or tray as one sideways-scrolling strip under it and the inspector below.
- **Below 640 px:** the 3D view comes first, followed by Parts and Details tabs that share the space under it. The view is sized so that the view, the tabs and the strip fit on one screen once the header has scrolled away, so a part can be dragged from the strip into the view.
- **A phone on its side** (short landscape, 780 px or wider) uses a compact three-column layout; narrower short landscape screens use the stacked layout with a taller view.
- The 3D view keeps the same size when a selection, a tab or the tray changes, and its height is set in `svh` units so that a phone's address bar showing or hiding does not resize it and re-frame the camera.
- **Touch:** ready tray cards use `touch-action: pan-x` in the strip and `pan-y` in a vertical list. Swiping along the tray scrolls it, and moving across it starts a drag of the real 3D part; a drag only begins once the finger has moved across the tray's scroll axis. The 3D view uses `touch-action: none`, so one finger orbits and two fingers pinch, and the page is scrolled from the tray, the tabs or the header. A drag disables camera orbit for its whole duration, and a cancelled gesture leaves nothing loose or installed.
- Touch targets are at least 40 px on touch screens (32–36 px in short landscape). The layout uses `viewport-fit=cover` with safe-area insets, and pinch zoom of the page is not disabled.

**Testing status.** Before the 2026 revision, the layouts and the touch behaviour were exercised in headless Chrome with DevTools device and touch emulation, which sends real touch events through Chrome's input pipeline (swipes, drags, cancelled gestures, pinch) at widths from 320 to 1920 px. This is **emulation, not a test on a physical phone or tablet: no physical-device testing has been done.** Behaviour on real hardware is unverified, in particular iOS Safari, genuine inertial scrolling and multi-finger accuracy, the real address-bar behaviour that the `svh` sizing is meant to absorb, and iOS-only touch-callout handling.

The revision's browser regression (`research/browser-regression.mjs`) checks all four modes for horizontal overflow at 320 to 1440 px. It does not repeat the touch-drag tests.

## Implementation

- `lib/tower.ts`: procedural model, instanced details, material/label generation (inherited foundation).
- `lib/pc-scene-engine.ts`: lighting, shadows, picking, camera fitting, exploded assembly, drop-target display, dragging of parts and resource cleanup.
- `lib/components-data.ts`: teaching content, extraction dependencies and reinstallation rules.
- `lib/assembly.ts`: the Build assembly order, each part's install requirements and mount site, where a part currently is (tray, loose or installed) and what a drop means.
- `lib/drop-targets.ts`: pure geometry helpers for mount zones, drag placement and resting a released part on the workbench.
- `components/hardware-lab.tsx`: Explore, the responsive workbench and teaching interactions.
- `components/build-mode.tsx`: Build mode: the parts tray, pointer dragging from the tray and from the 3D scene, loose parts and the assembly dock.
- `components/pc-viewport.tsx`: the React wrapper around the Three.js scene.
- `components/app-header.tsx`: the BuildBench header and Explore / Build / Compatibility / Planner navigation shared by every mode, and the context strip under it. `app/page.tsx` owns which mode is shown.
- `components/viewport-toolbar.tsx`: the camera-view, zoom and labels row above the 3D canvas, shared by Explore and Build.
- `components/part-inspector.tsx`: the selected-part inspector shared by Explore and Build (identity and state, role, analogy, connections, specifications, the fact to remember, pinned actions).
- `components/install-guidance.tsx`: Build mode's installation guidance (mount site, prerequisites, location, next action), derived only from `lib/assembly.ts` and the build state.
- `components/panel-tabs.tsx`: the Parts / Details tab switch shown under the 3D view below 640px; `components/reveal-in-list.ts` scrolls a tray or library strip (sideways or vertically, never the page) to the selected item.
- `components/assembly-rail.tsx`: the segmented progress rail used for the Build assembly sequence and for Explore's guided disassembly. It keeps no progress state of its own.
- `lib/webmcp.ts`: optional, feature-detected agent tools for reading, inspection and assembly spacing.
- `lib/compatibility-catalogue.ts`: sourced CPU, motherboard, RAM, case, graphics card and power supply data for the compatibility checker.
- `lib/compatibility.ts`: the six pure rule functions and the overall report logic, used by both the checker and the planner; no React or Three.js.
- `components/compatibility-checker.tsx`: the checker screen.
- `lib/price-catalogue.ts`: observed in-stock prices, sources and exclusion reasons for the budget planner (data only).
- `lib/build-planner.ts`: price statistics, the generic backtracking search and the budget planner over the existing catalogue and rules; no React or Three.js.
- `components/budget-planner.tsx`: the Planner screen.
- `tests/`: unit tests for the 3D lab's logic, the rules, the catalogue, prices and the planner.
- `research/`: reproducible experiments, their saved results and the document checks.
- `docs/`: [documentation index](docs/README.md).

Rendering requires WebGL 2 and hardware acceleration. An accessible explanation list remains available when WebGL cannot initialize. Reduced-motion preferences disable automatic rotation and smooth movement. The renderer pauses drawing when the scene is unchanged and caps its pixel ratio for classroom devices.

## Testing

```sh
npm test            # unit tests
npm run typecheck
npm run lint        # exits with errors that predate the revision (see below)
npm run build
```

Tests cover assembly order and drag geometry, geometry integrity, the optional agent tools, each compatibility rule, catalogue and price integrity, and the planner, which is compared with brute-force enumeration.

`npm run lint` reports 29 errors and 1 warning (counted on 9 December 2026), all in inherited interface code, `components/ui/` and a config file.

## Reproducing the research results

```sh
npm run research          # experiments (about 2 minutes)
npm run research:checks   # tests, type check, lint, build
npm run research:report   # rebuilds the report from the saved results
npm run docs:catalogue    # rebuilds docs/hardware-catalogue.md
npm run docs:check        # checks figures in the documents against the saved results and the code
```

The browser regression needs a running server and Google Chrome. Running the experiments **overwrites** `research/results/`; keep a copy if you need the saved figures. Details: [research/README.md](research/README.md).

## Known limitations

Six rules do not cover everything; 24 products have no price; accessibility issues and development-tool vulnerabilities remain; no physical-device or learner testing has been done. See [limitations and known issues](docs/limitations-and-known-issues.md).

## Learning references

Component explanations were checked against [Intel’s PC assembly guide](https://www.intel.com/content/www/us/en/gaming/resources/how-to-build-a-gaming-pc.html). Example specifications in the 3D model describe fictional hardware and are not a compatibility or shopping list. The compatibility checker uses its own catalogue of real products with cited sources, described above.

## Credits and project origins

This repository builds on an existing project, and its Git history is the record of who wrote what.

> **Note on this copy's Git history (added December 2026).** This repository's history begins with commit `6999693`, a single snapshot made for the revision. The commits cited below are from an earlier repository and are **not present here**, so they cannot be checked from this copy, and `git blame` does not show who wrote the older code. The credits below are unchanged. No history was rewritten. Details: [Git history](docs/limitations-and-known-issues.md#git-history).

**Inherited foundation.** The first five commits (`f925d93` to `4f4ac32`, 26 October 2026) are authored as `manish-terminal`. They are the working application this repository started from: the Next.js project and its tooling configuration, the Three.js 3D explorer and its procedural PC model (`lib/tower.ts`, `lib/pc-scene-engine.ts`, `lib/components-data.ts`), the Explore interface (`components/hardware-lab.tsx`, `components/pc-viewport.tsx`), an earlier version of Build mode (`components/build-mode.tsx`), the optional agent tools (`lib/webmcp.ts`), the `components/ui/` kit, an initial test file and the original README, titled "Inside the PC". The reference to Intel's PC assembly guide comes from that README.

**Added in this repository.** From 28 October 2026, commits by `Param-Anand-Kalita` (`ebbda34`, `cf363dc` and `01c4386`) added the rule-based compatibility checker with its sourced catalogue (`lib/compatibility.ts`, `lib/compatibility-catalogue.ts`, `components/compatibility-checker.tsx`) and the 3D assembly workflow: assembly order and locks, drop-target geometry and loose parts (`lib/assembly.ts`, `lib/drop-targets.ts`), together with a reworked pointer-driven Build mode, extensions to the scene engine, and their tests. The Blueprint Bench redesign and the BuildBench branding came after those commits: the shared header and navigation, the workspace layout, the redesigned parts tray and component library, the unified inspector with installation guidance, the assembly rail, the restyled compatibility checker and the responsive and touch behaviour. Several of these changes modify files that originate in the inherited foundation (`components/hardware-lab.tsx`, `components/build-mode.tsx`, `components/pc-viewport.tsx`, `lib/pc-scene-engine.ts`, `app/globals.css`, `app/layout.tsx`, `app/page.tsx`), and those files remain derived from the inherited code.

**What this repository does not record.** There is no upstream remote and no source URL for the inherited commits. There is no LICENSE, NOTICE or AUTHORS file in the working tree or in any commit, and GitHub's metadata for this repository (checked on 29 October 2026) shows that it is not a fork and has no detected licence. A Git author name is not a verified identity, and two of the inherited commits carry a placeholder email address rather than a real one. Where the inherited code was first published, and on what terms, is therefore **not known from this repository**. Add the original source link here once it has been confirmed.

**Third-party software and references.** Next.js, React, three.js, Base UI, lucide-react, Tailwind CSS, the shadcn tooling behind the `components/ui/` files and the other dependencies listed in `package.json` remain under their own licences; see each package's licence file in `node_modules`. The Intel guide and Three.js are linked from the in-app teaching guide. Compatibility specifications are cited to the manufacturers' own pages in `lib/compatibility-catalogue.ts`, and product names belong to their owners.

## Licence status

**Unresolved.** This repository contains no licence file. No open-source licence has been added or assumed, and nothing in this README grants permission to copy, modify or redistribute the code: the credit above is attribution, not permission. This repository does not document the inherited code's author as having granted any licence or permission. Without a licence, others generally have no right to reuse code (this is general information, not legal advice).

Before the repository is redistributed or shared more widely, the licence and permission status of the inherited foundation should be confirmed with its author, and a licence for the whole work should be chosen by whoever holds the rights to it. The files added in this repository that stand alone are not derived from the inherited code, but every file listed above as modified from the inherited foundation is, so how it may be licensed depends on how the inherited code's terms are resolved.
