# Product-dependent delivery scheduling

Implemented locally on 28 October 2026. No website deployment or real payment was performed.

## Customer flow

Checkout loads current product availability. Customers choose **everything together** or **separate deliveries are okay**, then request a preferred date. Together uses the latest recorded availability among the basket items; split uses the earliest. A missing availability date is shown as unconfirmed, rather than promising immediate delivery. Server validation is authoritative and uses Africa/Lagos calendar days.

The preferred date and preference are stored on the order. This is a request; actual scheduled deliveries are separate records. Delivery charges are shown as requiring confirmation, replacing the former unconditional “FREE” claim. No automatic surcharge is implemented.

My orders and the dashboard show the requested day, each scheduled delivery's date/time window/items/quantities, and quantities still waiting for a date. Suppliers see only their own items in shared orders.

## Admin flow

Open **Orders → an order → Delivery plan**.

1. Review product availability. Admins may update the expected available-from date for each product. The API also permits a supplier to update their own product.
2. Select the unscheduled items and quantities, delivery day, optional time window and customer-facing note.
3. Review and confirm the schedule. The customer receives an in-app notification.
4. Mark each delivery dispatched, then delivered. Future-dated deliveries cannot be dispatched early.

An order requesting everything together cannot be split. Allocated quantities cannot exceed the ordered quantities; cancelled plans release their allocation. Only when every ordered unit is delivered does the whole order become DELIVERED. Generic order status controls cannot bypass an active delivery plan; initial order confirmation is still allowed.

To reschedule an un-dispatched delivery, cancel its plan and create a replacement. The cancellation remains in the history. No delete endpoint is provided. Changes to a product's availability do not silently rewrite existing scheduled deliveries; admins must review those plans.

## Storage and API

The additive migration `prisma/migrations/20261028_product_delivery_plans/migration.sql` was applied with `prisma db execute` against the configured database. It adds nullable `Product.availableFrom`, `Order.deliveryPreference` (existing `Order.deliveryDate` stores the preferred day), and `OrderDelivery` / `OrderDeliveryItem`. The new tables have RLS enabled with no anonymous policies. No existing orders were scheduled or test fixtures left behind.

- `GET /api/fulfilment/availability?productIds=1,2` — public catalogue readiness only.
- `PATCH /api/fulfilment/products/:id/availability` — admin or owning supplier; date or null.
- `GET /api/fulfilment/orders/:id` — customer/admin/own-item supplier view.
- `POST /api/fulfilment/orders/:id/deliveries` — admin; date, optional timeWindow/customerNote, items [{orderItemId, quantity}].
- `PATCH /api/fulfilment/orders/:id/deliveries/:deliveryId/status` — admin; status and expectedStatus.

Allocation and status operations lock the parent order in a transaction. Notifications are written in that same transaction. Strict session verification and a database role lookup protect the fulfilment router.

Order creation now validates identity, dates, preference, quantities and current stock, calculates prices on the server and reserves stock atomically. Checkout sends authentication headers to order/payment endpoints and reuses its saved order when retrying payment within the same checkout session.

## Verification

- `npm run test:deliveries`: Lagos midnight handling, invalid/past dates, together/split availability, persisted choices, stock/quantity checks, identity isolation, mixed supplier privacy, early scheduling/dispatch rejection, cancellation/reallocation, stale status rejection and final completion only after all units are delivered. HTTP fixtures use real storage inside a rolled-back transaction.
- Existing dashboard and traceability regression suites passed.
- Frontend build and backend TypeScript checks passed; existing bundle-size/Browserslist warnings remain.
- Browser checks cover combined/split minimum dates, clearing a date invalidated by a preference change, selected-day summary, admin quantity selection and review step. All writes in the design previews are disabled.
- Development-only review: `/_design/checkout` and `/_design/workspace` (Admin → Orders → #1042). Fixture modules are excluded from production assets.

## Remaining integration work

- A genuine signed-in customer/admin walkthrough and actual payment-provider verification remain outstanding. No live orders, bank transfers or customer schedules were created by testing.
- The existing standalone food-bundle basket uses synthetic `bundle-*` IDs rather than Product IDs. That pre-existing checkout integration needs product mapping before these bundles can use the same order/delivery records. Unsupported items are rejected with an availability message; they are never silently omitted or charged as another product.
- Delivery-area rules, delivery-price quotations/approval, capacity limits, courier assignment and customer rescheduling requests are not implemented here.
- This adds scheduling, not GPS tracking or physical-batch allocation to order items. Traceability remains a separate product/batch record.
