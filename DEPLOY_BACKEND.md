# Deploying the Farmmerce Backend (Render or Railway)

Your frontend is already live on Vercel (`https://farmmerce.vercel.app/`), which needs a live backend URL in `VITE_API_URL`. Follow either option below.

---

## Option A — Deploy on Render (Recommended, Blueprint Ready)

1. Push the latest `main` branch to GitHub (`render.yaml` is at the repo root).
2. Open [Render Dashboard](https://dashboard.render.com/) → **New +** → **Blueprint**.
3. Connect `mohsanihassan-maker/farmmerce` (`main` branch). Render detects `render.yaml` and sets:
   - Root Directory: `backend`
   - Build Command: `npm ci && npm run build`
   - Start Command: `npm start` (`node dist/index.js`)
   - Health Check: `/health`
4. Fill in the prompted environment variables from your Supabase, Paystack, and SMTP accounts:
   - `DATABASE_URL` & `DIRECT_URL` (Supabase Postgres connection strings)
   - `SUPABASE_URL` & `SUPABASE_ANON_KEY`
   - `JWT_SECRET` (strong random 32+ char secret)
   - `PAYSTACK_SECRET` (`sk_live_...` or `sk_test_...`)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (Resend / Postmark / ZeptoMail)
5. Deploy and copy your live service URL (e.g. `https://farmmerce-api.onrender.com`).

---

## Option B — Deploy on Railway

1. Create a new project in [Railway](https://railway.app/) from `mohsanihassan-maker/farmmerce`.
2. In **Service Settings**:
   - **Root Directory:** `backend`
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npm start`
3. Add the same environment variables (`NODE_ENV=production`, `FRONTEND_URL=https://farmmerce.vercel.app`, `CORS_ORIGINS=https://farmmerce.vercel.app`, `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `PAYSTACK_SECRET`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SMTP_*`).
4. Generate a public domain under **Settings → Networking**.

---

## Connect Vercel & Paystack After Backend Deploy

1. **Verify backend health:**
   - `https://<your-backend-url>/health` → should return `{"status":"ok","service":"farmmerce-api"}`
   - `https://<your-backend-url>/api/fulfilment/delivery-zones` → should return the 5 seeded zones and `freeDeliveryThreshold: 50000`
2. **Update Vercel (`farmmerce.vercel.app`):**
   - Go to **Vercel → Project Settings → Environment Variables** and set:
     - `VITE_API_URL=https://<your-backend-url>/api`
     - `VITE_PAYSTACK_PUBLIC_KEY=pk_...`
   - Trigger a **Redeploy** so Vite bakes `VITE_API_URL` into the bundle.
3. **Update Paystack Webhook:**
   - In your Paystack dashboard, set the webhook URL to:
     `https://<your-backend-url>/api/payments/webhook`
