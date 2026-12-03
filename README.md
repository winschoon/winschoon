# Winschoon

Build WINSCHOON: a free multi-tenant AI webshop platform (company Winschoon, KvK registered, contact shop@winschoon.com). Use Lovable Cloud (Supabase) with auth, Postgres and row level security so it scales to thousands of shops. UI languages: Dutch (default), English and Pashto (right-to-left). 1) Auth: sign up, login, logout, password reset. 2) Shop wizard: shop name, niche, language, colours; AI generates logo, menu, slogan and first 10 products; a photo/logo studio with an 'Aanpassen' (edit) button next to every image; a name check with links to BOIP and EUIPO trademark search. 3) Each shop at /s/:slug with 4 themes (Modern, Warm, Minimal, Bold) and a dashboard for products, orders, pages and settings. 4) Network search: a global search on the homepage and in every shop that also shows matching products from other Winschoon shops. 5) Seed 10 demo shops: Weekvonkje (weekly planners and printables), Kastkompas (home organising), Ramadan & Eid (Ramadan and Eid gifts and printables), and 7 more in different niches, each with 8 products. 6) Apps/plugins page where shop owners switch features on: supplier connections (placeholders for CJ Dropshipping, AliExpress, Spocket, BigBuy, Printful, Printify), affiliate products with the label 'Advertentie - via partnerlink' and rel='sponsored noopener', CSV product import, digital downloads, and NFC/QR short links /k/:code that redirect to a product. 7) Free help: a /hulp page with FAQ, a floating help button, a support_messages table, and templates for return policy, terms and privacy (Dutch law). 8) SEO: meta tags, sitemap per shop, clean URLs. 9) Admin page for the platform owner and a /api/health status page. Keep it modern, fast, mobile first, and do not add paid services.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://winschoon.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6e785ea9-2cb9-4c95-9981-a74bb0f26733).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
