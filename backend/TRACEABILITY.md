# Farmmerce product traceability

This feature records declarations and handling history for individual physical batches. It does not certify organic status, quality, safety or the truth of a supplier's declarations.

## Using it

1. Sign in as a supplier or admin and open Dashboard → Traceability.
2. Select a product. Suppliers see their own listings; admins see the catalogue.
3. Register a batch with its farm/source, general origin area, optional harvest/production date, quantity and best-before date.
4. Review the private draft. Draft details can be corrected before publication.
5. Publish the record, then use View buyer page, Copy link or Print QR label.
6. Add handling events as they happen. Record corrections as additional notes.
7. Place a questionable batch on hold or withdraw it with a reason. Withdrawn batches cannot be reactivated through this feature.

Printed QR labels identify one batch, not every harvest of a product. Use the deployed public website's address for labels distributed to customers; localhost links cannot be scanned from another device. No genuine batch was created or published as part of development.

## Public pages

- `/trace`: code lookup.
- `/trace/:productReference`: the product and its published batches. Legacy product-level journey entries are explicitly identified as older records, not batch history.
- `/trace/batch/:batchIdOrCode`: one published batch and its handling history.

Private drafts return 404 from public endpoints. Public responses omit actor IDs, account emails, contact details and private draft records. Published source fields are preserved; correction notes remain alongside the original record. There is no event edit/delete endpoint.

## Storage and access

`TraceBatch` and `TraceEvent` were added using the additive SQL file at `prisma/migrations/20261028_traceability_batches/migration.sql`. Both tables have row-level security enabled and no anonymous read/write policy. The backend database role supplies redacted public responses.

This repository's migration history is not a complete Prisma migration baseline. For a separate environment, back up its database, review the additive SQL and apply that exact file with:

    npx prisma db execute --file prisma/migrations/20261028_traceability_batches/migration.sql --schema prisma/schema.prisma
    npx prisma generate

Do not use `db push --accept-data-loss` or assume running every historical SQL file is necessary. No existing rows were rewritten by this migration.

Trace mutations verify the current account and its database role. They accept a valid Supabase access token or a legacy JWT signed with an explicitly configured JWT_SECRET. The insecure default fallback secret is not accepted for trace records. Supplier ownership is checked on every mutation; client-supplied actor identities and roles are ignored.

The older `/products/:id/journey` endpoint now requires the same authentication and owner/admin access. Its dashboard action uses the authenticated API helper.

## API

- `GET /api/trace/manage/products`: authenticated supplier/admin workspace data.
- `POST /api/trace/batches`: create private draft.
- `PATCH /api/trace/batches/:id`: correct an unpublished, non-withdrawn draft.
- `POST /api/trace/batches/:id/publish`: publish once; repeated requests do not add duplicate publication events.
- `POST /api/trace/batches/:id/events`: append handling/correction record.
- `PATCH /api/trace/batches/:id/status`: active/hold/withdrawn transition with reason.
- `GET /api/trace/batches/:idOrCode`: redacted published batch.
- `GET /api/trace/:productReference`: redacted product with published batches.

Dates, quantities, stages and field lengths are validated. Future handling events and events before the reported production date are rejected. Status changes use a conditional update and event creation in one transaction. No fabricated journey or carbon estimate is returned for missing records.

## Verification

Run `npm run test:trace` from backend. Tests cover input validation, public redaction, anonymous access, buyer rejection, supplier ownership, actor spoofing, draft privacy/editing, publication idempotency, handling history, hold/withdrawal and correction behaviour.

The database-backed test creates temporary users, a product and a batch inside an interactive transaction, exercises the actual router through HTTP, then rolls back. It verifies the temporary users/product are absent afterward. Normal database sequences can advance during rolled-back inserts.

Backend TypeScript validation and the frontend production build also pass. The public lookup, a real product without published batches, unknown codes and the phone layout were checked in the browser. The signed-in management UI and physical printed-label scanning still need a check using a genuine supplier/admin session and real source information.

## Boundaries

This version does not attach batches to order items, calculate food mileage, certify handling conditions, import laboratory evidence, or determine which customers received a recalled batch. Those require additional operational data and explicit workflows. Existing order, payment and unrelated marketplace APIs were not rebuilt as part of this feature.
