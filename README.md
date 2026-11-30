# Folio

A small, open-source website builder by **Shhh Studio**. Write on the page, compose reusable sections, and keep your content in portable files.

Folio runs locally and publishes static HTML and CSS. Interactive galleries and shopping carts load their own browser scripts.

## Create a site

Requires Node.js 22.12+.

```sh
npx --package=https://github.com/shhhstudio/folio/releases/download/v0.2.0/shhh-studio-folio-0.2.0.tgz folio init my-site
cd my-site
npm install
npm run dev
```

Open http://127.0.0.1:4321/edit/. Click text to edit it; Markdown formatting stays visible while you write. Use the section inspector for layout, illustrations and link destinations. Save writes to the site's local files, with recoverable history.

```sh
npm run build     # generates dist/
npm run preview   # serves the generated site
```

The package is distributed through versioned, public GitHub release tarballs. It installs like an npm dependency, with a lockfile and integrity hash. No GitHub or npm account is required to install it. Registry publication can be added later without changing the content format.

## MCP for agents

Folio ships a local MCP server: `folio mcp --root /absolute/path/to/site`. Agents can read/edit pages, compose sections, select themes and build using the same content store as the editor. Add `--read-only` for inspection without write tools. See [connection examples and the tool list](docs/mcp.md). The server never commits, pushes or publishes.

## Templates and sections

| Template | Starting point |
| --- | --- |
| **Neutral** | Unadorned personal site with space for work and contact |
| **Paper90** | Printed grain, bold type and three overlapping inks |
| **Gazette** | Editorial journal, with a serif masthead, a lead story and a writing index |
| **Aperture** | Photography portfolio, with a wide opening image and a gallery |
| **Fieldwork** | Freelance practice, with a split introduction, services, process and contact |

Use **Pages → + → Modèle** to start a draft with that template’s sections and sample content. On an existing page, **Design → Modèles** changes the visual theme while preserving the section composition and content. The project default is the `theme` value in `folio.config.json`. Light, dark and system appearance are page settings.

Use **Design → Styles** to adjust the named palette roles and their light and dark values, heading and body fonts, heading scale, vertical spacing, width, corners and grain. The preview updates as you edit. **Enregistrer le design** writes the overrides to `content/design.json`, which applies to every page using that template in this project. Commit that file with the site content. Section color choices show palette names and swatches in the active appearance. Renaming a role preserves the sections that use it, and custom tones get automatic contrasting text. Use the main **Enregistrer** button to save the current page’s template choice, appearance and content.

The **+ between sections** opens the visual library. Browse or search the compositions for text, photos, collections, contact and shops. Each preview uses the current page’s design. After inserting, the properties panel can change composition, width, spacing, color, and the illustration. Text is editable on the page. Click a photo to replace it or update the alternative text.

The media picker shows images from the current site, including uploads to `public/media/`. Preview thumbnails use Folio’s sample photographs. Set `"demoMedia": true` in a demo site’s `folio.config.json` to also offer those photographs in the picker and include them in newly inserted presets.

In Storybook, **Themes → Templates** shows the five starting pages and the full library. **Editor → Design** and **Editor → Contrôles → Insertion** demonstrate the live controls.

To compare the five templates on identical content, run `npm run build` and `node scripts/compare.mjs /absolute/path/to/new-comparison-folder` from the Folio repository. The output includes an index and five standalone static sites, each with a hero and samples of the editorial and payment-link sections. The local editor also serves each specimen at `/folio-preview/<theme>/compare/`.

On a visitor page, the header uses the configured navigation. At small widths it folds into a native Menu disclosure, and the footer repeats the same destinations as a site map. Edit navigation once in the page inspector. The local editor has its own `/edit/` address.

## A site contains content, not a copy of the builder

```text
folio.config.json       # site identity, canonical URL, theme and local port
content/home.json       # homepage
content/design.json     # optional shared design overrides
content/pages/*.json    # additional pages
public/                 # images, favicon and other published files
package.json            # versioned Folio dependency
package-lock.json       # reproducible installation
netlify.toml            # static deployment configuration
```

The editor, renderer, themes, schema and Storybook belong to this repository. Each consuming site has its own Git repository. Site content and personal photographs are never needed by Folio itself.

Sections include Hero, Text & visual, Cards, Photo, Links, Markdown Article and Products. Shared choices: tone, layout, spacing, width, illustration, anchor and up to two calls to action. Text has a single editing surface, on the page; contextual panels edit structure and presentation.

## Sell from a Stripe catalog

Use the Stripe catalog when customers need a cart, multiple products and variants. Add a **Stripe collection** section to an existing page or use the generated `/shop/` and product pages. Folio generates the Netlify function that opens hosted Stripe Checkout. See [the shop setup and provider comparison](docs/storefront.md).

## Sell with hosted checkout

1. Create a payment link in your provider dashboard. [Stripe Payment Links](https://docs.stripe.com/payment-links/create), [Mollie Payment Links](https://docs.mollie.com/docs/payment-links) and [PayPal Payment Links](https://developer.paypal.com/payment-links-buttons/overview) all work. For repeat sales with Mollie, select **Reusable**.
2. In Folio, select **Boutique** or **Fiche produit** when creating a page. On an existing page, use the **+** between sections and choose a block from **Boutique**. Edit the name, description and button text on the page. Click a photo to replace it.
3. Open the product in the inspector and paste its **Lien de paiement**. Enter the price and currency as they appear at checkout. Save the page and build it as usual.

Folio renders ordinary checkout links in the static site. The provider controls the amount the customer pays, the currency and the checkout options. Leave the price empty to show the price only at checkout. A product with an empty link has no purchase button on the published page.

For larger catalogs, create a page with one **Featured product** section and select that page from the item’s **Page du produit** field in the grid. This creates an internal link on the product title.

In Storybook, **Sections → Shop** shows the featured product, product grid and unconfigured states.

## Search and sharing

Use the page/header inspector to edit **Titre SEO**, **Description** and the draft setting. Each page has a canonical URL, share title and description. A single-product page uses its product photo as the share image when available.

Each published build creates `/sitemap.xml` with canonical URLs for indexable pages and advertises it in `/robots.txt`. Existing crawler rules in `public/robots.txt` are kept. Draft pages carry `noindex`. [Google's sitemap guide](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

The rendered HTML includes Schema.org **Product** and **Offer** microdata when the product has a name, price, currency and checkout link. Use individual product pages for product rich results. Product descriptions, photos, prices and internal links are available in the initial HTML for search and AI crawlers. [Product structured data](https://developers.google.com/search/docs/appearance/structured-data/product-snippet) · [Google's AI search guidance](https://developers.google.com/search/docs/appearance/ai-features)

## Deploy

The starter includes `netlify.toml`: build with `npm run build`, publish `dist/`. Connect the site's Git repository to your hosting provider. Keep `draft: true` until content is reviewed; this emits `noindex`.

An editor server must stay local. Deploy only `dist/`, which contains no API, account credentials, editor or content-history files.

For **Git LFS** sites, use `git lfs install` and `git lfs pull` after cloning. GitHub Actions must check out with `lfs: true`. On Netlify, set `GIT_LFS_ENABLED=true` in the project UI **before the first clone/build**; this variable is read before `netlify.toml`. Site build commands also run `git lfs pull`. Folio stops the build if an unresolved image pointer is detected, preserving the previous build.

## Receive updates from the central project

Releases publish an installable `.tgz` asset. The reusable workflow [update-site.yml](.github/workflows/update-site.yml) checks the latest stable release, changes only the site's Folio dependency and lockfile, builds the site, and opens an update PR. Content and images remain untouched. Updates are reviewed before merging; nothing force-updates a live website.

Consumers can call the workflow on a weekly schedule or manually:

```yaml
name: Update Folio
on:
  schedule:
    - cron: '0 8 * * 1'
  workflow_dispatch:
permissions:
  contents: write
  pull-requests: write
jobs:
  update:
    uses: shhhstudio/folio/.github/workflows/update-site.yml@v0.2.0
```

When the repository permits it, Actions opens a pull request. If an organization policy prevents that, the checked update branch is still pushed and the run summary provides a link to open its PR manually. No organization policy needs to be weakened. Dependabot can propose updates to the reusable workflow reference itself. See [architecture and compatibility](docs/architecture.md).

## Develop Folio

```sh
npm ci
npm run check
npm test
npm run dev              # neutral blank example
npm run storybook        # sections, themes and real editor controls
npm run build-storybook
npm pack
node scripts/smoke-package.mjs
```

`npm run build` produces the reusable ESM API, TypeScript declarations and a self-contained browser editor. The published package does not require consumers to compile JSX or copy engine source files.

To develop the editor with Vite Fast Refresh, build once and run `node bin/folio.mjs dev --source --root /path/to/site`. Add `--force` to regenerate Vite’s dependency cache.

The ESM API exports the page schema, components and presets:

```js
import {pageSchema,Section,sectionDefaults} from '@shhh-studio/folio';
```

## Status

An early local builder used for Shhh Studio and a personal website. It supports static export, hosted checkout links, and a Stripe catalog with hosted checkout. Contributions and real installation feedback are welcome.

MIT licensed. The consuming sites and their photographs have their own ownership and permissions.
