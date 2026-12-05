# WINSCHOON
- [x] PageSpeed: serialized 24-hour mobile homepage checks, dated successful-score retention, ten schedules spread across the day; first manual attempt hit Google quota, so remaining nine were not called. No API key configured; publish needed for scheduled code.
- [x] Fix category persistence without menu-trigger overwrites; transactional regression check passed without changing stored data.
- [x] Add backwards-compatible optional shop submenus and category filtering; focused tests and desktop/mobile checks passed.
- [x] Token-secured n8n product import without AI: atomic CJ-variant upsert, extra images and a 20-per-shop Amsterdam-day quota; existing guards unchanged.
- [x] CJ priority fix: verified ECB USD/EUR 0.91266 (source 2026-11-27), Amsterdam-daily refresh and last-known fallback, private durable account-wide 1/sec slots and exponential 429 deadlines, saved candidate/request checkpoints and due-job priority.
- [x] Enabled all ten original shops and completed real supplier checks: 0 retained imports, 0 published, 11 rejected (one each; Weekvonkje two across verification), 55 completed supplier checkpoints. Delivery/brand/health-claim reasons read back in /admin; 20 focused tests pass.
- [ ] Publish CJ callback changes so scheduled runs use the new ECB cache/recovery logic; existing five-minute schedule is preserved, no extra recurring jobs added. Approved physical products remain pending future suitable candidates; rating evidence is still mandatory.
- [x] Cloud, tenant schema, RLS, and 10 demo shops with 8 products each
- [x] Public shop, product, page, network search, SEO and health routes
- [x] Email/password and social auth, recovery page; signed-in dashboard and logout verified with a temporary test account
- [x] Products, orders, pages, settings, studio and apps dashboard; AI generates 10 products and editable logo
- [x] Public order flow reads back in owner dashboard; non-admin live access denied
- [x] Collection imagery and Dutch/English/Pashto primary UI; mobile RTL overflow fixed
- [x] Verified shop@winschoon.com automatically receives platform-owner role after account email confirmation
- [x] Round 6: shop-specific titles, JSON-LD, verification fields, favicon, sitemap, robots and Merchant feed
- [x] Round 6: private realtime visitor/page/cart/order monitoring; live visitor change verified
- [ ] Custom shop domains — hostname/canonical support prepared; DNS/domain attachment and activation still required
- [ ] 08:00 Amsterdam daily summary email and AI tips — blocked by missing verified sender domain; no scheduled email is enabled
- [ ] Remaining secondary copy translation and email recovery delivery — primary UI works in three languages; full email-link flow needs mailbox confirmation

## Shared library round
- [x] Shared catalogue, all-page sync now and repeatable administrator action
- [x] Automatic library in every shop, 50% pricing, reading pages and network results
- [x] Related cross-shop products on product pages
- [x] Seven distinctive demo shop names and fitting products
- [x] Owner-only inline shop editor including images, menu, banner, copy and products
- [x] One-click wizard legal/payment/help pages and verification field
- [x] AI digital product maker, printable PDF and shop product creation
- [x] Read-along links per language (schoonwin.nl), free preview fallback, admin link editor

## Round 3 – growth
- [x] App store (apps + per-shop switches/settings)
- [x] Discount codes, newsletter + free-reading gift, reviews, referral links, Meta catalog feed
- [x] Marketing centre: daily AI post planner, square image + vertical video in browser, approve/edit/auto
- [x] Results dashboard with post attribution and Dutch AI tips
- [ ] Facebook/Instagram/YouTube connect + auto publishing — waiting on the user's Meta developer app and Google Cloud project
- [ ] Abandoned-cart reminder emails — waiting on a verified sender domain
- [ ] Mollie/Stripe payments and supplier imports — listed in app store, need accounts/connections

## Round 5 – CJ autopilot
- [x] Secure CJ connection and encrypted refreshable token cache; real authentication verified
- [x] Bounded scheduled worker, configurable 10–20 new products per shop/Amsterdam day, draft-first quality pipeline, official Google category validation
- [x] Per-shop CJ settings and administrator run logs; settings save/readback and rate-limit log verified
- [x] Merchant RSS feed endpoint with stock, category, shipping and identifiers; demo products without photos are omitted
- [x] Verified-payment fulfillment queue and CJ order/tracking code; no live purchase attempted
- [ ] Successful CJ import and AI quality verification — first real search blocked by CJ HTTP 429; safely paused, no automatic retry
- [ ] Automatic publication — CJ's documented API has no verifiable product rating; unknown ratings remain draft
- [ ] Activate scheduled published callback — code needs publishing; individual shop imports remain off pending niche and USD/EUR settings
- [ ] Tracking emails — blocked until a sender domain is verified
- [ ] Automatic payment trigger — blocked until a real payment provider is connected

## Round 7 – sourceable niches
- [x] Leeshoek, Koffiekraal accessories, Badnest and Groenhoek artificial plants; revised logos/collection photos and eight sourcing drafts each; old assortment hidden, addresses preserved
- [x] Exact cj_product_id/cj_variant_id plus server supplier/quality approval required for physical publication; legacy IDs backfilled/deprecated
- [x] Configurable 10–20 new-product targets; imported products count separately from bounded rejection attempts; completed shops are skipped fairly
- [x] Completed daily batches queue a photo/video pair for the best approved new product; social app enabled in approval mode for revised shops
- [x] Verified all four library sections, settings save/readback at 20, publication switch disabled for unverified physical drafts, automatic photo/video rendering, private saving and playable 720×1280 video after reload; 39 tests passed; temporary verification data removed
- [ ] Actual buyable replacement assortment and AI-generated import/social-caption flow — CJ rate-limit pause, unknown supplier ratings and missing USD/EUR settings still block live imports; no IDs fabricated
- [ ] Offline video rendering and social account publication — browser rendering needs the owner's marketing page open; Facebook/Instagram/YouTube OAuth remains unavailable

## Round 4 – quality and control
- [x] Ten distinct shop palettes/font pairings, existing collection banners and niche logos; mobile and desktop verified
- [x] Separate reading/listening controls, preview fallback and 12 verified language links for four exact-matching books; repeatable discovery preserves manual links
- [x] Product/library JSON-LD, per-shop canonical/robots and paginated sitemaps including 412 library URLs; no fabricated lastmod
- [x] Cookie-free page_views, owner-scoped and verified platform-owner today/7/30-day metrics, paid revenue, conversion, top product and rankings
- [x] Ten daily managed per-shop checks at 06:00–06:09 UTC, authenticated background execution and durable day claims; ten real health checks saved
- [x] Verified all ten mobile/desktop shop identities, embedded Dutch/English/Pashto reading, unavailable-audio preview fallback, signed-in admin and owner stats, signed-out denial; 47 tests passed
- [ ] PageSpeed performance/SEO/accessibility scores and Lighthouse 90+ — Google’s unauthenticated API quota is exhausted; no scores fabricated
- [ ] Published daily callbacks and SEO updates — next publish required
- [ ] Listening playback across languages — WordPress speech controls depend on installed browser voices; headless browser has no voices, so audio playback is not verified

## Round 8 – professional logos
- [x] Ten distinct SVG symbols and name logos, light/dark versions and 512px Google PNGs
- [x] Premium WINSCHOON logo, platform favicon and shop footer endorsement
- [x] Consistent favicon/header/social/Google usage and in-place AI logo preview and approval
- [x] Verify desktop/mobile, logo assets and authenticated editing

- Verified ten shop headers/badges and 512px Google PNGs on desktop/mobile; authenticated AI preview, approval, save/reload and favicon updates passed; original chosen logo restored after testing. Social rendering uses the full-name logo without stretching.

## Round 9 – accounts and ownership
- [x] Verify all ten shops belong to platform owner; email/password accounts remain isolated
- [x] Per-shop owner/editor/viewer team invites, acceptance and revocation
- [x] Enforce team-aware access in private reads/writes, media and statistics; public storefronts stay public
- [x] Verify cross-owner denial, team role permissions and signed-in invitation flow

- Verified real unrelated-account denial, editor content writes, blocked ownership/team escalation, viewer read-only access and immediate revocation; owner invitation creation/role changes/reload and all ten owned shops passed. Temporary invitation removed.
- [ ] Invitation email delivery — no verified sending domain; invitations are available in the invited account and account links can be shared.

## Round 16 – free-first marketing
- [ ] Default organic channels/SEO, smart scheduling and nonduplicate daily products
- [ ] Photo/carousel/15–30s captioned vertical creatives with logo/price/CTA
- [ ] Paid ads off by default, explicit owner confirmation form and provider-verified caps/stop/spend
- [ ] Connect publishing/ad services; unavailable channels must never pretend to publish

## Rounds 14b–16 – held until rounds 13/14
- [ ] Round 14b scaling superseded by the revised manual ten-shop batch gate below
- [ ] Round 14b: suggested price from real 90-day net profit (base + 12× average monthly net profit); retain top 20%, hide from /markt, sale listing cards
- [ ] Round 15: per-channel UTM attribution, visitors/sales/buyer enquiries/cost, weekly effort allocation and admin rankings
- [ ] Round 15: copyable Flippa/Acquire.com/Empire Flippers/Dutch listing packages and checklist
- [ ] Round 16 implementation held until rounds 13/14 are supplied and completed; no campaigns or scaling activated

## Round 10 – Google login
- [x] Enable managed Google, Google-first login/signup and secondary email/password
- [x] Verify existing verified-email admin assignment and all ten owner shops
- [x] Desktop/mobile Google-first login/signup, secondary email form, signed-in owner redirect, ten shop management links and admin access verified; shop access tests passed
- Google provider is enabled; actual Google consent/identity-linking requires the account holder and was not exercised by the secure session check.

## Round 12 – security, maintenance and marketplace
- [x] Catalogue access restricted to valid entries; visitor writes revoked; basic security re-scan clean
- [ ] Enable ten CJ shops and live import — blocked by missing user-confirmed USD/EUR rate and existing CJ rate-limit pause; ten niche settings and blocked activation logs are saved, no imports claimed
- [x] Hourly bounded doctor and private red flags; ten staggered hourly callbacks configured, same-origin redirects checked, supplier stock/price repair code in place
- [ ] Activate published doctor/SEO callbacks — publish required; actual CJ stock/price updates await verified mapped live products
- [x] Ten weekly SEO callbacks, durable AI period claims and pauses, weak page/product SEO fields, guides with visible FAQs and internal links; real Weekvonkje guide generated and read back
- [x] Public /markt, real 90-day aggregate metrics, primary-owner listings, verified-user enquiries, seller request/buyer acceptance/platform-approved transfer implemented
- [ ] Buyer enquiry and actual transfer end-to-end verification — temporary buyer-account creation was interrupted before approval; no shop transferred
- [x] Basic security scan clean; real owner listing/public stats readback/withdrawal and signed-out contact gate passed; temporary listing removed; live doctor and weekly SEO results read back

## Revised scaling – overrides rounds 13/14/14b
- [x] Admin “Volgende 10 winkels maken”; current disabled button and independent server denial verified
- [x] Locked ten-slot manual reservation, serial durable AI identity preparation and 512px logo rendering; one prepared shop per two hours via temporary SQL schedule, stops after ten
- [ ] Actual gated batch creation — intentionally not executed: current shops lack seven full healthy days, daily imports and verified social publishing; no additional shops created
- [x] Server gate: seven completed Amsterdam days for all ten shops, healthy pages, every hourly doctor green, verified exact CJ daily imports and privileged social publication receipts
- [x] Batch status/health/real visitors/paid sales/revenue and per-shop missing evidence displayed; current ten shops remain batch one, zero growth triggered; 32 focused tests passed

## Round 11 – shop and platform phone apps
- [x] Per-shop and platform manifests/icons and installation controls; all eleven app icons verified at 512×512, distinct identities and valid launch scopes
- [x] Generated Workbox offline shell, network-first storefront/product pages, explicit public-query copies and preview/iframe/dev guards; private accounts/orders/downloads excluded
- [x] Mobile checkout autofill, large touch inputs, offline warning and disabled offline order submission; phone installation dialogs and checkout checked without hydration errors
- [x] Optional verified-customer offer opt-in/unsubscribe with private subscriptions, encrypted VAPID delivery, owner-only confirmation and bounded one-per-24h sends to at most 100 recipients
- [x] Unit generation verifies root-relative precache URLs with no client/ prefix; public offline catalogue and shop separation tests pass; preview registers zero workers
- [ ] Publish and verify actual Android/iPhone installation, cold offline shop/product startup and real push opt-in/delivery — requires published app and supported devices; no production dist/client/sw.js artifact is exposed in this development environment, so live offline support and delivery are not yet verified

## Rounds 13–14 – one-email autopilot and ready-made shops
- [x] /start email-only/Google request, 1–3 niches and free text; /nieuw uses the same single-screen flow; owner niches and weekly count editable, default 3
- [x] Locked per-owner requests, unique identity/address reservation, passive logo variants and server-rendered 512px PNG, transactional pages and shop creation, private progress
- [x] Shared lease/pause queue, unique weekly digital slots, saved-output retries, private PDFs and actual cover previews; hourly queue (max 10 jobs), ten hourly doctor shards and safe social draft queue; existing CJ rotation follows all chosen keywords
- [ ] Two owner follow-up tasks: verified email and provider-hosted payouts; user has no Connect platform account yet, so payout activation is held
- [x] /koop-webshop with benefits/visible FAQ schema and actual prices/stats, plus admin per-shop asking price/list control; existing verified-buyer/platform-approved transfer retained
- [x] User confirmed manual batches: do not generate ninety shops; preserve exactly ten shops per manual click after seven green days
- [ ] Live subdomains require wildcard domain/DNS setup; real CJ import needs confirmed currency settings, supplier availability and live product approvals; social publication requires channel OAuth
- [x] Separate verified test owner: two-niche identity and real digital PDF/cover created/read back, app icon, default weekly 3, settings change to 5 and niche/CJ keyword readback, anonymous job/file denial and other-shop settings denial. Admin queue/prices/manual button and independent single-shop bypass denial verified; 52 tests passed; test shop/jobs removed.
- [ ] Publish new callback code and real-device/email link/Google consent verification — provider config verified, actual inbox/consent not exercised; no subdomains activated, physical CJ imports or social posts published, payouts connected, or shops listed/transferred.
- [ ] Automatic sale listing of future manual batches remains held until products are genuinely ready and the owner sets prices; no profitable niche or ready-made stock claim is fabricated.

## Round 17 – Name Centre (held until earlier rounds are complete)
- [ ] Platform “Namen”: free name checks and account-owned unique reservations; free name.winschoon.com address reservation, with activation only after domain setup; trademark warning with BOIP/EUIPO links.
- [ ] Optional own-domain availability and real registrar prices; configurable Namecheap reseller integration later, credentials entered securely only when needed; DNS instructions or supported API connection with verified ownership before activation.
- [ ] Name/domain marketplace: owners list only their own verified assets, buyers send offers as enquiries only, and transfers require platform-owner approval; domain transfers also require registrar verification.
- [ ] Platform-owner /admin pricing settings for domain, name-sale, shop-sale and premium-feature fees, all defaulting to 0; no fees collected or paid registrar service activated now. Registrar purchase costs must remain distinct from platform fees.

- [x] CJ import relaxed (CN+EU, 15 working days, median popularity, x2 under €25); all ten shops processed on 2026-11-28: 53 retained imports, 40 published, 250 rejected. Admin shows totals and top three reasons.
- [ ] Finish first-run target of 15 good products per shop: blocked by terminal AI 402/payment_required pause; do not resume until credits are available. Publish code before scheduled processing uses new rules.
- Library now includes e-books and online courses; 5 reading pages remain unmatched and can be linked by hand in admin.

## Original library voices and CJ delivery labels
- [x] Cache original Shopify audio and synchronized text per book/language/part: 66 real recordings across 22 NL, 22 EN, 22 PS parts refreshed without errors; real playback, source URLs, part/language switching, yellow cues and mobile RTL verified. Managed daily refresh configured at 04:43 UTC; publish needed for the scheduled callback. No synthetic fallback.
- [x] CJ card/page warehouse delivery labels verified on the active Kastkompas basket (CN, 11 days): Levertijd 7-15 werkdagen. 37 library/audio/CJ tests passed; unauthenticated audio refresh returns 401.

- [x] Reported LibraryPage ExternalLink error resolved by replacing the old link block with the read-along player; preview build OK.

## Individual shop limit, Zorgkast and Dari
- [x] Raise the individual platform-owner limit from 10 to 25 in both application and database checks; preserve manual ten-shop batches, surface creation failures, and let explicit requests bypass a paused background queue. Database request above ten verified with rollback; /nieuw button verified without creating an extra test shop.
- [x] Create Zorgkast for shop@winschoon.com with the requested slogan/niche, green care logo pack, six standard pages, enabled autopilots and zero placeholder products; storefront and logo verified.
- [x] Add Dari (fa) to shared language/shop/onboarding menus with RTL, complete existing interface-label mappings, and cached visitor-triggered English/Pashto/Dari product translation with source invalidation and a 40-product daily quota. Real Dari product and related-title rendering verified; 137 tests and typecheck pass.

## Private PDFs, checkout, audio and catalogue consistency
- [ ] Private per-shop PDF storage and owner/manager file management
- [ ] One-off idempotent Drive import with reliable title matches and unassigned list
- [ ] Embedded payments, paid-only private 7-day / 5-download tokens, library checkout and confirmation
- [ ] Verify original read-along playback and report availability
- [ ] Shared published-shop index/home list and factual merchant descriptions
