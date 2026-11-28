# Folio

A small, open-source website builder by **Shhh Studio**. Write on the page, compose reusable sections, and keep your content in portable files.

Folio runs locally. Published sites are static HTML and CSS, without the editor or visitor JavaScript. There is no hosted editing service or account system in this version.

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

The **+ between sections** opens the visual library. Browse or search the 17 compositions across text, photos, collections and contact. Each preview uses the current page’s design. After inserting, the properties panel can change composition, width, spacing, color, and the illustration. Text is editable on the page. Click a photo to replace it or update the alternative text.

In Storybook, **Themes → Templates** shows the five starting pages and the full library. **Editor → Design** and **Editor → Contrôles → Insertion** demonstrate the live controls.

To compare the five templates on identical content, run `npm run build` and `node scripts/compare.mjs /absolute/path/to/new-comparison-folder` from the Folio repository. The output includes an index and five standalone static sites, each with a hero and all 17 library sections. The local editor also serves each specimen at `/folio-preview/<theme>/compare/`.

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

Sections: Hero, Text & visual, Cards, Photo, Links and continuous Markdown Article. Shared choices: tone, layout, spacing, width, illustration, anchor and up to two calls to action. Text has a single editing surface, on the page; contextual panels edit structure and presentation.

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

The ESM API exports the page schema, components and presets:

```js
import {pageSchema,Section,sectionDefaults} from '@shhh-studio/folio';
```

## Status

An early local builder, used for Shhh Studio and a personal website. Contributions and real installation feedback are welcome. The scope is intentionally small: dependable composition, content ownership and a clean static export. Authentication, remote storage, simultaneous editing, commerce and cloud hosting are not implemented.

MIT licensed. The consuming sites and their photographs have their own ownership and permissions.
