# Stripe catalog and hosted checkout

Folio has two selling flows. Hosted payment links work for one offer at a time. The Stripe catalog lets shoppers add several products or variants to a cart, review the order and pay in Stripe Checkout.

## Start in test mode

1. Create products and fixed, one-time prices in Stripe. For variants the buyer should see by name at Stripe Checkout, create a named Stripe product per option, such as *Atlantic morning – A4* and *Atlantic morning – A3*. Apply the same Folio group to both.
2. Add `"commerce": {"currency": "EUR"}` to the site's `folio.config.json`. Use the currency in the Stripe prices.
3. Add `STRIPE_SECRET_KEY` to the site's local `.env` or shell environment. Start with a Stripe sandbox key. Restart `folio dev` after changing `.env`.
4. In the editor, choose **Boutique → Synchroniser Stripe**, or run `npx folio catalog sync` in the site directory. Open **Voir la boutique**. The generated shop, collection pages and product pages are available under `/shop/`.

Use a **Stripe collection** section to put the whole catalog or one collection on any Folio page. A Folio page with the address `shop` takes the place of the generated landing page and keeps the generated collection and product URLs.

The sync reads active products and active one-time prices in the configured currency. It writes `content/catalog.json`, a snapshot you can commit with the site's content. Sync after changes to Stripe and redeploy to update the published site. A newly synced record keeps its assigned product URL even if its title later changes. Archived products disappear from the current catalog and sitemap on sync. Use a separate site checkout for sandbox work once a live snapshot exists.

## Products and collections

Use Stripe metadata for Folio's catalog choices. Enter collection names on products. You can put option metadata on a product or a price, and price metadata takes precedence.

Stripe displays the product name at checkout and keeps price nicknames internal. Use one Stripe product per named option with a shared `folio_group` to give each option its own checkout line name. Several prices on one Stripe product can also be offered on a single Folio page and share their Stripe line name. [Stripe Checkout display fields](https://docs.stripe.com/payments/checkout/migration)

| Stripe record | Metadata key | Example |
| --- | --- | --- |
| Product | `folio_group` | `atlantic-morning`, shared by the variant products |
| Product | `folio_group_title` | `Atlantic morning`, the title on the Folio product page |
| Product | `folio_collections` | `Coastal prints, Gifts` |
| Product | `folio_slug` | `atlantic-morning`, used on the first import |
| Product | `folio_hidden` | `true`, to exclude it from the storefront and cart |
| Price | `folio_variant` | `A3 / Matte`. Folio also accepts the price nickname. |
| Price | `folio_size`, `folio_color`, `folio_material`, `folio_pattern` | `A3`, `Blue`, `Cotton`, `Striped` |
| Price | `folio_sku` | `ATL-A3` |

A product with no collection remains visible in the full catalog. Use a complete set of values for a varying dimension such as size to generate ProductGroup and Product variant markup. Variants without those dimensions appear as offers on one Product page. See [Google's product variant guide](https://developers.google.com/search/docs/appearance/structured-data/product-variants).

## Publish on Netlify

Set `STRIPE_SECRET_KEY` in the Netlify project with the **Functions** scope. Use a key from the same Stripe account and mode as the synced catalog. A restricted key needs access to list products and prices and create and retrieve Checkout Sessions. Run the normal Folio build. It generates `netlify/functions/folio-checkout.mjs` in Netlify's default Functions directory and puts the storefront in `dist/`. For an existing site, add the generated file to `.gitignore` as the Folio starter does.

Set `url` in `folio.config.json` to the deployed site's canonical HTTPS URL. Stripe returns buyers to that site. For a standalone sandbox deployment, use its own URL and sandbox key. The regular local `folio dev` server also routes cart requests when configured. A static file preview can show the storefront, while checkout requires the function or the dev server.

Optional keys inside `commerce`:

- `shippingCountries` accepts ISO two-letter codes such as `["PT", "ES"]`. Configure the shipping rates in Stripe and put their `shr_…` IDs in `shippingRates`.
- `automaticTax: true` enables Stripe Tax for the session once it is set up in Stripe.
- `allowPromotionCodes: true` lets buyers enter eligible Stripe promotion codes.
- `draft: true` keeps generated shop pages and pages that display the catalog out of search. Sandbox catalogs are always `noindex`.

The cart stores price IDs and quantities in the browser. The checkout function checks those IDs against the published catalog and gives Stripe the quantities. Prices, total, delivery, taxes and payment are handled in Stripe. Enable Stripe customer receipts in your account if buyers should receive them by email. Review paid sessions in your Stripe dashboard for fulfillment. Stripe's Product and Price APIs don't provide stock counts. Archive an unavailable price in Stripe and sync the catalog. Use a commerce backend with inventory and fulfillment if you need stock reservations or automated shipping.

The published HTML contains crawlable collections and product links, canonical URLs, social previews, BreadcrumbList and Product/Offer microdata. Query strings that select a variant use the product page canonical. Live catalog pages go into `sitemap.xml`; draft pages and variant queries stay out.

## Provider comparison

The examples below are standard Portugal prices as verified against the linked provider pages, before optional services and currency conversion.

| Provider | Fit | Cost |
| --- | --- | --- |
| **Stripe** | Products and prices can be listed over the API. Folio groups prices and collections and sends the cart to hosted Checkout. | No standard monthly fee. Standard EEA cards are **1.5% + €0.25**. [Stripe prices](https://stripe.com/en-pt/pricing) · [Products API](https://docs.stripe.com/api/products/list) · [Prices API](https://docs.stripe.com/api/prices/list) |
| **Shopify Basic** | Products, variants, collections, stock and hosted checkout. The Storefront API can return a checkout URL for a full cart. | **€19/month billed annually** or **€27/month billed monthly** in Portugal, plus payment fees. Starter lacks collections. [Portugal plans](https://www.shopify.com/pt/precos) · [Headless cart API](https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/cart/manage) |
| **Mollie** | Hosted checkout accepts itemized payment lines. A separate commerce catalog supplies the variants and prices. | No monthly fee for standard payments. Standard consumer EEA Visa/Mastercard is **1.8% + €0.25** on the published EUR tariff. [Mollie prices](https://www.mollie.com/pricing) · [Itemized payments](https://docs.mollie.com/reference/create-payment) |
| **PayPal** | Orders supports itemized orders and a hosted review, with a create and capture integration. Catalog Products is scoped to subscription offerings. | Check the Portugal tariff for the chosen checkout method. [Portugal fees](https://www.paypal.com/pt/business/paypal-business-fees) · [PayPal Orders](https://developer.paypal.com/whats-an-order/) · [Catalog Products scope](https://developer.paypal.com/api/rest/current-resources/) |
| **Snipcart** | Cart, checkout, variants and inventory for an existing site. | **US$20/month** under US$1,000/month in sales, then **2%**, plus gateway fees. [Snipcart pricing](https://snipcart.com/pricing) |
