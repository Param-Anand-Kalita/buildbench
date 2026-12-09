# Compatibility rules

Six rules, implemented as independent, pure functions in `lib/compatibility.ts`. The Compatibility screen and the Budget planner use the same functions.

**What "compatible" means here:** the parts pass these six rules. It does **not** show that they will work together as a complete computer.

## Three results

| Result | Meaning |
|---|---|
| `PASSED` | The documented facts satisfy the rule |
| `FAILED` | The documented facts break the rule |
| `UNVERIFIED` | A part is not selected, a fact is not documented, or the answer depends on something the checker was not told |

A missing value is never read as a pass. The overall result is `FAILED` if any rule failed, otherwise `UNVERIFIED` if any is unverified, otherwise all rules passed. Each result carries an explanation and the evidence it used, naming the manufacturer.

## The rules

| # | Rule id | Passes when | Fails when |
|---|---|---|---|
| R1 | `cpu-motherboard` | CPU socket equals board socket (AM4, AM5, LGA1700, LGA1851) | they differ |
| R2 | `ram-motherboard` | memory type (DDR4 or DDR5) matches | they differ |
| R3 | `motherboard-case` | the case lists the board's form factor, and the board is within any width limit the maker documents for it | the form factor is not listed, or the board is too wide |
| R4 | `gpu-case` | card length is within the strictest documented clearance that applies (equal passes) | the card is longer than every documented limit |
| R5 | `psu-gpu` | supply rating is at least the figure the card maker states (equal passes) | the rating is lower |
| R6 | `psu-case` | the case lists the supply's form factor (ATX, SFX, SFX-L) | it does not |

### R3: width limits

E-ATX has no single standard width, so a case that lists E-ATX without a maximum width gives `UNVERIFIED` for an E-ATX board.

### R4: clearance and configurations

A case may document several limits for different configurations. A card passes only within the strictest. A card between the strictest and roomiest limit is `UNVERIFIED`, because it depends on how the case is set up.

**Front radiator.** The checker asks whether one is fitted for cases whose clearance depends on it.

- "No front radiator": radiator limits are set aside.
- "Fitted" or "Not stated": radiator limits apply. Where the maker gives no figure with a radiator, the card cannot pass.
- "Not stated" is never treated as "none".

Other conditions, such as a side radiator or a drive bracket layout, are not asked about, so a card they affect stays `UNVERIFIED`.

**Conflicting documents.** Where a maker's own documents disagree, the lower or more restrictive figures are used and the conflict is shown with the case.

### R5: the power figure

The figure is the card maker's own, labelled as that maker words it: *recommended*, *minimum* or *required*. No margin is added. Passing **does not guarantee that the complete system is power compatible**: processor and other component draw and power connectors are not checked.

### R6: adapters

Adapter brackets are not considered. Power supply length is not checked.

## Not checked by any rule

BIOS and chipset support, memory speed or capacity, qualified memory lists, CPU cooler fit, graphics card thickness, power supply length, power connectors, total system power draw, storage.

## Where the facts come from

`lib/compatibility-catalogue.ts`, listed in [hardware-catalogue.md](hardware-catalogue.md). Every product cites a manufacturer page or document and the date it was read.
