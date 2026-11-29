# Photo app: SEO keyword research and launch plan

Data: OpenSEO / DataForSEO, Google search volume per month, **India market only** (location 2356, English), pulled 2026-11-10.
Two batches, 94 keywords. KD = keyword difficulty (0-100, lower is easier). Volumes of 10 are the tool's floor, so read them as "almost nothing".
Not done: US/UK volumes, live SERP checks, competitor domain analysis, app-store search data (ASO). Those need a separate pass.

## 1. What people actually search

Demand is not for "multi-cloud photo manager". It is for four problems:

| Problem | Best keywords (vol / KD) | Read |
|---|---|---|
| **Storage is full** | free up space on iphone 1,300 / 15 · phone storage cleaner 1,300 / 17 · google photos storage full 880 / 19 · icloud storage full 590 / 27 | Biggest real pain, easy to rank, CPC up to $1.19 (people will pay) |
| **Move photos between clouds / phones** | transfer photos iphone to android 880 / 10 · icloud to google photos 210 / 7 · google photos to icloud 170 / 7 · icloud photos to android 210 / 3 · download all google photos 2,400 / 29 · google takeout photos 1,600 / 28 | Your core feature. Small but nearly uncontested |
| **Clean up / organise** | delete duplicate photos 880 / 51 · duplicate photo finder 720 / 13 · photo cleaner app 590 / 15 · photo organizer 320 / 6 | Proven demand, easy |
| **Private / gallery apps** | hide photos app 3,600 / 2 · photo gallery app 3,600 / 0 · best gallery app for android 880 / 2 · private photo vault 880 / 27 | Large and easy, but a different product than a cloud manager |

Large head terms, too hard or not winnable: photo cloud storage 90,500 / 26 (informational, search intent is "which service"), google one storage plans 22,200 and pcloud 14,800 (people looking for those brands), photo backup app 1,000 / 70, free cloud storage for photos 170 / 83.
Ignore: **gallery vault 5,400** is the name of an existing app (navigational), not an opportunity.
Dead terms (about 10/month): multi cloud storage manager, cloud gallery app, s3/r2/vercel blob gallery, amazon photos alternative, ai photo organizer. **Nobody searches the way the product describes itself.**

### US, UK, Germany, France (added 2026-11-10; searches per month / difficulty)

| Keyword | US | UK | India |
|---|---|---|---|
| how to free up space on iphone | **12,100** / 11 | 2,900 / 14 | 1,300 / 15 |
| phone storage cleaner | 9,900 / 68 | 210 / 3 | 1,300 / 17 |
| icloud storage full | 2,400 / 25 | 720 / 6 | 590 / 27 |
| delete duplicate photos | 1,900 / 46 | 590 / 46 | 880 / 51 |
| duplicate photo finder | 1,300 / 21 | 480 / 20 | 720 / 13 |
| download all google photos | 1,300 / 12 | 320 / 12 | 2,400 / 29 |
| google takeout photos | 1,300 / 16 | 720 / 10 | 1,600 / 28 |
| photo gallery app | 1,300 / 30 | 210 / 13 | 3,600 / 0 |
| hide photos app | 1,000 / 42 | 140 / 6 | 3,600 / 2 |
| photo transfer app | 880 / 46 | 210 / 20 | 390 / 45 |
| google photos alternative | 590 / 8 | 170 / 11 | 210 / 5 |
| transfer photos iphone to android | 590 / 11 | 320 / 0 | 880 / 10 |
| icloud photos to android | 480 / 10 | 140 / 0 | 210 / 3 |
| icloud to google photos | 260 / 12 | 70 / 0 | 210 / 7 |
| photo cleaner app | 390 / 10 | 50 / 0 | 590 / 15 |

US demand is roughly 3-10x India and the CPCs are 3-10x higher ($2-4, "photo cleaner app" $9.62), so US is the market to write for first. UK is about a quarter of US. India is best for gallery/vault apps.

**Germany** (German keywords; English terms don't work there): icloud speicher voll 2,400 / 0 · galerie app 2,400 / 5 · doppelte fotos löschen 880 / 0 · google fotos alle herunterladen 880 / 10 · doppelte fotos finden 390 / 0 · google fotos alternative 260 / 0. Very easy; the "storage full" and "duplicates" guides are the best entries.
**France**: libérer espace iphone 720 / 4 · supprimer photos en double 140 / 0 · application galerie photos 110 / 0. Small; low priority.
Other countries need their own local-language keywords (not just translations); I only did DE and FR.

## 2. Keywords to target first

**Web pages (SEO)**
1. `icloud to google photos` / `google photos to icloud` / `icloud photos to android` / `transfer photos from iphone to android`: one guide + tool landing page each. KD 3-10.
2. `google photos storage full` / `icloud storage full` / `how to free up space on iphone`: how-to guides ending in the app. KD 15-27, highest CPC.
3. `download all google photos` / `google takeout photos`: guide on moving a library out of Google. 4,000/month combined, KD ~28.
4. `duplicate photo finder` / `delete duplicate photos`: only if you build the feature (below).
5. `google photos alternative` (210 / KD 5): comparison page.

**Mobile app store (ASO)**: title/subtitle/keyword field: *photo transfer*, *photo backup*, *free up storage*, *photo cleaner*, *icloud to google photos*. This tool has no app-store volume data: check with App Store Connect / Play Console search suggestions or an ASO tool before locking the listing.

## 3. Features missing (mapped to demand)

| Feature | Demand it unlocks | Status in code |
|---|---|---|
| Duplicate / similar photo finder | ~2,500/mo combined | Missing (backend has `phash` columns, unused in UI) |
| "Free up space" flow (back up, then remove from phone) | ~3,500/mo combined | Missing |
| Reliable bulk delete | table stakes for the two above | **Broken: you reported this, still unfixed** |
| Download / export an entire library (zip) | ~4,000/mo | Missing |
| Private vault (PIN / biometric lock) | ~4,500/mo | Missing |
| Photo sharing with family (albums + link) | ~730/mo | Missing |
| WhatsApp photo backup | 590/mo | Missing |

## 4. Risks to check BEFORE you market this

1. **The headline feature may not be deliverable.** As far as I know, Apple has no public API to read a user's iCloud Photos library, and Google restricted the Photos Library API in 2025 so apps can only read media they created. The docs claim "iCloud CloudKit" and Google Photos migration works. Test it with a real account. If it does not work, position the product around what does (Vercel Blob / S3 / R2 / Drive viewing and moving) or around the official routes (Apple's data transfer to Google Photos), and do not advertise it.
2. **Naming.** The code says CloudVault and PixelVault, and the market already has "Gallery Vault" and "pCloud". Search the app stores and trademark registers before paying for a logo or domain. Not verified.
3. **Data is India-only.** If you sell in the US/UK, re-run the same list there (cheap: about 17 credits for 25 keywords).

## 5. Launch plan

1. **Pick the angle.** Recommended: "Move and clean up your photos across clouds", not "multi-cloud manager". Do not launch before bulk delete and the transfer flow are proven on real accounts.
2. **Landing page on the web app domain** (it is one big single-file app now: crawlable pages need real routes or prerendering). Pages: home, the 5 guides above, pricing, privacy, terms (privacy/terms exist in `backend/public`).
3. **Content first** (skills: `content-strategy`, `title-tag`, `meta-description`, `schema`): publish the guides in section 2, each with a free tool or step-by-step screenshots, linking into the app.
4. **App stores**: ASO listing built from the keywords above; screenshots showing "storage full to freed" and transfer progress.
5. **Distribution** (skills: `directory-submissions`, `product-hunt-launch`, `cold-start-strategy`, `community-forum`): Product Hunt, AlternativeTo, SaaSHub, plus answers in r/iCloud, r/googlephotos, r/androidapps where people ask the exact questions in section 1.
6. **AI search** (skill: `ai-seo`): the question-style guides are what ChatGPT/Perplexity cite for "how do I move icloud photos to google photos".
7. **Measure**: Search Console + app-store analytics from day one; re-pull keyword metrics in 60 days.

## 6. Next steps I can do

- Re-run keyword metrics for US and UK (about 40 credits).
- Draft the first three guides and the landing-page copy.
- Build the duplicate finder or the free-up-space flow.
- Finish the bulk-delete fix.
