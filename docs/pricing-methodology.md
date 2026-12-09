# Pricing methodology

Prices are held in `lib/price-catalogue.ts`: one record for each of the 60 products. They are **listed prices in rupees read on 8 December 2026**, not live prices.

## Sources

- **Approved retailers:** MD Computers, PrimeABGB, Vedant Computers, EliteHubs, Computech Store, PC Studio.
- **Read on 8 December 2026:** PrimeABGB, Vedant Computers, Computech Store, PC Studio.
- **Not read:** MD Computers refused (HTTP 403) the request for its product list. EliteHubs asks automated agents for a signed bot identity or registered profile that the research did not have. Neither restriction was worked around.
- **Never used:** Amazon.in and Flipkart marketplace listings.

## How a listing was found and read

1. Product pages were found through each retailer's published sitemap. Computech Store's rules forbid query strings, so only the first page of its sitemap was read.
2. Pages were requested with a plain client name that identified an AI agent, about one per second per site.
3. Price and stock were taken from the page. Both its structured data and its stock label had to agree for a listing to count as in stock.

## What is counted

- Only **in-stock** listings of the **exact catalogue model**, or a variant that the record names.
- **One observation per retailer.** If a retailer lists the same product twice, the lower price counts.
- Where a case is sold in several colours, one named colour is priced: the one with the most in-stock listings.
- Retail boxed processors only; OEM or tray packs are rejected.
- Every other listing seen of the product or a close variant is kept under `rejected` with the reason.

A record's minimum, median and maximum come from its observations (an even count takes the mean of the two middle values). A product with no counted listing is `unverified`, with one of: `out-of-stock-only`, `not-listed`, `variant-ambiguous`, `different-model`. It is left out of budget results and never given an estimated price.

## Flags

- **Single listing:** the price rests on one observation. The planner marks it.
- **Unusually high:** a single in-stock price more than 25% above every one of at least two other listings of the same model. The planner shows the other figures beside it.

## Limits

- One snapshot date. Prices, especially memory and graphics cards, can change quickly.
- No shipping, bank offers or taxes beyond what the listed price includes.
- Many products rest on one listing.
- Prices were read once by script and checked against the saved page text. No independent person has re-verified them.
- Coverage and current counts: [research report, section 4](../research/results/report.md).

## History

The earlier prices of 29 October 2026 are kept as test data in `tests/fixtures/`, so older budget tests still assert the same totals. The older method description is in [history](history/README.md).
