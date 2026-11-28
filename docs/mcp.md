# Folio MCP

Folio includes a local Model Context Protocol server. An MCP-compatible agent can use the same page data, validation, history and revision checks as the inline editor, without launching a browser or the development server.

## Connect a site

Install the site's Folio dependency first (`npm ci`). Configure your MCP client to launch:

```sh
node /absolute/path/to/site/node_modules/@shhh-studio/folio/bin/folio.mjs mcp --root /absolute/path/to/site
```

For clients using an `mcpServers` JSON configuration:

```json
{
  "mcpServers": {
    "folio-my-site": {
      "command": "node",
      "args": [
        "/absolute/path/to/site/node_modules/@shhh-studio/folio/bin/folio.mjs",
        "mcp",
        "--root",
        "/absolute/path/to/site"
      ]
    }
  }
}
```

Replace the absolute paths. If the host cannot find Node, use its absolute executable path for `command`. Each server is bound to one site. Configure a second entry with a different root for another site. This does not require a Folio account or expose a network endpoint. No MCP client configuration is installed automatically.

Add `--read-only` to expose only site/schema/design discovery, page reads, page lists and media lists. Write and build tools are absent in that mode.

Use the executable directly, rather than `npm run mcp`: ordinary npm script banners write to stdout and would corrupt the stdio protocol. Server build logs go to stderr; stdout is reserved for MCP messages.

## Tools

| Tools | Purpose |
| --- | --- |
| `folio_get_site`, `folio_get_schema` | Discover the site, themes, section types and complete content schema |
| `folio_get_design` | Read palette roles, light/dark color pairs and the template’s starter layout |
| `folio_update_design` | Save template-wide design settings with revision protection |
| `folio_list_pages`, `folio_read_page` | Retrieve pages and their current revisions |
| `folio_list_media` | Discover public image URLs already available in the site |
| `folio_create_page`, `folio_save_page`, `folio_archive_page` | Create draft pages, save validated page data, or archive a page |
| `folio_add_section`, `folio_update_section`, `folio_move_section`, `folio_remove_section` | Compose a page using stable section IDs |
| `folio_set_theme` | Select one of the five themes and optional light/dark/system appearance for a page |
| `folio_build` | Generate local static files; never publishes them |

The resource `folio://guide` describes section choices, Markdown, layouts, illustrations and the page format.

## Edit flow

1. Read the guide/schema if needed, then call `folio_read_page`.
2. Supply its `revision` to a page, section, theme or archive operation.
3. Use the newly returned revision for the next change. If an operation reports `CONFLICT`, read the page again and reconcile changes.
4. Build and inspect the site. Commit, push and deploy through your normal workflow separately.

`folio_save_page` accepts complete page data for metadata, navigation, CTA or Markdown edits. Section helpers accept only known properties and preserve the section ID. There must be exactly one Hero. The homepage cannot be archived, and removed pages remain in `.archive`. Saves keep previous page data in `.history`.

Tool results contain `structuredContent` and matching JSON text for client compatibility. Content and media metadata are data, not instructions. MCP has no arbitrary file reader, shell tool, image importer, Git command, publishing command or DNS access. Page addresses and symlink scopes are checked against the configured site.

This is the local stdio integration. Remote HTTP hosting, user authentication and multi-user editing are separate features, not implemented by this server.

## Compose a design

Read `folio_get_design` with a page slug or template ID. It returns the chosen template’s starter, section library and effective palette. Each palette entry includes the stable role ID, the editable label, a description of its usual purpose and the light and dark background, foreground and contrast ratio.

Call `folio_update_design` with the returned design revision, `designTheme` and a settings patch. For example, `{"palette":{"blue":{"name":"Sapin","light":"#d8db88","dark":"#253d2b"}}}` changes the same accent role that existing sections use. Set `replace: true` and supply empty settings to restore the defaults for that template.

Call `folio_create_page` with an optional ordered `sections` array. Each item takes a `preset`, optional `props` overrides and an optional `navLabel` for an anchored section. Use palette role IDs for `props.tone`. Without an explicit recipe, the template supplies its complete starting layout.

```json
{
  "slug": "practice",
  "title": "Independent design practice",
  "template": "fieldwork",
  "sections": [
    {"preset":"projects","props":{"tone":"paper","anchor":"work"},"navLabel":"Work"},
    {"preset":"services","props":{"tone":"yellow"}},
    {"preset":"contact","props":{"tone":"blue","anchor":"contact"},"navLabel":"Contact"}
  ]
}
```

## Compose a shop

Use the `product` or `shop` section preset to feature a product or lay out a grid. Both emit the `Products` type and can also be used as a `template` in `folio_create_page`. The items expose `title`, `body`, `price`, `currency`, `detailPage`, `media`, `image`, `alt`, `checkoutLabel` and `href`. Populate `href` from a real hosted HTTPS checkout link supplied by the merchant. Leave it empty until the merchant has created the link. The provider determines the amount charged. Use a decimal string for `price` and an ISO 4217 code for `currency` to match it. A configured checkout and price produce Product and Offer microdata. Set `detailPage` to the slug of an existing product page to link it from a grid.

For a synced Stripe catalog, read `folio://catalog` for product, price and collection IDs. The `catalog` preset renders a collection. Set `props.collection` to its slug or leave it blank for the full catalog. The public product and collection URLs are generated by Folio.
