# Marketplace meal planner — 29 October 2026

## Current implementation

- Budget opens at ₦30,000. The input inserts commas while typing, removes unwanted leading zeros, supports clearing and editing in the middle, and sends a numeric value to the API. All displayed costs use grouped naira formatting.
- The planner resolves ingredients against actual food products in the marketplace, including product IDs, seller, price, listing unit, stock and current availability. It does not create products or invent stock.
- Name/token identity checks prevent eggs matching garden egg, palm oil matching coconut oil, or Ofada rice silently becoming another rice variety. Farm inputs and nonfood listings are excluded. Generic ingredient varieties remain visible as the exact selected listing name.
- A single stock balance is used across the entire generated plan. Duplicate uses of a SKU are combined in the ingredient shopping list, with quantities, unit prices, line totals and an overall basket estimate.
- Budget calculations use integer kobo. Affordable options are chosen deterministically; missing meal slots are reported as a partial plan.
- Recipes with zero/invalid ingredient quantities, missing portions or unavailable ingredients are excluded and listed for review. Ingredients are never treated as free because the stored quantity is zero.
- One bulk basket update transfers the exact shopping list. Existing basket quantities are considered before adding; repeat addition of the same generated plan is disabled. This does not reserve stock; checkout remains authoritative.
- Standalone and dashboard planners share the same implementation. Preview → Customer → Meal planner uses the real local catalogue, not illustrative ingredient fixtures.

## Verification

- Six backend tests passed: ingredient identity, real-SKU shopping-list metadata, cumulative stock, duplicate ingredient allocation, missing/invalid/future products, deterministic pricing, budget/stock reconciliation and input validation.
- Backend TypeScript and frontend production build passed. Existing large-bundle and old Browserslist warnings remain.
- Live read-only API check at ₦30,000 returned a ₦27,900 basket using Fresh Eggs (Crate), Green Bell Peppers, Spring Onions and White Yam. All IDs, units, prices and stock quantities were reconciled against the public product catalogue.
- Browser checks verified default 30,000, leading-zero removal (020000 → 20,000), 100,000 formatting, clearing/retyping and insertion into the middle of a formatted amount.
- An isolated preview tab transferred four grouped SKUs, three listing units each, to a basket totaling ₦27,900; repeat addition was disabled. The temporary tab was closed and its in-memory test basket discarded. No order, stock reservation or payment was created.
- No recipe or product records were changed; nothing was deployed.

## Remaining recipe-data and product scope

The current nine recipes still have ingredient-data gaps. At the time of verification, seven needed ingredient or quantity review. A ₦30,000 three-day request matched three of nine meal slots, and the interface explicitly reports the partial result.

Quantities mean marketplace listing units (for example a crate or a 5kg bag), not individual cooking portions. Existing recipe quantities need editorial review before claiming household-sized ingredient accuracy. The system does not invent gram-to-pack conversions. Household-size scaling, saved plans and dietary/allergen preference controls remain outside this implementation.
