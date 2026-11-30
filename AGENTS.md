<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application rules
- Keep tenant-owned records behind shop-role RLS (primary owner or accepted member); every private handler checks the shop role, and public shop reads never authorize management.
- Store digital download URLs only in the owner-readable product_files table; public product projections must not expose download URLs.
- Keep server AI calls and media processing in server-only helpers called by authenticated server functions; never ship privileged clients or prompts to browser code.
- Use a private media bucket with a constrained image-serving route because public buckets are blocked by workspace policy.
- Use route loaders with shared Query options, and keep page/feature components outside routes so file-based routing stays unambiguous.
- Shop identity metadata must be built from the shop's verified domain, title template and contact; domain requests must never activate themselves.
- Monitoring stores anonymous session IDs and pathname only; owner-only aggregates and private data-free broadcasts keep visitors from observing other shops.
- Revenue means paid or shipped orders, not merely placed orders; daily boundaries use Europe/Amsterdam.
- Daily summary email and scheduling remain disabled until a sender domain is configured and verified; never silently add paid email providers.
- The shared library syncs from winschoon.com products.json via an admin-only server function; library images are proxied only from cdn.shopify.com, and read-along links accept only https www.winschoon.com/pages/gratis-lezen-* pages and open in a new tab (Shopify forbids framing), because library rows come from an external feed.
- Inline shop editing re-checks ownership server-side on every save; the visual editor UI is a convenience, not authorization.
- Discounts, referral and post attribution are validated in the order trigger, never trusted from the browser; growth apps are per-shop rows in shop_apps.
- Social video and photo posts render in the browser (canvas + MediaRecorder); the daily-posts cron only creates drafts, and publishing stays off until platform OAuth apps exist.
- CJ integration lives in server-only helpers; encrypted token caching, database leases, daily item quotas and durable attempt records prevent duplicate imports and ambiguous order retries. Only server-verified payments may enqueue fulfillment; owner-entered paid status is not proof of payment.
- CJ exchange rates use a daily verified ECB cache with last-known fallback; account-wide database request slots and 429 deadlines protect all invocations, and import response checkpoints resume the same candidate without replaying completed supplier calls.
- CJ cron checks authenticate and validate before returning acceptance; use the hosting execution context for bounded background work so scheduler HTTP timeouts do not cancel supplier calls.
- Physical publication requires server-verified exact CJ IDs and a passed quality check; product edits invalidate approval, and legacy demo listings remain sourcing drafts.
- Completed CJ days create one durable social pair for the best approved new product; browser rendering supplies private photo/video files, while server jobs prepare captions and scheduling without pretending an offline browser rendered media.
- Shop signature styles use scoped CSS tokens and existing editable collection assets; niche-specific typography/layout stays independent of the four base theme choices.
- Cookie-free page_views are copied from validated view activity; owner/platform metrics use authenticated SQL aggregates and Amsterdam calendar windows, never public raw analytics.
- Daily quality callbacks are authenticated per-shop managed jobs with durable day claims and bounded four-way health checks (home, search, sitemap, robots, up to ten products and ten pages); PageSpeed quota/errors never count as shop failures or fabricated scores.
- Reading discovery uses the winschoon.com Shopify pages sitemap and og:title and a unique match against the actual page title; it fills empty language links only, preserving manual edits and refusing ambiguous book matches.
- Read-along caches sanitized text, original audio and validated cues by language/part; managed daily refresh preserves recordings on fetch failure, so stores never synthesize voices.

- Logo packs store coordinated symbol/name SVG variants and a 512px PNG; authenticated preview-and-approval saves passive SVG only and checks ownership again, keeping header/favicon/social/Google identity in sync.

- Per-shop team roles come from protected shop_team rows: owners manage teams/settings, editors edit content/orders/media, viewers read only; verified-email invitation acceptance and primary-ownership/tenant-assignment guards prevent escalation.

- Managed social sign-in returns to the public /auth page and navigates only after a validated session; this avoids protected-route callback races and preserves provider identity linking.

- Marketplace metrics expose only per-listed-shop aggregates for Amsterdam 90-day windows; sellers cannot write statistics, and enquiries require verified sign-in to limit spam.
- Transfers require primary-seller request, verified-buyer acceptance and verified-platform-owner approval in one privileged transaction; revoke teams and disable supplier/social automation on transfer to prevent old-account actions.
- Hourly doctor and weekly SEO use bounded per-shop period claims plus a shared database lease and permanent AI-error pauses; confirmed missing images/stock or changed supplier prices leave physical products unpublished until reapproval.
- Scheduled routes use the hosting request's waitUntil method when available; synchronous awaiting is only the local-development fallback.
- Page guides store plain text, validated FAQ data and shop-scoped product IDs; public leaf heads render visible FAQs and SEO fields without privileged content.

- Scaling uses server-evaluated seven-day Amsterdam evidence for exactly ten previous-batch shops; real provider publication receipts are privileged-only so manually marked posts cannot pass the gate.
- A manual request reserves exactly ten slots under a database lock; the explicit preparation loop is bounded to ten and serializes server AI with durable progress and pause-on-error. Browser canvas prepares the approved 512px logo; a temporary SQL-only hourly job inserts one prepared shop every two hours and unschedules itself after ten, without ever creating another batch.

- Existing staggered doctor/SEO callbacks include completed batch descendants sharing the original slot, with a fixed family cap; newly created shops receive daily quality checks without activating a new scaling batch.
- Shop apps use distinct same-origin manifests and passive approved logo PNGs; one generated Workbox worker caches only anonymous storefront HTML and explicit public catalogue queries, never account/order data or downloads. Preview/iframe/dev registration is refused so stale app shells cannot affect editing.
- Offer push uses app-derived VAPID keys, verified customer opt-in and owner-authorized bounded sends; validate provider endpoints and allow only same-shop notification destinations to prevent SSRF and cross-tenant delivery.
- One-email requests use a locked owner queue; saved AI output is assembled without regeneration, and each weekly digital slot is unique per shop/week/slot. Atomic completion rechecks current ownership and niche revision so transfers or edits cannot receive old automation output.
- Autopilot identity/logo/digital/post work is bounded behind a shared durable lease and persistent terminal-error pause; hourly shards rotate doctor checks. New manual-batch descendants inherit preferences without triggering new batches, payouts or verified-domain activation.
- CJ selection accepts CN or EU warehouses up to the shop's max delivery setting (≤25 working days), listings at/above the page median listedNum, x2 margin when x2.5 lands under €25, and skips restricted categories; CJ gives no verifiable rating, so popularity replaces it.
- External imports use a service-only token-checked transaction and locked daily quota; existing product guards stay intact to prevent public bypasses.
- Auto-category runs only on product insert (DB trigger); category edits clear category_auto so manual choices win.
- CJ candidates are checked before any product row exists; AI outages fall back to a 'regelcontrole' rule check, and stock checks toggle sold-out drafts, so shops show only deliverable products.
- Product autopilot: every new product (CJ, link, CSV, manual) gets cleaned title/text and .95 pricing; AI outages publish a supplier-data template with text_pending, improved by later CJ runs, so imports never block.
- Team role 'manager' (Beheerder) edits like an editor; DB triggers keep legal pages and managed_by owner-only, and payment/team/CJ/settings stay owner-only.
