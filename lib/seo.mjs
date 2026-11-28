import {readFile} from 'node:fs/promises';
import path from 'node:path';

const xmlEntities = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;'};

export function sitemapXml(config, pages) {
  const urls = pages.filter(page => !page.draft).map(page => {
    const location = new URL(page.path, config.url).href.replace(/[&<>"']/g, character => xmlEntities[character]);
    return `  <url><loc>${location}</loc></url>\n`;
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('') + '</urlset>\n';
}

export async function robotsText(config) {
  const rules = await readFile(path.join(config.publicDir, 'robots.txt'), 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return 'User-agent: *\nAllow: /\n';
  });
  const sitemap = new URL('/sitemap.xml', config.url).href;
  const declared = rules.split(/\r?\n/).some(line => line.match(/^\s*Sitemap:\s*(\S+)/i)?.[1] === sitemap);
  return declared ? rules : rules.trimEnd() + '\n\nSitemap: ' + sitemap + '\n';
}
