# Farmmerce dashboards — local implementation, 28 October 2026

## Review

- Real account workspace: `http://localhost:5173/dashboard` (admin also `/admin`).
- Development design preview: `http://localhost:5173/_design/workspace`.
- The preview switches between admin, customer and supplier. Account figures and orders are illustrative; public catalogue and bundle data come from the local API. Management writes are disabled. No authenticated identity is injected or account created. Vite excludes this route and its fixture module from the production build.
- No deployment, push or commit was performed.

## Delivered

- Shared forest-and-cream workspace with the abstract seed identity, responsive sidebar, phone navigation, keyboard focus management and working Supabase sign-out.
- Customer overview, real marketplace search and category-based segments, recent orders, detailed order book, group membership history, bundles, meal planner, profile and public source lookup.
- Admin overview: open orders, recorded order value (explicitly not confirmed revenue), supplier requests, published/draft/held batches, incomplete source coverage, low-stock listings and settlement counts.
- Admin order search/filter/details and explicitly reviewed fulfilment updates. Valid forward transitions, terminal delivered/cancelled states, stale status/note conflicts and transactional customer notification creation.
- People search, role filtering, profile inspection and reviewed role changes. An administrator cannot change their own role here.
- Supplier overview, own line items and line totals in mixed-supplier orders. Only admins can change the whole order through the new workspace API.
- Existing product, bundle, group-deal, category, recipe, application and settlement tools retained in the new shell. Read failures get retry states. Application and settlement actions check the response before reporting success. Settlement labels describe recording an accounting workflow, not sending money.
- Removed unsupported customer discount codes/free-delivery promises and invented carbon figures from dashboard presentation.
- Fixed authenticated profile, supplier-application and notification requests; public supplier profiles redact bank/account details.
- Product QR controls now point to the general source record and batch management. Specific consignments use the batch labels in Traceability.

## API and access

New router: `src/routes/workspace.ts`.

- `GET /api/workspace/summary?mode=admin|supplier` — otherwise personal shopping overview.
- `GET /api/workspace/orders?mode=admin|supplier` — otherwise own purchases.
- `PATCH /api/workspace/orders/:id` — admin only; status, trackingNote, expectedStatus and expectedTrackingNote required.
- `GET /api/workspace/group-purchases` — own memberships only; member identities excluded.

The new router verifies the session and reloads the account role from storage. URL-supplied user IDs or client-supplied roles cannot expand its scope. Existing admin operations, account details, notifications, settlements and catalogue-management writes also use the strict session verifier. Public catalogue reads and redacted supplier profiles remain available.

No schema change was needed for these dashboards. The earlier traceability migration is still required by the source-related overview counts.

## Verification

- Frontend TypeScript and production build passed. Existing large-bundle and old Browserslist warnings remain.
- Backend TypeScript passed.
- `npm run test:workspace`: real database-backed HTTP tests for role spoofing, customer/supplier isolation, mixed-order totals, personal/admin summary separation, status validation, stale edits, customer notifications and private group memberships. Fixtures are created in a transaction and rolled back; no test accounts/orders remain. Database sequence values may advance.
- `npm run test:trace`: both existing traceability tests passed.
- Running API smoke checks: anonymous access to workspace, admin, private account, notification and settlement data returns 401; anonymous catalogue/deal-management writes return 401; public bundle reads return 200; public supplier profiles exclude private fields.
- Browser review at desktop width and 390 px: navigation, keyboard menu dismissal/focus, order search/status filters/expanded details/empty results, group participation view, segment navigation and honest empty inputs category. Fixed a fieldset-induced horizontal overflow in bundles. Main content no longer scrolls sideways in these tested views.
- Preview fixtures were confirmed absent from production assets.

## Boundaries

- A genuine signed-in browser walkthrough of live account management is still outstanding. No credentials were invented or reused to bypass sign-in.
- Source records are not yet allocated to individual order items. The order screen states this; its links show product source records rather than claiming to identify the purchased batch.
- Group participation is not a confirmed payment/order. Settlement records are not proof of bank transfer. No external payment was made by these tests.
- Overview data refreshes on entry/manual refresh; notifications poll every 30 seconds. This is not a realtime operations service.
- Lists are suitable for the current pre-launch dataset; pagination and operational scale limits remain future work.
- Several retained management forms still use native alerts/confirmation prompts. This work is not a complete marketplace security or launch-readiness review: legacy checkout/payment, group-start/join and delivery flows need their own review before launch.
