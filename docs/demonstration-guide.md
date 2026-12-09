# Demonstration guide

About ten minutes, in a desktop browser. The compatibility and planner results below are checked against the code by `npm run docs:check`; the Explore and Build steps are not.

## Before you start

```sh
npm ci
npm run build
npm start
```

Open `http://localhost:3000`. Use a browser with hardware acceleration (WebGL 2). The prices shown are a snapshot from 8 December 2026: say so.

## 1. Explore (2 minutes)

1. Drag to rotate the PC; scroll to zoom.
2. Click **Motherboard** in the component list, then choose **Inspect in isolation** in the right panel. **Show full computer** returns.
3. Choose **Start guided disassembly** and remove a few parts.

Say: this 3D model is generic teaching hardware, not any catalogued product.

## 2. Build (2 minutes)

1. Open **Build**. The bench is empty.
2. Drag the chassis from the tray onto the workbench, then use each part's install button in the tray for the rest.
3. Point out that locked parts say what they need first. Finish at "PC assembled!".

## 3. Compatibility (3 minutes)

Open **Compatibility** and select:

| Part | Selection |
|---|---|
| CPU | Intel Core i3-12100F |
| Motherboard | ASUS PRIME H610M-CS D4 |
| RAM kit | G.Skill Ripjaws V 16GB (F4-3200C16S-16GVK) |
| Case | NZXT H3 Flow (2025) |
| Front radiator | No front radiator |
| Graphics card | ASUS Dual GeForce RTX 3050 6GB |
| Power supply | Cooler Master MWE Bronze 550 V3 |

Press **Run compatibility check**: all six rules pass. Open one **Evidence** list to show the sources.

Then show each of the other results, running the check after each change:

| Change | Expected |
|---|---|
| CPU to AMD Ryzen 5 5600 | R1 CPU socket **FAILED** |
| CPU back; power supply to Corsair SF750 | R6 form factor **FAILED** (an SFX unit in an ATX case) |
| Power supply back; case to NZXT H5 Flow (2024), radiator **Not stated** | R4 clearance **UNVERIFIED** |
| Radiator to **No front radiator** | R4 **PASSED** |
| Case to Cooler Master MasterBox Q300L (no radiator), card to ROG Matrix RTX 5090, power supply to NZXT C1200 | R4 **FAILED**: the card is longer than the case allows |

Say: a pass means these six rules passed, not that the whole PC is proven compatible.

## 4. Planner (3 minutes)

1. Open **Planner**. The default budget is ₹1,00,000: 290 qualifying builds, 20 per page.
2. Point to "What a total includes": storage and cooling are **not** included, and no front radiator is assumed.
3. Enter **60000**: nothing fits, and the page states the cheapest total, ₹66,699.
4. Enter **200000**: 1,920 builds. Page forward, and open **Price sources** on a card.
5. Enter **300000** and press **Last page**: single-listing and unusually-high price warnings appear.

## If asked

- **Is this proven to help students learn?** No. A learner study has not been done.
- **Are these prices current?** No. They are a dated snapshot.
- **Why do some parts never appear?** They have no verified price, or the rules cannot confirm them.
