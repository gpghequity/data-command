# Data Command

The Real Estate Data Platform. Built by Projects with a Purpose LLC.

## Run locally

```
npm install
node index.js
```

Visit `http://localhost:3006`.

**Demo accounts:**
- `trial` / `data2026` — free trial, 3 credits
- `prouser` / `data2026` — pro, 247/250 credits
- `dataadmin` / `gorilla2026` — admin dashboard

## API keys

Add these to `.env` before testing live lookups. If any key is blank, the corresponding lookup will return a graceful "API not configured" error in the UI — no crash.

```
ANTHROPIC_API_KEY=        # Full Stack Pull Claude synthesis
MELISSA_KEY=              # Person Search (skip trace)
RENTCAST_API_KEY=         # Property Search / AVM / Rent / Comps
HUD_TOKEN=                # HUD FMR rent baseline
OPENCORPORATES_KEY=       # LLC Search — free tier works, register for higher limits
STORTRACK_KEY=            # Storage Facility Search — optional, Coming Soon if blank
```

## Live products (8)

Person Search · LLC Search · Property Search · AVM · Rent Estimate · Comps Pull · Storage Facility Search · One-Click Full Stack Pull (5 credits)

## Coming Soon (20)

Probate · Divorce · Bankruptcy · Eviction · Tax Delinquent · Commercial Property · Cap Rate Comps · NNN Lease · Storage Saturation · Code Violations · Inherited Property · Late Mortgage · Pre-Foreclosure · Foreclosure Surplus · Cash Buyer · Flipper List · Hard Money · Private Money · Apollo B2B · Bulk Upload

## Full Stack Pull

5-credit premium lookup. Drops an address, chains Rentcast (property + AVM + rent + comps), HUD FMR, Melissa (owner skip trace), and OpenCorporates (if entity-owned), then hands the bundle to Claude (`claude-sonnet-4-6` with prompt caching on the system prompt) for a synthesized operator-grade report.

## Version + deploy timestamp

Top of `index.js`:
```
const APP_VERSION = 'v1.0';
const LAST_DEPLOY = 'April 16, 2026 11:18 PM EST';
```

Bump both **before** every Railway push (per the PwP Command family standard).
