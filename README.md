# Ice Lot Ledger

A single-file, offline-capable ledger for a **weighted lot sold in cuts**. You load a lot at a fixed price and gross weight; the app tracks every taking against it in real time — remaining ice, remaining cost value, billed total, and surplus.

Built for the case where a fixed tare (sachet) sits inside the scale reading, so the weight on the scale and the weight of product are two different numbers.

> **Live**
> - Vercel (with AI parser): https://ice-ledger-kappa.vercel.app/
> - GitHub Pages (static, parser hidden): https://marktantongco.github.io/ice-ledger/

---

## Table of contents

- [The measurement model](#the-measurement-model)
- [Why this matters](#why-this-matters)
- [Baseline](#baseline)
- [Usage](#usage)
- [Reading the header](#reading-the-header)
- [The price ladder](#the-price-ladder)
- [Worked example](#worked-example)
- [The optional AI parser](#the-optional-ai-parser)
- [Deploy](#deploy)
  - [GitHub Pages](#github-pages)
  - [Vercel](#vercel)
  - [Full push script (curl / CLI)](#full-push-script-curl--cli)
- [Saving & backup](#saving--backup)
- [Sync (optional, Vercel only)](#sync-optional-vercel-only)
- [Privacy](#privacy)
- [Limits](#limits)
- [Two things to watch](#two-things-to-watch)
- [License](#license)

---

## The measurement model

Everything hinges on one rule:

**The cc count measures product, not the scale.**

- `1 cc = 0.01 g` of ice
- A sachet weighs `0.36 g` and rides **on top** of the product
- `50 cc` = 0.50 g ice + 0.36 g sachet = **0.86 g on the scale**
- `100 cc` = 1.00 g ice + 0.36 g sachet = **1.36 g on the scale**

Billing is always keyed to the cc, never to the scale reading. The sachet is overhead you absorb — it is not billed product.

## Why this matters

If you bill the gross weight instead, the sachet silently becomes revenue and every figure inflates. On a 464 cc lot at half-gram, billing gross shows ~₱76,000 surplus; billing ice correctly shows ~₱11,300. Same lot, same list.

## Baseline

| Field | Default | Meaning |
|---|---|---|
| Lot price | ₱13,000 | What the lot cost |
| Lot gross | 5 g | Scale weight at handover, **including** the sachet |
| Plastic tare | 0.36 g | Your sachet weight. **Weigh your real one.** |
| Sachets on hand | 50 | Stock count; drives the shortfall warning |

Real product = `gross − tare` = **4.64 g = 464 cc**. Cost per cc = **₱28.02**.

All four fields are editable, so the same build works on the next lot at a different price without touching code.

## Usage

1. Set the baseline fields to the actual lot.
2. Pick an input mode:
   - **Order cc** (default) — type the cut the buyer asked for. Returns ice weight, required scale reading, and price.
   - **Scale g** — type the reading off the scale. Back-converts to cc by subtracting the tare.
3. Set the sachet toggle. On by default. Turn it off only for a tail-end cut that can't justify a bag, or a buyer weighing into their own container.
4. Price auto-fills from the ladder. Type over it to negotiate; the drift is flagged in amber against the list.
5. **Add taking.** The ledger records it and every counter moves.

`CSV` exports the run with the summary footer. `Reset` clears entries and restores the baseline.

## Reading the header

- **Real ice left** — product remaining, in grams and cc. Amber under 15%, red when overdrawn.
- **Value left at cost** — what's still at stake in the bag. Counts down, never up.
- **Billed so far** — takings, plus sachet stock against spent.
- **Surplus** — billed minus lot cost. Negative until the lot is covered.

Banners fire on overdraw, sachet shortfall, and a sub-40cc remainder.

## The price ladder

Interpolated between tiers on the per-cc rate, so it lands exactly on the printed price at every step and holds ₱41.67/cc above 120 cc.

| cc | ₱ | cc | ₱ | cc | ₱ | cc | ₱ |
|---|---|---|---|---|---|---|---|
| 5 | 500 | 35 | 1,950 | 65 | 3,200 | 95 | 4,250 |
| 10 | 700 | 40 | 2,200 | 70 | 3,350 | 100 | 4,400 |
| 15 | 950 | 45 | 2,450 | 75 | 3,550 | 105 | 4,600 |
| 20 | 1,200 | 50 | 2,700 | 80 | 3,700 | 110 | 4,750 |
| 25 | 1,450 | 55 | 2,950 | 85 | 3,900 | 115 | 4,850 |
| 30 | 1,700 | 60 | 3,000 | 90 | 4,050 | 120 | 5,000 |

Smaller cuts pay a higher rate per cc — 50 cc is ₱54/cc, 100 cc is ₱44/cc. Cutting finer earns more per gram and burns more sachets. The 0.4 g floor exists because a 5 cc order (0.05 g) is smaller than the bag itself.

## Worked example

464 cc at ₱28.02/cc. Two takings logged at 0.6 g and 0.7 g **scale, sachet on** → 24 cc and 34 cc, ₱1,402 and ₱1,901.

- Ice left: 406 cc
- Value left: ₱11,375
- Billed: ₱3,303

Split the remainder at 50 cc instead and the lot clears **₱12,205** surplus across nine orders. At 100 cc it clears **₱7,761** across four — half-gram wins on total, 100 cc wins per order.

## The optional AI parser

`api/parse.js` is a serverless endpoint (Vercel) that turns a plain phrase like "half g with plastic" into `{cc, plastic}` through the Vercel AI Gateway. The front end probes `/api/parse` on load and **hides the parse box** if the endpoint isn't there — so GitHub Pages (static-only) degrades cleanly and the parser simply doesn't appear.

It needs one env var on Vercel: `AI_GATEWAY_API_KEY`, a key minted from the Vercel AI Gateway dashboard (`vercel ai-gateway api-keys create`). The key stays server-side and never reaches the browser.

## Deploy

### GitHub Pages

1. Create the repo and push (see the script below, or `git` by hand).
2. **Settings → Pages → Source: GitHub Actions**.
3. `.github/workflows/pages.yml` deploys `main` to Pages on every push. It sets `enablement: true` so the first run can create the Pages site itself.

The site is live at `https://<user>.github.io/ice-ledger/` a minute or two after the workflow finishes.

### Vercel

```bash
vercel link --yes --project ice-ledger
vercel ai-gateway api-keys create --name ice-ledger        # copy the vck_ key it prints
printf '%s' '<vck_key>' | vercel env add AI_GATEWAY_API_KEY production
vercel deploy --prod --yes
```

The static build needs no config; `vercel.json` only sets clean URLs and security headers. The parser is optional — skip the `env add` and the parse box stays hidden.

### Full push script (curl / CLI)

```bash
export GH_PAT='<github_token>'
export GH_USER='<your_username>'

curl -s -X POST https://api.github.com/user/repos \
  -H "Authorization: Bearer $GH_PAT" -H "Accept: application/vnd.github+json" \
  -d '{"name":"ice-ledger","description":"Live drawdown ledger for a weighted lot","private":false}'

cd ice-ledger
git init -b main
git add . && git commit -m "Ice Lot Ledger"
git remote add origin "https://$GH_PAT@github.com/$GH_USER/ice-ledger.git"
git push -u origin main

curl -s -X POST "https://api.github.com/repos/$GH_USER/ice-ledger/pages" \
  -H "Authorization: Bearer $GH_PAT" -H "Accept: application/vnd.github+json" \
  -d '{"build_type":"workflow"}'

vercel link --yes --project ice-ledger
vercel ai-gateway api-keys create --name ice-ledger
printf '%s' '<vck_key>' | vercel env add AI_GATEWAY_API_KEY production
vercel deploy --prod --yes
```

## Saving & backup

Entries are saved on the device automatically — written to **IndexedDB** (primary) with a **localStorage mirror plus a rolling recovery copy** each save. On first add the app calls `navigator.storage.persist()` so the browser resists evicting the origin under storage pressure; the footer reports whether that was granted.

To move devices or survive a wipe:

- **Backup** downloads the full state as `ice-ledger-backup-YYYY-MM-DD.json`.
- **Restore** loads that file back, after a confirm.
- A `beforeunload` prompt fires if there are unsaved changes since the last export.

## Sync (optional, Vercel only)

The header **Sync** button signs you in with an emailed 6-digit code and mirrors the ledger to Postgres, so a second device pulls the same takings.

- `POST /api/auth/request` → emails a code (10 min).
- `POST /api/auth/verify` → sets an `HttpOnly` session cookie (30 days).
- `GET/POST /api/state` → pull, or push lot baseline + takings.
- `DELETE /api/account` → hard-deletes the user and every row.

Writes still go to IndexedDB first, so it works offline; a debounced push follows when signed in. Takings are append-only keyed by id (deletes write a tombstone), and the lot baseline is version-guarded — a stale push gets `409` and the client re-pulls.

Setup:

```bash
vercel install neon                                  # connect the store to the project
psql "$DATABASE_URL_UNPOOLED" -f schema.sql           # create tables
# optional mailer: vercel install resend, then
printf '%s' '<resend_key>' | vercel env add RESEND_API_KEY production
vercel deploy --prod --yes
```

Without `RESEND_API_KEY` the endpoint runs in dev mode and returns the code in the response instead of emailing it.

## Privacy

Entries live on the device (IndexedDB + `localStorage`). Signing in to Sync uploads them to Postgres; signed out, nothing leaves the device except the optional parse call. No analytics. Clearing site data wipes the local ledger — export a backup first.

## Limits

- One lot at a time; no history across lots.
- Prices are hardcoded to the ladder above.
- Storage is per-browser, per-origin. Devices sync only through the optional Sync sign-in; otherwise move data with Backup/Restore.
- Sync and the parse endpoint run on Vercel only. GitHub Pages is the offline build.
- The parse endpoint sees whatever you type into it; sync sees whatever you save while signed in.

## Two things to watch

**The `vercel env add` step is optional.** Skip it and the parse box stays hidden; everything else works on both hosts. If you do set it, the key lives server-side and never reaches the browser.

**Rotate the tokens.** The `ghp_`-style and Vercel tokens carry broad scope. Revoke and reissue after the first green deploy. Note that `vercel env rm --yes` alone does not remove a var in newer CLIs — it needs `--confirm-name <NAME>`.

## License

MIT — see [LICENSE](LICENSE).
