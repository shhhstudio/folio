import {cp, mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {buildSite} from '../lib/build.mjs';
import {loadConfig} from '../lib/config.mjs';
import {comparisonPage,designThemes,themeNames} from '../dist/index.mjs';

const destination=path.resolve(process.argv[2]??'comparison-dist');
await mkdir(destination);
const workspace=await mkdtemp(path.join(tmpdir(),'folio-comparison-'));
try{
  for(const theme of designThemes){
    const root=path.join(workspace,theme);
    await mkdir(path.join(root,'content'),{recursive:true});
    await writeFile(path.join(root,'folio.config.json'),JSON.stringify({name:themeNames[theme],theme,url:'https://example.com'}));
    await writeFile(path.join(root,'content/home.json'),JSON.stringify(comparisonPage(theme),null,2));
    const config=await loadConfig(root);
    const output=await buildSite(config,{log:()=>{}});
    await cp(output,path.join(destination,theme),{recursive:true});
  }
  await cp(path.join(destination,'neutral','folio-assets'),path.join(destination,'folio-assets'),{recursive:true});
  const links=designThemes.map(theme=>`<li><a href="./${theme}/">${themeNames[theme]}</a></li>`).join('');
  await writeFile(path.join(destination,'index.html'),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Folio theme comparison</title><style>
/* Hallmark · editorial · comparison index · v2.0.0 */
:root{--paper:#f8f7f4;--ink:#262826;--line:#cecec6;--face:system-ui,sans-serif}
html,body{overflow-x:clip}body{margin:0;background:var(--paper);color:var(--ink);font:1rem/1.55 var(--face)}
main{max-width:40rem;margin-inline:auto;padding:clamp(24px,7vw,84px) 24px}
h1{font-size:clamp(2rem,6vw,4rem);line-height:1;min-width:0;overflow-wrap:break-word}
ul{list-style:none;padding:0;border-top:1px solid var(--line)}
a{display:block;padding:12px 0;border-bottom:1px solid var(--line);color:inherit;text-underline-offset:.2em}
a:focus-visible{outline:2px solid currentColor;outline-offset:3px}
</style></head><body><main><h1>Five ways to set the same page</h1><p>One set of copy, photographs and section layouts across the five Folio themes.</p><ul>${links}</ul></main></body></html>`);
  console.log('Five static sites built in '+destination);
}finally{await rm(workspace,{recursive:true,force:true})}
