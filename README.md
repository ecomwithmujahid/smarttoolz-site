# SmartToolz AI — smarttoolz.site

Next.js (App Router) + TypeScript + Tailwind public version of SmartToolz AI.
Tagline: **Every Tool You Need. One Smart Platform.**

- 8 free browser tools work with zero configuration (image compressor/converter/resizer,
  QR generator, word counter, PDF merger/splitter, invoice generator).
- 14 AI tools call `/api/ai`; without `AI_API_KEY` they show an honest
  "AI not configured yet" message — never a fake result.
- Accounts/dashboard/admin activate once Supabase env vars are set; before that they
  show a clear setup-required state. No fake metrics anywhere.

## Run locally
```bash
npm install
cp .env.example .env.local   # fill what you have
npm run dev
```

## Deploy on Vercel
1. Push this folder to a GitHub repo (or use `npx vercel` from this folder).
2. On vercel.com → **Add New Project** → import the repo. Framework preset: Next.js.
3. Add the environment variables below (Project → Settings → Environment Variables).
4. Deploy. Then Project → Settings → Domains → add `smarttoolz.site` and `www.smarttoolz.site`.

### Environment variables
| Variable | Needed for |
|---|---|
| `NEXT_PUBLIC_SITE_URL=https://smarttoolz.site` | SEO/canonical |
| `NEXT_PUBLIC_OWNER_EMAIL` | Admin access (only this email sees admin data) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Accounts, dashboard, admin |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side admin actions (never expose) |
| `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` | AI tools (any OpenAI-compatible API) |
| `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`, `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET` | Card checkout (after Paddle approval) |
| `NEXT_PUBLIC_ADSENSE_CLIENT_ID` | Ads (only after AdSense approval — never invent an ID) |

## Porkbun DNS for smarttoolz.site
Vercel shows the exact records when you add the domain; typically:
- `A` record: host `@` → `76.76.21.21`
- `CNAME` record: host `www` → `cname.vercel-dns.com`

In Porkbun: Domain Management → smarttoolz.site → DNS. Delete Porkbun's default
parking records, add the two records above, wait for propagation (minutes to a few hours).
Always copy the values Vercel displays for your project if they differ.

Domain note: registered 2026-12-30 at Porkbun for $1.96, expires 2027-12-30,
auto-renew OFF (renewal is $28.84/year — migrate to a .com or renew manually before expiry).

## Supabase setup
1. Create a project at supabase.com.
2. SQL Editor → paste and run `supabase/schema.sql` (profiles, favorites, activity,
   ai_library, subscriptions, payments, audit_logs, all with RLS; new users auto-get
   a profile with 200 free AI credits).
3. Project Settings → API → copy URL + anon key into Vercel env vars.
4. Authentication → URL Configuration → Site URL `https://smarttoolz.site`,
   redirect URLs `https://smarttoolz.site/**`.

### Google / Facebook login
Buttons are present but intentionally show "setup required" until OAuth is configured:
- Google: Google Cloud Console → OAuth client (Web) → redirect URI
  `https://<your-project>.supabase.co/auth/v1/callback`; paste client ID/secret into
  Supabase → Authentication → Providers → Google.
- Facebook: Meta for Developers → Facebook Login app → same Supabase callback URI;
  paste app ID/secret into Supabase → Providers → Facebook.
Then wire the buttons to `supabase.auth.signInWithOAuth({ provider: "google" | "facebook" })`.

## Payments (Paddle)
Stripe merchant accounts are not available to Pakistan-based businesses, so Paddle
(merchant of record) is the recommended hosted checkout. Apply at paddle.com, get the
domain approved, create Pro ($4.99/mo) and Business ($14.99/mo) products with yearly
−20% prices, add the env vars above, and verify webhooks before activating any plan.
Until then, use manual verification (bank/JazzCash/Easypaisa) recorded in `payments`
with status `verified` — never activate a plan without a verified payment.

## AdSense
Apply at google.com/adsense with the live domain. Only after approval, set
`NEXT_PUBLIC_ADSENSE_CLIENT_ID` and add `ads.txt`. Do not display ads or invent
publisher IDs before approval.

## Plans
Free: 200 AI credits/mo · Pro $4.99/mo: 2,000 · Business $14.99/mo: 10,000.
Yearly billing −20%.
