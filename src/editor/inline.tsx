import {Button, IconButton} from '@chakra-ui/react';
import {EditorProvider} from './editor-provider';
import {EditorMenu} from './editor-menu';
import {PropertyCheckbox, PropertyInput, PropertyTextarea} from './property-field';
import {CatalogPanel,type CatalogState} from './catalog-panel';
import {CatalogContext} from '../design-system/shop';
import {ProductProperties} from './product-properties';
import {markdownImages,replaceMarkdownImage} from './markdown-source';
import {DeviceControl,type PreviewDevice} from './device-control';
import {InsertControl,SectionPicker} from './insert-control';
import {PagesMenu,type PageTemplate} from './pages-menu';
import {pageAddress} from './page-address';
import {PropertyList} from './property-list';
import {PropertySelect} from './property-select';
import {PropertyChoice} from './property-choice';
import {createRoot} from 'react-dom/client';
import {Fragment,useEffect,useRef,useState,type CSSProperties} from 'react';
import {InlineField as Field} from './inline-field';
import {PageFrame,PageContent} from '../design-system/components';
import {EditingContext,PhotoEditingContext} from '../design-system/editable';
import {cardVariants,heroVariants,pageSchema,productVariants,sectionVariants,type PageData} from '../design-system/schema';
import {designLibrarySchema,themeNames,resolvePalette,type DesignLibrary,type DesignTheme,type DesignSettings} from '../design-system/design';
import {newSection,type SectionPresetId} from '../design-system/library';
import {productDefaults} from '../design-system/presets';
import {DesignPanel} from './design-panel';
import {PaletteSelect} from './palette-select';
import {ImageField} from './image-field';
import {Inspector} from './inspector';
import '../design-system/styles.css';
import '../design-system/shop.css';
import '../../themes/neutral.css';
import '../../themes/templates.css';
import './inline.css';
const icon=<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="var(--chakra-colors-bg-panel)"/><circle cx="15" cy="17" r="3" fill="var(--chakra-colors-bg-panel)"/></svg>;
const pageSlug=new URLSearchParams(location.search).get('page')||'home';
const endpoint='/api/content?page='+encodeURIComponent(pageSlug);
function Editor(){
 const [toolbarPanel,setToolbarPanel]=useState<'design'|'shop'|null>(null);
 const designPanel=toolbarPanel==='design';
 const [shop,setShop]=useState<CatalogState>({enabled:false,catalog:null});
 const [syncing,setSyncing]=useState(false),[shopStatus,setShopStatus]=useState('');
 useEffect(()=>{
   fetch('/api/catalog').then(async response=>{if(response.ok)setShop(await response.json())}).catch(()=>{});
 },[]);
 async function syncShop(){
   if(syncing)return;
   setSyncing(true);setShopStatus('');
   try {
     const response=await fetch('/api/catalog',{method:'POST',headers:{'X-Studio-Request':'1'}});
     const result=await response.json();
     if(!response.ok)throw Error(result.error||'Synchronisation impossible.');
     setShop(result);setShopStatus('Catalogue synchronisé.');
   }catch(error){setShopStatus(error instanceof Error?error.message:'Synchronisation impossible.')}
   finally{setSyncing(false)}
 }
 const [designs,setDesigns]=useState<DesignLibrary>({});
 const [designBaseline,setDesignBaseline]=useState<DesignLibrary>({});
 const [designStatus,setDesignStatus]=useState('');
 const [designSaving,setDesignSaving]=useState(false);
 const designRevision=useRef('');
 const designDirty=JSON.stringify(designs)!==JSON.stringify(designBaseline);
 useEffect(()=>{
   fetch('/api/design').then(async response=>{
     if(!response.ok)throw Error('Impossible de charger le design.');
     const result=await response.json(), loaded=designLibrarySchema.parse(result.designs);
     designRevision.current=result.revision;
     setDesignBaseline(loaded);setDesigns(loaded);
   }).catch(error=>setDesignStatus(error.message));
 },[]);
 function changeDesign(theme:DesignTheme,settings:DesignSettings){
   setDesignStatus('');
   const validated=designLibrarySchema.parse({[theme]:settings})[theme];
   setDesigns(previous=>{
     const next={...previous};
     if(validated&&Object.values(validated).some(value=>value!==undefined))next[theme]=validated;
     else delete next[theme];
     return next;
   });
 }
 async function saveDesign(){
   if(!designRevision.current||designSaving)return;
   setDesignSaving(true);
   try{
     const response=await fetch('/api/design',{method:'PUT',headers:{'Content-Type':'application/json','X-Studio-Request':'1','If-Match':designRevision.current},body:JSON.stringify(designs)});
     if(response.status===409)throw Error('Le design a été modifié dans un autre onglet.');
     const result=await response.json();
     if(!response.ok)throw Error(result.error||'Enregistrement impossible.');
     designRevision.current=result.revision;
     setDesignBaseline(designLibrarySchema.parse(result.designs));
     setDesignStatus('Design enregistré.');
   }catch(error){setDesignStatus(error instanceof Error?error.message:'Enregistrement impossible.')}
   finally{setDesignSaving(false)}
 }
 const [systemDark,setSystemDark]=useState(()=>matchMedia('(prefers-color-scheme: dark)').matches);
 useEffect(()=>{
   const query=matchMedia('(prefers-color-scheme: dark)');
   const update=()=>setSystemDark(query.matches);
   query.addEventListener('change',update);
   return ()=>query.removeEventListener('change',update);
 },[]);
 const [device,setDevice]=useState<PreviewDevice>('desktop');
 const [panelSide,setPanelSide]=useState<'left'|'right'>('right');
 const toolbar=useRef<HTMLElement>(null);
 const [toolbarHeight,setToolbarHeight]=useState(56);
 const [scrollingDown,setScrollingDown]=useState(false);
 useEffect(()=>{
   const element=toolbar.current;
   if(!element)return;
   const measure=()=>setToolbarHeight(element.offsetHeight);
   const observer=new ResizeObserver(measure);
   observer.observe(element);
   measure();
   let previousY=Math.max(0,window.scrollY);
   const update=()=>{
     const y=Math.max(0,window.scrollY);
     if(y<=element.offsetHeight)setScrollingDown(false);
     else if(Math.abs(y-previousY)<6)return;
     else setScrollingDown(y>previousY);
     previousY=y;
   };
   window.addEventListener('scroll',update,{passive:true});
   return()=>{observer.disconnect();window.removeEventListener('scroll',update)};
 },[]);
 function closeInspector(){setToolbarPanel(null);setInsertAt(null);setPanel(false);setPagePanel(false);setPhotoField(null);setLinkSelection(null)}
 const dockButton=<IconButton size="2xs" variant="ghost" className="dock-panel" aria-label={panelSide==='right'?'Placer le panneau à gauche':'Placer le panneau à droite'} title={panelSide==='right'?'Placer à gauche':'Placer à droite'} onClick={()=>setPanelSide(panelSide==='right'?'left':'right')}><svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="13" rx="1.5"/><path d={panelSide==='right'?'M7 4v12M10 10h5m-3-2-2 2 2 2':'M13 4v12M5 10h5m-2-2 2 2-2 2'}/></svg></IconButton>;

 const [linkSelection,setLinkSelection]=useState<{scope:string;group:string;index:number}|null>(null);
 function selectField(scope:string,field:string){setToolbarPanel(null);setInsertAt(null);const match=/^(navigation|actions|items)\.(\d+)\.(title|label|checkoutLabel)$/.exec(field);if(match){setLinkSelection({scope,group:match[1],index:Number(match[2])});setPhotoField(null);setPanel(false);setPagePanel(false)}else setLinkSelection(null)}
 function selectLink(scope:string,group:string,index:number){setToolbarPanel(null);setLinkSelection({scope,group,index});setPhotoField(null);setPanel(false);setPagePanel(false)}
 const [photoField,setPhotoField]=useState<string|null>(null);
 const leaveConfirmed=useRef(false);
 const [creatingPage,setCreatingPage]=useState(false),[pageError,setPageError]=useState('');
 const [menu,setMenu]=useState<'pages'|'sections'|null>(null);
 function closeMenus(){setMenu(null)}
 function toggleMenu(name:'pages'|'sections',open:boolean){
   if(open)closeInspector();
   setMenu(current=>open?name:current===name?null:current);
 }
 const [insertAt,setInsertAt]=useState<number|null>(null);
 const [pages,setPages]=useState<{slug:string;title:string}[]>([]),[pagePanel,setPagePanel]=useState(false);
 const [pagesLoading,setPagesLoading]=useState(true);
 useEffect(()=>{
   fetch('/api/pages').then(response=>{
     if(!response.ok)throw Error('Impossible de charger les pages.');
     return response.json();
   }).then(setPages).catch(error=>setPageError(error.message)).finally(()=>setPagesLoading(false));
 },[]);
 async function deletePage(slug:string){if(!confirm('Supprimer cette page ? Elle sera conservée dans les archives locales.'))return;try{const r=await fetch('/api/pages',{method:'DELETE',headers:{'Content-Type':'application/json','X-Studio-Request':'1'},body:JSON.stringify({slug})});const result=await r.json();if(!r.ok)throw Error(result.error||'Suppression impossible');if(slug===pageSlug){location.href='/edit/';return}setPages(p=>p.filter(page=>page.slug!==slug));setPageError('')}catch(e){setPageError(e instanceof Error?e.message:'Suppression impossible')}}
 async function newPage(title:string,address:string,template?:PageTemplate){if(creatingPage)return;setPageError('');const slug=pageAddress(address||title);if(!title.trim()||!slug){setPageError('Indique un titre et une adresse.');return}if((dirty||designDirty)&&!confirm('Quitter cette page sans enregistrer ?'))return;setCreatingPage(true);try{const r=await fetch('/api/pages',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Request':'1'},body:JSON.stringify({slug,title:title.trim(),template})});const result=await r.json();if(!r.ok)throw Error(result.error||'Création impossible');leaveConfirmed.current=true;location.href='/edit/?page='+encodeURIComponent(result.slug)}catch(e){setPageError(e instanceof Error?e.message:'Création impossible');setCreatingPage(false)}}

 function addSection(preset:SectionPresetId,index:number){
   if(!current.current||current.current.content.length>=100)return;
   const next=structuredClone(current.current),id=crypto.randomUUID();
   next.content.splice(index,0,newSection(preset,id));
   change(next);closeInspector();setSelected(id);
   if(preset==='product')setLinkSelection({scope:id,group:'items',index:0});
   else setPanel(true);
   requestAnimationFrame(()=>document.querySelectorAll('.editable-section')[index]?.scrollIntoView({block:'center'}));
 }
 function rootPatch(field:string,value:unknown){if(!current.current)return;const next=structuredClone(current.current);const parts=field.split('.');let object=next.root.props as unknown as Record<string,unknown>;for(const key of parts.slice(0,-1))object=object[key] as Record<string,unknown>;object[parts.at(-1)!]=value;change(next)}

 const [data,setData]=useState<PageData|null>(null),[selected,setSelected]=useState<string|null>(null),[panel,setPanel]=useState(false),[dirty,setDirty]=useState(false),[saving,setSaving]=useState(false),[status,setStatus]=useState('Chargement…'),[historySize,setHistorySize]=useState(0);
 useEffect(()=>{if(panel||pagePanel||photoField||linkSelection){closeMenus();setInsertAt(null)}},[panel,pagePanel,photoField,linkSelection]);
 const [saveError,setSaveError]=useState(''),[saveConflict,setSaveConflict]=useState(false);
 const current=useRef<PageData|null>(null),revision=useRef(''),baseline=useRef(''),history=useRef<PageData[]>([]);
 useEffect(()=>{fetch(endpoint).then(r=>{if(!r.ok)throw Error('Chargement impossible');return r.json()}).then(result=>{const page=pageSchema.parse(result.data);document.title=page.root.props.siteName+' — Folio';current.current=page;setData(page);baseline.current=JSON.stringify(page);revision.current=result.revision;setStatus('')}).catch(e=>setStatus(e.message))},[]);
 useEffect(()=>{const warn=(e:BeforeUnloadEvent)=>{if(!leaveConfirmed.current&&(dirty||designDirty)){e.preventDefault();e.returnValue=''}};const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.defaultPrevented){(document.activeElement as HTMLElement)?.blur();closeInspector();closeMenus()}};window.addEventListener('beforeunload',warn);window.addEventListener('keydown',esc);return()=>{window.removeEventListener('beforeunload',warn);window.removeEventListener('keydown',esc)}},[dirty,designDirty]);
 function change(next:PageData){if(!current.current)return;setSaveError('');history.current.push(current.current);if(history.current.length>80)history.current.shift();current.current=next;setData(next);setHistorySize(history.current.length);setDirty(JSON.stringify(next)!==baseline.current)}
 function patch(id:string,field:string,value:unknown){if(!current.current)return;const next=structuredClone(current.current),b=next.content.find(b=>b.props.id===id);if(!b)return;const parts=field.split('.');let object=b.props as unknown as Record<string,unknown>;for(const p of parts.slice(0,-1))object=object[p] as Record<string,unknown>;object[parts.at(-1)!]=value;change(next)}
 function undo(){const previous=history.current.pop();if(!previous)return;current.current=previous;setData(previous);setDirty(JSON.stringify(previous)!==baseline.current);setHistorySize(history.current.length);setSelected(null);setPanel(false)}
 async function save(){
   (document.activeElement as HTMLElement)?.blur();
   const snapshot=current.current;
   if(!snapshot||saving)return;
   setSaving(true);setSaveError('');setSaveConflict(false);
   try{
     const validated=pageSchema.safeParse(snapshot);
     if(!validated.success)throw Error(validated.error.issues[0].message);
     const page=validated.data;
     const response=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json','X-Studio-Request':'1','If-Match':revision.current},body:JSON.stringify(page)});
     if(response.status===409){
       setSaveConflict(true);
       throw Error('Cette page a été modifiée ailleurs.');
     }
     const result=await response.json();
     if(!response.ok)throw Error(result.error||'Enregistrement impossible.');
     revision.current=result.revision;baseline.current=JSON.stringify(page);
     if(current.current===snapshot){
       current.current=page;setData(page);setDirty(false);
     }
     setStatus('Enregistré sur ce Mac.');
   }catch(error){setSaveError(error instanceof Error?error.message:'Enregistrement impossible.')}
   finally{setSaving(false)}
 }
 function download(){(document.activeElement as HTMLElement)?.blur();const url=URL.createObjectURL(new Blob([JSON.stringify(current.current,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=pageSlug+'.json';a.click();URL.revokeObjectURL(url)}
 function duplicateSection(index:number){if(!current.current)return;const next=structuredClone(current.current);if(next.content[index].type==='Hero')return;const b=structuredClone(next.content[index]);b.props.id=crypto.randomUUID();b.props.anchor='';next.content.splice(index+1,0,b);change(next);setSelected(b.props.id)}
 const block=data?.content.find(b=>b.props.id===selected);
 const sectionNames={Hero:'Hero',Section:'Composition',Cards:'Cartes',Photo:'Photo',Links:'Liens',Article:'Article',Products:'Boutique',Catalog:'Collection Stripe'};
 const theme=data?.root.props.designTheme??'neutral';
 const palette=resolvePalette(theme,designs[theme]);
 const dark=data?.root.props.theme==='dark'||(data?.root.props.theme==='auto'&&systemDark);
 function control(label:string,field:string,values:string[]){
   if(!block)return null;
   const value=String((block.props as unknown as Record<string,unknown>)[field]);
   const onChange=(next:string)=>patch(block.props.id,field,next);
   return ['space','media','variant'].includes(field)
     ? <PropertySelect label={label} value={value} values={values} onChange={onChange}/>
     : <PropertyChoice label={label} value={value} values={values} onChange={onChange}/>;
 }
 const insertion=(index:number)=><InsertControl index={index} open={insertAt===index} onToggle={()=>{if((data?.content.length??0)<100)setInsertAt(insertAt===index?null:index)}}/>;

 return <div className={'inline-editor panel-'+panelSide} data-toolbar-hidden={scrollingDown&&menu===null?true:undefined}
    style={{'--toolbar-height':toolbarHeight+'px'} as CSSProperties} onClickCapture={e=>{const target=e.target as HTMLElement;if(target.closest('.insert-trigger')){closeInspector()}if(target.closest('[contenteditable] a, a [contenteditable]'))e.preventDefault()}}><header ref={toolbar} className="edit-top"><div className="edit-tools"><IconButton asChild size="sm" variant="ghost"><a href={pageSlug==='home'?'/':'/'+pageSlug+'/'} aria-label="Voir le site" title="Voir le site"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 12 12 4M6 4h6v6"/></svg></a></IconButton><EditorMenu label="Pages" open={menu==='pages'} onOpenChange={open=>toggleMenu('pages',open)}><PagesMenu pages={pages} loading={pagesLoading} current={pageSlug} creating={creatingPage} error={pageError} onCreate={newPage} onDelete={deletePage} onNavigate={slug=>{if((dirty||designDirty)&&!confirm('Quitter sans enregistrer ?'))return;leaveConfirmed.current=true;location.href='/edit/?page='+encodeURIComponent(slug)}}/></EditorMenu><EditorMenu label="Sections" open={menu==='sections'} onOpenChange={open=>toggleMenu('sections',open)}>{data&&<PropertyList label="Sections de la page" items={data.content.map(b=>({id:b.props.id,type:b.type,title:'title' in b.props?b.props.title:b.props.caption||'Photographie'}))} canRemove={item=>item.type!=='Hero'} canDuplicate={item=>item.type!=='Hero'} onChange={items=>{if(!current.current)return;const next=structuredClone(current.current);next.content=items.map(item=>next.content.find(b=>b.props.id===item.id)!);change(next);closeInspector()}} onSelect={i=>{closeMenus();const b=data.content[i];setSelected(b.props.id);setPagePanel(false);setPhotoField(null);setLinkSelection(null);setPanel(true);document.querySelectorAll('.editable-section')[i]?.scrollIntoView({block:'start'})}} onDuplicate={i=>{if(data.content[i].type!=='Hero')duplicateSection(i)}}/>}</EditorMenu><Button size="sm" px="2.5" variant="ghost" className="design-trigger" type="button" aria-expanded={designPanel} disabled={!data} onClick={()=>{closeMenus();closeInspector();setToolbarPanel(designPanel?null:'design')}} >Design</Button>{shop.enabled&&<Button size="sm" px="2.5" variant="ghost" className="design-trigger"
    type="button" aria-expanded={toolbarPanel==='shop'} onClick={()=>{closeMenus();closeInspector();setToolbarPanel(toolbarPanel==='shop'?null:'shop')}}>Boutique</Button>}</div><DeviceControl value={device} onChange={setDevice}/><span role="status" className={'edit-status '+(saveError?'has-error':'')}>{saveError||(dirty?'Page non enregistrée':designDirty?'Design non enregistré':status)}{saveError&&saveConflict&&<Button size="2xs" variant="plain" textDecoration="underline" onClick={download}>Télécharger le brouillon</Button>}</span><div className="edit-actions"><Button size="sm" variant="ghost" disabled={!historySize} onClick={undo}>Annuler</Button><Button size="sm" disabled={!data} loading={saving} onClick={save}>Enregistrer</Button></div></header>
 {!data&&<div className="editor-empty" role={status==='Chargement…'?'status':'alert'}>
   <p>{status}</p>{status!=='Chargement…'&&<Button size="sm" onClick={()=>location.reload()}>Réessayer</Button>}
 </div>}
 <div className={'preview-frame preview-'+device}>{data&&<EditingContext.Provider value={props=><Field {...props} dirty={()=>setDirty(true)} commit={rootPatch} select={()=>selectField('root',props.field)}/>}><PageFrame {...data.root.props} designSettings={designs[data.root.props.designTheme]} headerTools={<IconButton size="sm" variant="outline" bg="bg.panel" className="header-settings" title="Modifier le header et la page" aria-label="Modifier le header et la page" onClick={()=>{closeInspector();setPagePanel(true)}}>{icon}</IconButton>}>{data.content.map((b,index)=><Fragment key={b.props.id}>{insertion(index)}<div className={'editable-section '+(selected===b.props.id?'is-selected':'')} onFocusCapture={e=>{setSelected(b.props.id);if((e.target as HTMLElement).closest('[contenteditable]')){setPhotoField(null);setPanel(false);setPagePanel(false)}}} onClickCapture={e=>{if(!(e.target as HTMLElement).closest('[contenteditable],a,button,.editable-photo'))closeInspector();if(selected!==b.props.id)setPhotoField(null);setSelected(b.props.id);if((e.target as HTMLElement).closest('a'))e.preventDefault()}}><div className="section-handle"><IconButton size="sm" variant="outline" bg="bg.panel" onClick={()=>{closeInspector();setSelected(b.props.id);setPanel(true)}} title="Propriétés de la section" aria-label={'Options : '+('title' in b.props?b.props.title:b.props.caption)}>{icon}</IconButton></div><PhotoEditingContext.Provider value={field=>{closeInspector();setSelected(b.props.id);setPhotoField(field)}}><EditingContext.Provider value={props=><Field {...props} dirty={()=>setDirty(true)} commit={(field,value)=>patch(b.props.id,field,value)} select={()=>selectField(b.props.id,props.field)} onImage={index=>{closeInspector();setSelected(b.props.id);setPhotoField('body-image.'+index);setLinkSelection(null);setPanel(false);setPagePanel(false)}}/>}><CatalogContext.Provider value={shop.catalog}><PageContent data={{...data,content:[b]}}/></CatalogContext.Provider></EditingContext.Provider></PhotoEditingContext.Provider></div></Fragment>)}{insertion(data.content.length)}</PageFrame></EditingContext.Provider>}</div>
 {insertAt!==null&&data&&<Inspector title="Ajouter une section" className="library-panel" dock={dockButton} closeLabel="Fermer l’ajout de section" onClose={()=>setInsertAt(null)} focusClose><div className="option-fields"><small>{insertAt===0?'Au début de la page':insertAt===data?.content.length?'À la fin de la page':'Entre les sections '+insertAt+' et '+(insertAt+1)}</small><SectionPicker theme={data.root.props.designTheme} appearance={data.root.props.theme} settings={designs[data.root.props.designTheme]} onInsert={preset=>addSection(preset,insertAt)}/></div></Inspector>}
 {toolbarPanel==='shop'&&<Inspector title="Catalogue Stripe" context="Boutique" dock={dockButton}
   closeLabel="Fermer la boutique" onClose={()=>setToolbarPanel(null)} focusClose>
   <CatalogPanel state={shop} busy={syncing} status={shopStatus} onSync={syncShop}/>
 </Inspector>}
 {designPanel&&data&&<Inspector title={themeNames[data.root.props.designTheme]} context="Design" label="Design" className="design-panel" dock={dockButton} closeLabel="Fermer le design" onClose={()=>setToolbarPanel(null)} focusClose>
   <DesignPanel theme={data.root.props.designTheme} appearance={data.root.props.theme} settings={designs[data.root.props.designTheme]}
     ready={!!designRevision.current} dirty={designDirty} saving={designSaving} status={designStatus} onTheme={value=>rootPatch('designTheme',value)}
     onAppearance={value=>rootPatch('theme',value)} onSettings={settings=>changeDesign(data.root.props.designTheme,settings)}
     onSave={saveDesign}/>
 </Inspector>}
 {pagePanel&&data&&<Inspector title="Navigation et SEO" context="Page" label="Page et navigation" dock={dockButton} onClose={()=>setPagePanel(false)}><div className="option-fields"><PropertyList label="Navigation" items={data.root.props.navigation} onSelect={i=>selectLink('root','navigation',i)} onChange={items=>rootPatch('navigation',items)} onAdd={()=>rootPatch('navigation',[...data.root.props.navigation,{title:'New link',href:'/'}])} limit={12}/><PropertyInput label="Titre SEO" value={data.root.props.title} onChange={e=>rootPatch('title',e.target.value)}/><PropertyTextarea label="Description" value={data.root.props.description} onChange={e=>rootPatch('description',e.target.value)}/><PropertyCheckbox label="Brouillon (noindex)" checked={data.root.props.draft} onChange={value=>rootPatch('draft',value)}/><small>Ces liens s’affichent dans le menu et le pied de page.</small></div></Inspector>}
 {linkSelection&&data&&(()=>{const owner=linkSelection.scope==='root'?data.root.props:data.content.find(b=>b.props.id===linkSelection.scope)?.props;const entries=owner&&(owner as unknown as Record<string,unknown>)[linkSelection.group] as {title?:string;label?:string;href:string;variant?:string}[]|undefined;const item=entries?.[linkSelection.index];if(!item)return null;const card=data.content.find(b=>b.props.id===linkSelection.scope);
    const product=card?.type==='Products'&&linkSelection.group==='items'?card.props.items[linkSelection.index]:null;
    const cardItem=card?.type==='Cards'&&linkSelection.group==='items'?card.props.items[linkSelection.index]:null;
    const update=(field:string,value:string)=>{
      const path=linkSelection.group+'.'+linkSelection.index+'.'+field;
      if(linkSelection.scope==='root')rootPatch(path,value);
      else patch(linkSelection.scope,path,value);
    };
    return <Inspector title={item.title||item.label||'Lien'} context={linkSelection.scope==='root'?'Page':product?'Boutique':'Section'}
      label={product?'Propriétés du produit':'Propriétés du lien'} dock={dockButton}
      closeLabel={product?'Fermer le produit':'Fermer le lien'} onClose={()=>setLinkSelection(null)}
      onBack={()=>{if(linkSelection.scope==='root')setPagePanel(true);else{setSelected(linkSelection.scope);setPanel(true)}setLinkSelection(null)}}>
      <div className="option-fields">
        {product?<ProductProperties product={product} pages={pages.filter(page=>page.slug!==pageSlug)} onChange={update}/>:<>
          {cardItem&&<PropertySelect label="Illustration" value={cardItem.media} values={['none','scribble','discs','image']} onChange={value=>update('media',value)}/>}
          <PropertyInput label="Destination" value={item.href} placeholder="/page/, #section ou https://…" onChange={e=>update('href',e.target.value)}/>
          {item.variant&&<PropertyChoice label="Style" value={item.variant} values={['solid','link']} onChange={value=>update('variant',value)}/>}
        </>}
      </div>
    </Inspector>})()}
 {photoField&&block&&(()=>{if(photoField.startsWith('body-image.')&&block.type==='Article'){const index=Number(photoField.split('.')[1]),image=markdownImages(block.props.body)[index];if(!image)return null;return <Inspector title="Photo" context="Article" label="Photo de l’article" dock={dockButton} closeLabel="Fermer la photo" onClose={()=>setPhotoField(null)} onBack={()=>{setPhotoField(null);setPanel(true)}}><div className="option-fields"><ImageField value={image.url} onChange={url=>patch(block.props.id,'body',replaceMarkdownImage(block.props.body,index,{url}))}/><PropertyInput label="Description alternative" value={image.alt} onChange={e=>patch(block.props.id,'body',replaceMarkdownImage(block.props.body,index,{alt:e.target.value}))}/></div></Inspector>}const parts=photoField.split('.');let props=block.props as unknown as Record<string,unknown>;for(const key of parts.slice(0,-1))props=props[key] as Record<string,unknown>;const altField=parts.slice(0,-1).concat('alt').join('.');return <Inspector title="Photo" context="Section" label="Propriétés de la photo" dock={dockButton} closeLabel="Fermer la photo" onClose={()=>setPhotoField(null)} onBack={()=>{setPhotoField(null);setPanel(true)}}><div className="option-fields"><ImageField value={String(props.image||'')} onChange={value=>patch(block.props.id,photoField,value)}/><PropertyInput label="Description alternative" value={String(props.alt||'')} onChange={e=>patch(block.props.id,altField,e.target.value)}/><small>Description destinée aux lecteurs d’écran.</small></div></Inspector>})()}
 {panel&&block&&<Inspector title={sectionNames[block.type]} context="Section" label="Options de la section" dock={dockButton} closeLabel="Fermer les options" onClose={()=>setPanel(false)} focusClose><div className="option-fields">
 <PaletteSelect palette={palette} appearance={dark?'dark':'light'} value={block.props.tone}
   onChange={tone=>patch(block.props.id,'tone',tone)}/>
 {block.type==='Hero'&&control('Composition','variant',[...heroVariants])}
 {block.type==='Section'&&control('Composition','variant',[...sectionVariants])}
 {block.type==='Cards'&&control('Composition','variant',[...cardVariants])}
 {block.type==='Catalog'&&<PropertySelect label="Collection" value={block.props.collection||'-'}
   options={[{value:'-',label:'Tous les produits'},...(shop.catalog?.collections??[]).map(item=>({value:item.slug,label:item.title}))]}
   onChange={value=>patch(block.props.id,'collection',value==='-'?'':value)}/>}
 {block.type==='Products'&&<PropertyChoice label="Composition" value={block.props.variant} values={productVariants}
   onChange={value=>patch(block.props.id,'variant',value)}/>}
 {(block.type==='Section'||(block.type==='Products'&&block.props.variant==='feature'))&&control('Disposition','layout',['centered','split','reverse'])}<div className="inspector-pair">
   {control('Espacement','space',['compact','normal','airy'])}
   {control('Largeur','width',['wide','reading'])}
 </div>
 <PropertyInput label="Ancre" value={block.props.anchor} onChange={e=>patch(block.props.id,'anchor',e.target.value)} placeholder="contact"/>
 {block.type==='Article'&&<Button size="sm" variant="outline" justifySelf="start" onClick={()=>patch(block.props.id,'body',block.props.body+'\n\n![Photo](/folio-assets/starter/city.webp)\n\n')}>+ Ajouter une photo dans l’article</Button>}
 {control('Illustration','media',['none','scribble','discs','image'])}

 <PropertyList label="Actions" items={block.props.actions} limit={2} onSelect={i=>selectLink(block.props.id,'actions',i)} onChange={items=>patch(block.props.id,'actions',items)} onAdd={()=>patch(block.props.id,'actions',[...block.props.actions,{label:'Let’s talk',href:'#contact',variant:'solid'}])}/>
 {block.type==='Products'&&<PropertyList label="Produits" items={block.props.items} limit={12}
   onSelect={i=>selectLink(block.props.id,'items',i)} onChange={items=>patch(block.props.id,'items',items)}
   onAdd={()=>patch(block.props.id,'items',[...block.props.items,productDefaults])}/>}
 {(block.type==='Cards'||block.type==='Links')&&<PropertyList label={block.type==='Cards'?'Cartes':'Liens'} items={block.props.items} limit={block.type==='Cards'?12:20} onSelect={i=>selectLink(block.props.id,'items',i)} onChange={items=>patch(block.props.id,'items',items)} onAdd={()=>patch(block.props.id,'items',[...('items' in block.props?block.props.items:[]),block.type==='Cards'?{title:'New card',body:'Your text.',media:'image',image:'',alt:'',href:''}:{title:'New link',href:'/'}])}/>}


 </div></Inspector>}
 </div>
}
createRoot(document.getElementById('root')!).render(<EditorProvider><Editor/></EditorProvider>);
