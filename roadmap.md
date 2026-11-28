# WINSCHOON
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
- [x] Bounded scheduled worker, max five candidates per shop/Amsterdam day, draft-first quality pipeline, official Google category validation
- [x] Per-shop CJ settings and administrator run logs; settings save/readback and rate-limit log verified
- [x] Merchant RSS feed endpoint with stock, category, shipping and identifiers; demo products without photos are omitted
- [x] Verified-payment fulfillment queue and CJ order/tracking code; no live purchase attempted
- [ ] Successful CJ import and AI quality verification — first real search blocked by CJ HTTP 429; safely paused, no automatic retry
- [ ] Automatic publication — CJ's documented API has no verifiable product rating; unknown ratings remain draft
- [ ] Activate scheduled published callback — code needs publishing; individual shop imports remain off pending niche and USD/EUR settings
- [ ] Tracking emails — blocked until a sender domain is verified
- [ ] Automatic payment trigger — blocked until a real payment provider is connected
