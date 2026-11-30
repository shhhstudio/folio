import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,readFile,writeFile,readdir,rm,mkdir,symlink} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {components,pageSchema,articleDefaults,designThemes,templatePage,comparisonPage,newSection,sectionPresetIds} from '../dist/index.mjs';
import {loadConfig,packageRoot} from '../lib/config.mjs';
import {renderPage} from '../lib/render.mjs';
import {readContent,saveContent,createPage,archivePage,listPages,pageFile} from '../lib/store.mjs';
import {buildSite} from '../lib/build.mjs';
import {readDesign,saveDesign} from '../lib/design.mjs';
async function fixture(fn){const root=await mkdtemp(path.join(os.tmpdir(),'folio-'));try{await cp(path.join(packageRoot,'template'),root,{recursive:true});await fn(await loadConfig(root))}finally{await rm(root,{recursive:true,force:true})}}
test('blank pages inherit the site theme and expose no personal content',async()=>fixture(async config=>{
 const input=JSON.parse(await readFile(pageFile(config),'utf8'));
 assert.equal((await readContent(config)).data.root.props.designTheme,'neutral');
 const paper90={...config,theme:'paper90'};assert.equal((await readContent(paper90)).data.root.props.designTheme,'paper90');
 input.root.props.designTheme='neutral';assert.equal((await renderPage(input,paper90)).includes('data-design="neutral"'),true);
 const html=await renderPage(input,config);
 assert.doesNotMatch(html,/Romain|Plato|Paperclap|Lisbon|<script|contenteditable/);
 assert.match(html,/canonical" href="https:\/\/example.com\/"/);assert.equal((html.match(/<h1>/g)||[]).length,1);
}));
test('all section types share illustration controls and legacy defaults',async()=>fixture(async config=>{
 const data=(await readContent(config)).data;
 const blocks=[...data.content,{type:'Article',props:{...articleDefaults,id:'article'}},{type:'Photo',props:{id:'photo',caption:'Photo'}},{type:'Cards',props:{id:'cards',label:'Cards',title:'Cards',items:[]}}];
 for(const type of ['Hero','Section','Photo','Cards','Links','Article']){
  const b=pageSchema.parse({...data,content:[...data.content.filter(b=>b.type!==type),blocks.find(b=>b.type===type)]}).content.find(b=>b.type===type);
  for(const media of ['none','discs','scribble','image']){
   const html=renderToStaticMarkup(createElement(components[type],{...b.props,media,image:'/media/example.svg',alt:'Example'}));
   if(media==='none')assert.doesNotMatch(html,/ds-illustration/);else assert.ok(html.includes('illustration-'+media),type+' '+media);
  }
 }
}));
test('saves preserve history, reject stale writers, and stay in the selected site',async()=>fixture(async config=>{
 const before=await readContent(config),next=structuredClone(before.data);next.root.props.title='Changed';
 await saveContent(config,'home',next,before.revision);assert.equal((await readContent(config)).data.root.props.title,'Changed');
 await assert.rejects(saveContent(config,'home',before.data,before.revision),/CONFLICT/);
 const history=await readdir(path.join(config.contentDir,'.history'));assert.equal(history.length,1);
 assert.equal(JSON.parse(await readFile(path.join(config.contentDir,'.history',history[0]),'utf8')).root.props.title,before.data.root.props.title);
}));
test('page creation and recoverable deletion preserve the homepage',async()=>fixture(async config=>{
 const page=await createPage(config,'À propos','About');assert.equal(page.slug,'a-propos');assert.equal(page.data.root.props.draft,true);
 assert.equal((await listPages(config)).length,2);await assert.rejects(createPage(config,'a-propos','Duplicate'),/already used/);
 await archivePage(config,'a-propos');assert.equal((await listPages(config)).length,1);
 assert.equal((await readdir(path.join(config.contentDir,'.archive'))).length,1);await assert.rejects(archivePage(config,'home'),/cannot/);
 for(const slug of ['../escape','edit','api','media'])assert.throws(()=>pageFile(config,slug));
}));
test('static builds exclude the editor and fail on unresolved LFS files',async()=>fixture(async config=>{
 await buildSite(config);assert.match(await readFile(path.join(config.outDir,'index.html'),'utf8'),/A place for/);
 assert.equal((await readdir(config.outDir)).includes('edit'),false);
 const before=await readFile(path.join(config.outDir,'index.html'),'utf8');
 await writeFile(path.join(config.publicDir,'media/missing.webp'),'version https://git-lfs.github.com/spec/v1\noid sha256:fake\nsize 99\n');
 await assert.rejects(buildSite(config),/Unresolved Git LFS/);
 assert.equal(await readFile(path.join(config.outDir,'index.html'),'utf8'),before);
}));
test('photo sections keep legacy single images and ship the gallery script only where needed',async()=>fixture(async config=>{
 const {data,revision}=await readContent(config);
 data.content.push({type:'Photo',props:{id:'legacy-photo',caption:'Original caption',image:'/media/example.svg'}});
 const legacy=pageSchema.parse(data).content.at(-1);
 assert.equal(legacy.props.variant,'single');
 assert.deepEqual(legacy.props.photos,[]);
 await saveContent(config,'home',data,revision);
 await createPage({...config,demoMedia:true},'photos-gallery','Photos',undefined,[{preset:'photoGallery'}]);
 await buildSite(config);
 const home=await readFile(path.join(config.outDir,'index.html'),'utf8');
 assert.match(home,/Original caption/);
 assert.doesNotMatch(home,/<script/);
 const gallery=await readFile(path.join(config.outDir,'photos-gallery','index.html'),'utf8');
 assert.equal((gallery.match(/data-photo-slide/g)||[]).length,3);
 assert.match(gallery,/src="\/folio-assets\/photo-gallery\.js"/);
 await readFile(path.join(config.outDir,'folio-assets','photo-gallery.js'));
 await readFile(path.join(config.outDir,'folio-assets','photo-gallery.css'));
}));
test('forms, pricing views and testimonials keep their content in the static output',async()=>fixture(async config=>{
 const {data}=await readContent(config);
 const contact=newSection('contactForm','contact-form');
 const newsletter=newSection('newsletter','newsletter');
 const offers=newSection('offers','offers');
 const testimonials=newSection('testimonials','testimonials');
 Object.assign(contact.props,{endpoint:'https://forms.example.com/contact'});
 Object.assign(newsletter.props,{endpoint:'/subscribe/'});
 const [price,includes,book]=offers.props.comparisonRows;
 price.label='Workshop fee';
 const rowId='4b220914-0caf-42a3-8ea2-0dcddc73205d';
 offers.props.comparisonRows=[price,includes,{id:rowId,label:'Duration',type:'text'},book];
 offers.props.items[0].cells={
  [price.id]:{value:'€45',period:'per person'},
  [rowId]:{value:'One hour'},
  [book.id]:{value:'Reserve',href:'#contact'},
 };
 testimonials.props.items=[{quote:'A real pleasure.',author:'Example name',role:'Workshop participant',image:'',alt:''}];
 const contactHtml=renderToStaticMarkup(createElement(components.Form,contact.props));
 const newsletterHtml=renderToStaticMarkup(createElement(components.Form,newsletter.props));
 assert.match(contactHtml,/<form [^>]*action="https:\/\/forms\.example\.com\/contact" method="post"/);
 assert.match(contactHtml,/name="message"/);
 assert.match(newsletterHtml,/name="email"/);
 assert.doesNotMatch(newsletterHtml,/name="(?:message|name)"/);
 assert.doesNotMatch(renderToStaticMarkup(createElement(components.Form,{...contact.props,endpoint:''})),/<form/);
 assert.throws(()=>pageSchema.parse({...data,content:[...data.content,{...contact,props:{...contact.props,endpoint:'//other.example/'}}]}));
 for(const variant of ['cards','comparison']){
  offers.props.variant=variant;
  const html=await renderPage({...data,content:[...data.content,contact,newsletter,offers,testimonials]},config);
  assert.match(html,/€45/);
  assert.match(html,/href="#contact">Reserve/);
  assert.match(html,/Duration/);
  assert.match(html,/One hour/);
  assert.match(html,/per person/);
  if(variant==='comparison')assert.match(html,/<th scope="row" role="rowheader">Workshop fee<\/th>/);
  assert.match(html,/<blockquote>/);
  assert.match(html,/Example name/);
  assert.equal(html.includes('<table'),variant==='comparison');
 }
}));
test('legacy offers migrate the built-in rows, text rows and button destinations',async()=>fixture(async config=>{
 const {data}=await readContent(config);
 const section=newSection('offers','offers');
 const {comparisonRows,...props}=section.props;
 const id=comparisonRows[0].id; // A legacy row is allowed to share the preferred ID of a default row.
 data.content.push({...section,props:{...props,variant:'comparison',
  rowLabels:{price:'Fee',includes:'Includes',book:'Next step'},rows:[{id,label:'Delivery'}],
  items:[{title:'One offer',price:'€12',period:'per month',body:'**Everything**',href:'#contact',
    label:'Choose',featured:true,details:{[id]:'By email'}}],
 }});
 const parsed=pageSchema.parse(data);
 const offer=parsed.content.at(-1).props;
 assert.deepEqual(offer.comparisonRows.map(({label,type})=>[label,type]),
   [['Fee','pricing'],['Includes','text'],['Delivery','text'],['Next step','button']]);
 const cells=offer.items[0].cells;
 assert.equal(cells[offer.comparisonRows[0].id].period,'per month');
 assert.equal(cells[id].value,'By email');
 assert.equal(cells[offer.comparisonRows[3].id].href,'#contact');
 assert.deepEqual(pageSchema.parse(parsed),parsed);
 offer.comparisonRows=[];
 assert.deepEqual(pageSchema.parse(parsed).content.at(-1).props.comparisonRows,[]);
}));
test('opening quote marks turn a text heading into a quotation',()=>{
 const text=newSection('intro','intro');
 text.props.title='« When to print »';
 assert.match(renderToStaticMarkup(createElement(components.Section,text.props)),/<blockquote><p class="ds-heading">« When to print »/);
 text.props.title='When to print';
 assert.match(renderToStaticMarkup(createElement(components.Section,text.props)),/<h2 class="ds-heading">When to print/);
});
test('configuration rejects output paths that would overwrite content',async()=>fixture(async config=>{
 const filename=path.join(config.root,'folio.config.json'),value=JSON.parse(await readFile(filename,'utf8'));
 for(const outDir of ['.','content','public','../elsewhere']){await writeFile(filename,JSON.stringify({...value,outDir}));await assert.rejects(loadConfig(config.root))}
 await writeFile(filename,JSON.stringify(value));await symlink(config.contentDir,config.outDir);await assert.rejects(buildSite(config),/symlink/);
}));
test('schema and Markdown reject executable URLs and escape raw HTML',async()=>fixture(async config=>{
 const data=(await readContent(config)).data;data.content[1].props.body='**Bold** <script>alert(1)</script> [bad](javascript:alert(1))';
 const html=await renderPage(data,config);assert.match(html,/<strong>Bold<\/strong>/);assert.doesNotMatch(html,/<script|href="javascript:/);
 data.content[0].props.image='javascript:alert(1)';assert.equal(pageSchema.safeParse(data).success,false);
}));
test('local editor serves from an installed package and rejects cross-origin writes',async()=>fixture(async config=>{
 const {serve}=await import('../lib/server.mjs');config.port=44000+Math.floor(Math.random()*2000);const server=await serve(config);
 try{
  const origin='http://127.0.0.1:'+config.port;
  const r=await fetch(origin+'/edit/');assert.equal(r.status,200);const html=await r.text();assert.match(html,/src="\/folio-editor\/editor.js/);
  const live=await (await fetch(origin+'/')).text();
  assert.doesNotMatch(live,/href="\/edit|Edit this page|<script/);
  assert.match(live,/<details class="ds-mobile-menu">/);
  assert.match(live,/<nav aria-label="Site map">/);
  const comparison=await (await fetch(origin+'/folio-preview/gazette/compare/?appearance=dark')).text();
  assert.match(comparison,/data-theme="dark" data-design="gazette"/);
  assert.equal((comparison.match(/<section[ >]/g)||[]).length,comparisonPage('gazette').content.filter(block=>block.type!=='Catalog').length);
  const media=await (await fetch(origin+'/api/media')).json();
  assert(!media.some(item=>item.url.includes('/starter/')||item.url==='/media/example.svg'));
  const js=await fetch(origin+'/folio-editor/editor.js');assert.equal(js.status,200);assert.doesNotMatch(await js.text(),/Internal Server Error/);
  const invalid=await fetch(origin+'/api/pages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug:'test',title:'Test'})});assert.equal(invalid.status,403);
  const valid=await fetch(origin+'/api/pages',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Request':'1',Origin:origin},body:JSON.stringify({slug:'test',title:'Test'})});assert.equal(valid.status,200);
  assert.equal((await listPages(config)).length,2);
 }finally{await server.close()}
}));

test('each template can render every library section without discarding content',async()=>fixture(async config=>{
 const structures=new Set();
 for(const theme of designThemes){
  const demo=pageSchema.parse(templatePage(theme));
  const structure=demo.content.map(block=>block.type+':'+(block.props.variant??'')).join('/');
  structures.add(structure);
  const data=pageSchema.parse({...demo,content:[demo.content[0],...sectionPresetIds.map(id=>newSection(id,id))]});
  for(const appearance of ['light','dark']){
   data.root.props.theme=appearance;
   const html=await renderPage(data,config);
   assert.ok(html.includes('data-design="'+theme+'"'));
   assert.ok(html.includes('data-theme="'+appearance+'"'));
   assert.equal((html.match(/<h1>/g)||[]).length,1);
   assert.doesNotMatch(html,/folio-editor|contenteditable/);
   assert.deepEqual(html.match(/<script[^>]+>/g),['<script type="module" src="/folio-assets/photo-gallery.js">']);
   assert.match(html,/<details class="ds-card ds-question"/);
   assert.equal((html.match(/<section[ >]/g)||[]).length,data.content.filter(block=>block.type!=='Catalog').length);
  }
 }
 assert.equal(structures.size,designThemes.length);
}));

test('new pages and inserted presets use project media unless demo assets are enabled',async()=>fixture(async config=>{
 const blank=await createPage(config,'no-samples','No samples','fieldwork');
 const gallery=await createPage(config,'private-gallery','Gallery',undefined,[
  {preset:'photoGallery',props:{image:'/photos/mine.webp',alt:'My photograph'}},
  {preset:'article'},
 ]);
 assert.doesNotMatch(JSON.stringify(blank.data),/\/folio-assets\/starter\/|\/media\/example\.svg/);
 assert.doesNotMatch(JSON.stringify(gallery.data),/\/folio-assets\/starter\/|\/media\/example\.svg/);
 assert.match(JSON.stringify(gallery.data),/\/photos\/mine\.webp/);
 await buildSite(config);
 await assert.rejects(readFile(path.join(config.outDir,'media/example.svg')),{code:'ENOENT'});
}));
test('starter pages and project design overrides survive the static build',async()=>fixture(async config=>{
 const home=await readContent(config);
 const page=await createPage({...config,demoMedia:true},'first','First','fieldwork');
 const second=await createPage({...config,demoMedia:true},'second','Second','fieldwork');
 const other=await createPage(config,'other','Other','aperture');
 const initial=await readDesign(config);
 await assert.rejects(saveDesign(config,{fieldwork:{accent:'#111111;display:none'}},initial.revision));
 const custom={fieldwork:{accent:'#fee000',displayFont:'serif',spacing:120,radius:18}};
 await saveDesign(config,custom,initial.revision);
 await assert.rejects(saveDesign(config,{},initial.revision),/CONFLICT/);
 assert.deepEqual((await readDesign(config)).designs,custom);
 assert.equal((await readContent(config)).revision,home.revision);
 await buildSite(config);
 for(const slug of [page.slug,second.slug]){
  const html=await readFile(path.join(config.outDir,slug,'index.html'),'utf8');
  assert.match(html,/--blue:#fee000;--on-blue:#000000/);
  assert.match(html,/--space-scale:1.2;--radius:18px/);
  assert.match(html,/hero-split/);
  assert.match(html,/folio-assets\/starter\/studio.webp/);
 }
 const html=await readFile(path.join(config.outDir,other.slug,'index.html'),'utf8');
 assert.doesNotMatch(html,/--blue:#fee000/);
 const photo=await readFile(path.join(config.outDir,'folio-assets/starter/studio.webp'));
 assert.equal(photo.subarray(8,12).toString(),'WEBP');
}));


test('the five comparison pages use identical section and navigation data',()=>{
 const base=comparisonPage('neutral');
 for(const theme of designThemes){
  const data=comparisonPage(theme);
  assert.equal(data.root.props.designTheme,theme);
  data.root.props.designTheme='neutral';
  assert.deepEqual(data,base);
  assert.equal(data.content.length,sectionPresetIds.length+1);
  const anchors=new Set(data.content.map(({props})=>'#'+props.anchor));
  for(const link of [...data.root.props.navigation,...data.content[0].props.actions])assert.ok(anchors.has(link.href));
 }
});

test('shop renders hosted checkout and product microdata from the same price',async()=>fixture(async config=>{
 const initial=await readContent(config);
 const featured=newSection('product','print');
 const grid=newSection('shop','shop');
 const href='https://buy.stripe.com/example?source=shop&item=print';
 const item=featured.props.items[0];
 assert.equal(item.href,'');
 featured.props.items[0]={...item,href,price:'35.50',currency:'EUR'};
 grid.props.items[0].detailPage='atlantic-print';
 const data=pageSchema.parse({...initial.data,content:[...initial.data.content,featured,grid]});
 const html=await renderPage(data,config);
 assert.match(html,/itemtype="https:\/\/schema\.org\/Product"/i);
 assert.match(html,/itemprop="offers" itemscope="" itemtype="https:\/\/schema\.org\/Offer"/i);
 assert.match(html,/itemprop="price" content="35\.50"/i);
 assert.match(html,/itemprop="priceCurrency" content="EUR"/i);
 assert.match(html,/€35\.50/);
 assert.match(html,/href="https:\/\/buy\.stripe\.com\/example\?source=shop&amp;item=print"/);
 assert.match(html,/href="\/atlantic-print\/">Atlantic morning<\/a>/);
 assert.equal((html.match(/class="ds-cta ds-cta-solid ds-checkout"/g)||[]).length,1);
 assert.doesNotMatch(html,/<script|<form[^>]+charge|contenteditable/);
 for(const invalid of ['/pay','http://checkout.example.com/pay','https://','https://user:secret@checkout.example.com/pay']){
  item.href=invalid;featured.props.items[0]=item;
  assert.equal(pageSchema.safeParse({...initial.data,content:[...initial.data.content,featured]}).success,false);
 }
}));

test('published builds list canonical pages and preserve custom crawler rules',async()=>fixture(async config=>{
 const live=await createPage({...config,demoMedia:true},'atlantic-print','Atlantic morning','product');
 assert.deepEqual(live.data.content.map(block=>block.type),['Hero','Products']);
 const draft=await createPage(config,'draft-print','Unreleased print');
 const page=await readContent(config,live.slug);
 page.data.root.props.draft=false;
 await saveContent(config,live.slug,page.data,page.revision);
 await writeFile(path.join(config.publicDir,'robots.txt'),'User-agent: ExampleCrawler\nDisallow: /internal/\n');
 await buildSite(config);
 const xml=await readFile(path.join(config.outDir,'sitemap.xml'),'utf8');
 assert.match(xml,/<loc>https:\/\/example\.com\/atlantic-print\/<\/loc>/);
 assert.doesNotMatch(xml,new RegExp(draft.slug));
 const robots=await readFile(path.join(config.outDir,'robots.txt'),'utf8');
 assert.match(robots,/Disallow: \/internal\//);
 assert.match(robots,/Sitemap: https:\/\/example\.com\/sitemap\.xml/);
 const productPage=await readFile(path.join(config.outDir,live.slug,'index.html'),'utf8');
 assert.match(productPage,/property="og:image" content="https:\/\/example\.com\/folio-assets\/starter\/coast.webp"/);
 assert.doesNotMatch(productPage,/name="robots" content="noindex"/);
 const draftPage=await readFile(path.join(config.outDir,draft.slug,'index.html'),'utf8');
 assert.match(draftPage,/name="robots" content="noindex"/);
}));
