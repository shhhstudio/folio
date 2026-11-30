import {Editable,EditablePhoto,EditingContext,GalleryEditingContext,OfferRowsContext,PreviewImagesContext,WhenEditingOrPresent} from './editable';
import {Fragment,useContext,useId,type ReactNode,type CSSProperties} from 'react';
import {designVariables,type DesignSettings,type DesignTheme} from './design';
import Markdown from 'react-markdown';
import {CartDialog,CatalogContext,CatalogGrid,CollectionTiles,shopPath} from './shop';
import {InlineMarkdown} from './markdown';
import type { ArticleProps, CommonProps, SectionProps, HeroProps, PhotoProps, CardsProps, LinksProps, Product, ProductsProps,
  CatalogSectionProps, FormSectionProps, OffersSectionProps, TestimonialsSectionProps, OfferRow, OfferCell as Cell, PageData } from './schema';
import {checkoutUrl,commonDefaults,emptyOfferCell,formEndpoint,photoEntries,productPrice} from './schema';

export function Discs(){return <svg className="ds-discs" viewBox="0 0 248 100" width="248" height="100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="var(--blue)"/><circle cx="124" cy="50" r="50" fill="var(--salmon)"/><circle cx="198" cy="50" r="50" fill="var(--yellow)"/><path d="M87 16.4a50 50 0 0 1 0 67.2 50 50 0 0 1 0-67.2z" fill="var(--indigo)"/><path d="M161 16.4a50 50 0 0 1 0 67.2 50 50 0 0 1 0-67.2z" fill="var(--orange)"/></svg>}
export function Scribble(){return <svg className="ds-scribble" viewBox="0 0 260 180" aria-hidden="true"><path d="M22 130C70 48 233 2 231 35S18 172 12 141 218 28 243 68 86 183 48 166" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg>}
export function Text({children}:{children:string}){return <div className="ds-prose"><Markdown allowedElements={['p','strong','em','a','ul','ol','li','blockquote','code','pre','h3','h4','hr','br']} unwrapDisallowed>{children}</Markdown></div>}
export function Actions({actions=[]}:{actions?:CommonProps['actions']}){return actions.length?<div className="ds-actions">{actions.map((action,i)=><a key={i} className={`ds-cta ds-cta-${action.variant}`} href={action.href}><Editable field={`actions.${i}.label`} value={action.label}/></a>)}</div>:null}
export function Surface({children,className='',style,...props}:Partial<CommonProps>&{children:ReactNode;className?:string;style?:CSSProperties}){
 const p={...commonDefaults,...props};
 return <section id={p.anchor||undefined} className={`ds-section tone-${p.tone} layout-${p.layout} space-${p.space} width-${p.width} ${className}`} style={style}><div className="ds-container">{children}<Actions actions={p.actions}/></div></section>;
}
export function Picture({src,alt,eager=false,field='image',tabIndex,draggable}:{src:string;alt:string;eager?:boolean;field?:string;tabIndex?:number;draggable?:boolean}){

 const preview=useContext(PreviewImagesContext);
 return <EditablePhoto field={field} tabIndex={tabIndex}>{src ? <img src={src} alt={alt} loading={eager||preview?'eager':'lazy'} decoding={eager||preview?'auto':'async'} draggable={draggable} width={1200} height={800}/> : <div className="ds-image-placeholder">Choose a photograph</div>}</EditablePhoto>;
}
export function Illustration({media,image,alt,field='image',eager=false}:Pick<CommonProps,'media'|'image'|'alt'>&{field?:string;eager?:boolean}){return media==='none'?null:<div className={'ds-illustration illustration-'+media}>{media==='discs'?<Discs/>:media==='scribble'?<Scribble/>:<Picture src={image} alt={alt} field={field} eager={eager}/>}</div>}
export function Hero(props:HeroProps) {
  return <Surface {...props} actions={[]} className={'ds-hero hero-'+(props.variant || 'standard')+(props.media==='none'?' hero-text-only':'')}>
    <div className="ds-hero-copy">
      <h1><Editable field="title" value={props.title}/></h1>
      <WhenEditingOrPresent value={props.subtitle}>
        <p className="ds-hero-subtitle"><Editable field="subtitle" value={props.subtitle}/></p>
      </WhenEditingOrPresent>
      <Actions actions={props.actions}/>
    </div>
    <Illustration {...props} eager/>
  </Surface>;
}

export function Section(props:SectionProps) {
  const quoted=/^["“«„]/.test(props.title.trimStart());
  const quote=quoted||props.variant==='quote';
  return <Surface {...props} actions={[]} className={'composition-'+(props.variant || 'standard')}>
    <div className={`ds-composition ${props.media==='none'?'no-media':''}`}>
      <div className="ds-copy">
        {quote ?
          <figure className="ds-quote">
            <blockquote><p className={'ds-heading'+(quoted?'':' ds-quote-marks')}><Editable field="title" value={props.title}/></p></blockquote>
            <WhenEditingOrPresent value={props.label}><figcaption className="ds-label"><Editable field="label" value={props.label}/></figcaption></WhenEditingOrPresent>
          </figure> :
          <>
            <h2 className="ds-heading"><Editable field="title" value={props.title}/></h2>
            <WhenEditingOrPresent value={props.label}><p className="ds-label"><Editable field="label" value={props.label}/></p></WhenEditingOrPresent>
          </>
        }
        <WhenEditingOrPresent value={props.body}>
          <div className="ds-prose"><Editable field="body" value={props.body} multiline><Text>{props.body}</Text></Editable></div>
        </WhenEditingOrPresent>
        <Actions actions={props.actions}/>
      </div>
      {props.media!=='none'&&<div className="ds-media"><Illustration {...props}/></div>}
    </div>
  </Surface>;
}
export function Photo(props:PhotoProps) {
  const editing=useContext(EditingContext);
  const editGallery=useContext(GalleryEditingContext);
  const trackId=useId();
  if(props.variant!=='gallery')return <Surface {...props}>
    <figure className="ds-photo"><Illustration {...props}/>
      <WhenEditingOrPresent value={props.caption}><figcaption className="ds-label">
        <Editable field="caption" value={props.caption}/>
      </figcaption></WhenEditingOrPresent>
    </figure>
  </Surface>;

  const entries=photoEntries(props).map((entry,index)=>({entry,field:index===0?'':'photos.'+(index-1)+'.'}))
    .filter(({entry})=>editing||entry.image);
  if(!entries.length)return null;
  const multiple=entries.length>1;
  return <Surface {...props}>
    <div className="ds-photo ds-photo-gallery" data-photo-gallery role="group" aria-label="Photo gallery">
      {editGallery?editGallery(entries):<ul className="ds-photo-track" id={trackId} data-photo-track tabIndex={multiple?0:undefined} aria-label="Photos">
        {entries.map(({entry,field},index)=><li key={field} data-photo-slide>
          <figure>
            {editing?<Picture src={entry.image} alt={entry.alt} field={field+'image'}/>:
              <a href={entry.image} data-photo-open data-caption={entry.caption}
                aria-label={entry.alt?'View larger: '+entry.alt:'View photo '+(index+1)}>
                <Picture src={entry.image} alt={entry.alt}/>
                <span className="ds-photo-expand" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>
                  </svg>
                </span>
              </a>}
            <WhenEditingOrPresent value={entry.caption}><figcaption className="ds-label" data-photo-caption>
              <Editable field={field+'caption'} value={entry.caption}/>
            </figcaption></WhenEditingOrPresent>
          </figure>
        </li>)}
      </ul>}
    </div>
  </Surface>;
}
function CardBody({body,index}:{body:string;index:number}) {
  return <WhenEditingOrPresent value={body}>
    <Editable field={`items.${index}.body`} value={body} multiline><Text>{body}</Text></Editable>
  </WhenEditingOrPresent>;
}

export function Cards(props:CardsProps) {
  const editing = useContext(EditingContext);
  const variant = props.variant || 'grid';
  return <Surface {...props} className={`collection-${variant}`}>
    <header className="ds-section-heading">
      <h2 className="ds-heading"><Editable field="title" value={props.title}/></h2>
      <WhenEditingOrPresent value={props.label}><p className="ds-label"><Editable field="label" value={props.label}/></p></WhenEditingOrPresent>
    </header>
    <Illustration {...props}/>
    <div className="ds-cards" style={{'--columns':Math.min(props.items.length||1,3)} as CSSProperties}>
      {props.items.map((item,i)=>{
        const title = <Editable field={`items.${i}.title`} value={item.title}/>;
        const visual = <WhenEditingOrPresent value={item.media==='none'?'':item.media==='image'?item.image:item.media}>
          <Illustration {...item} field={`items.${i}.image`}/>
        </WhenEditingOrPresent>;
        const destination = item.href && <a className="ds-link" href={item.href} aria-label={`Read more about ${item.title}`}>Read more</a>;
        if (variant==='accordion'&&!editing) return <details className="ds-card ds-question" key={i}>
          <summary>{title}</summary>{visual}<CardBody body={item.body} index={i}/>{destination}
        </details>;
        if (variant==='gallery') return <figure className="ds-card" key={i}>
          {visual}<figcaption>{title}<CardBody body={item.body} index={i}/>{destination}</figcaption>
        </figure>;
        return <article className="ds-card" key={i}>
          {visual}
          {variant==='steps'&&<p className="ds-label card-order" aria-hidden="true">{String(i+1).padStart(2,'0')}</p>}
          <h3>{title}</h3><CardBody body={item.body} index={i}/>{destination}
        </article>;
      })}
    </div>
  </Surface>;
}
export function Links(props:LinksProps){return <Surface {...props}><header className="ds-section-heading"><h2 className="ds-heading"><Editable field="title" value={props.title}/></h2><WhenEditingOrPresent value={props.label}><p className="ds-label"><Editable field="label" value={props.label}/></p></WhenEditingOrPresent></header><ul className="ds-links">{props.items.map((item,i)=><li key={i}><a href={item.href}><Editable field={`items.${i}.title`} value={item.title}/></a></li>)}</ul><Illustration {...props}/></Surface>}
export function Article(props:ArticleProps){return <Surface {...props} className="ds-article"><article><header><h2 className="ds-heading"><Editable field="title" value={props.title}/></h2><WhenEditingOrPresent value={props.label}><p className="ds-label"><Editable field="label" value={props.label}/></p></WhenEditingOrPresent></header><Illustration {...props}/><Editable field="body" value={props.body} multiline images><div className="ds-article-body"><Markdown skipHtml components={{h1:({children})=><h2>{children}</h2>,h2:({children})=><h3>{children}</h3>,h3:({children})=><h4>{children}</h4>,h4:({children})=><h5>{children}</h5>,h5:({children})=><h6>{children}</h6>,h6:({children})=><h6>{children}</h6>,img:({src,alt})=>typeof src==='string'&&src?<Picture src={src} alt={alt||''}/>:null}}>{props.body}</Markdown></div></Editable></article></Surface>}
function ProductCard({item,index,featured,sectionHeading}:{
  item:Product;index:number;featured:boolean;sectionHeading:boolean;
}) {
  const editing = useContext(EditingContext);
  const titleId = useId();
  const Heading = sectionHeading ? 'h3' : 'h2';
  const field = `items.${index}`;
  const hasVisual = item.media !== 'none' && (item.media !== 'image' || item.image || editing);
  const checkout = checkoutUrl.safeParse(item.href);
  const href = checkout.success ? checkout.data : '';
  const hasPrice = item.price !== '' && productPrice.safeParse(item.price).success;
  const structured = !editing && !!href && hasPrice && Boolean(item.title.trim());
  const detailUrl = item.detailPage === 'home' ? '/' : item.detailPage && `/${item.detailPage}/`;
  const title = <Editable field={field+'.title'} value={item.title}/>;
  const label = <Editable field={field+'.checkoutLabel'} value={item.checkoutLabel.trim() || 'Buy now'}/>;
  const button = href && <a className="ds-cta ds-cta-solid ds-checkout" href={href} aria-describedby={titleId}
    itemProp={structured?'url':undefined}>{label}</a>;
  const price = hasPrice && new Intl.NumberFormat('en', {
    style:'currency', currency:item.currency, maximumFractionDigits:3,
  }).format(Number(item.price));

  return <article className={featured ? `ds-product ds-composition${hasVisual ? '' : ' no-media'}` : 'ds-product'}
    itemScope={structured||undefined} itemType={structured?'https://schema.org/Product':undefined}>
    {structured && item.media==='image' && item.image && <link itemProp="image" href={item.image}/>}
    <div className="ds-copy">
      <Heading id={titleId} className="ds-product-title" itemProp={structured?'name':undefined}>
        {detailUrl ? <a href={detailUrl}>{title}</a> : title}
      </Heading>
      {price && <p className="ds-product-price">{price}</p>}
      <WhenEditingOrPresent value={item.body}>
        <div itemProp={structured?'description':undefined}>
          <Editable field={field+'.body'} value={item.body} multiline><Text>{item.body}</Text></Editable>
        </div>
      </WhenEditingOrPresent>
      {structured ? <div itemProp="offers" itemScope itemType="https://schema.org/Offer">
        <meta itemProp="price" content={item.price}/>
        <meta itemProp="priceCurrency" content={item.currency}/>
        {button}
      </div> : button || (editing && <span className="ds-cta ds-cta-solid ds-checkout">{label}</span>)}
    </div>
    {hasVisual && <div className="ds-media"><Illustration {...item} field={field+'.image'}/></div>}
  </article>;
}

export function Products(props:ProductsProps) {
  const featured = props.variant === 'feature';
  return <Surface {...props} className={`ds-products products-${props.variant}`}>
    <WhenEditingOrPresent value={props.title || props.label}>
      <header className="ds-section-heading">
        <WhenEditingOrPresent value={props.title}>
          <h2 className="ds-heading"><Editable field="title" value={props.title}/></h2>
        </WhenEditingOrPresent>
        <WhenEditingOrPresent value={props.label}>
          <p className="ds-label"><Editable field="label" value={props.label}/></p>
        </WhenEditingOrPresent>
      </header>
    </WhenEditingOrPresent>
    <Illustration {...props}/>
    <div className="ds-product-list" style={{'--columns':Math.max(1,Math.min(props.items.length,3))} as CSSProperties}>
      {props.items.map((item,index)=><ProductCard key={index} item={item} index={index} featured={featured}
        sectionHeading={Boolean(props.title.trim())}/>)}
    </div>
  </Surface>;
}

export function CatalogSection(props:CatalogSectionProps){
  const catalog=useContext(CatalogContext);
  const editing=useContext(EditingContext);
  const collectionMode=props.variant==='collections';
  const collection=catalog?.collections.find(item=>item.slug===props.collection);
  const ready=catalog&&(collectionMode?catalog.collections.length>0:
    catalog.products.length>0&&(!props.collection||Boolean(collection)));
  if(!editing&&!ready)return null;
  return <Surface {...props} className="ds-store-collection">
    <header className="ds-section-heading">
      <h2 className="ds-heading"><Editable field="title" value={props.title}/></h2>
    </header>
    <Illustration {...props}/>
    {ready
      ? collectionMode?<CollectionTiles catalog={catalog}/>:<CatalogGrid catalog={catalog} collection={collection} heading="h3"/>
      : editing&&<p className="ds-label">{collectionMode?'Sync a Stripe catalog with collections.':'Choose a collection from a synced Stripe catalog.'}</p>}
  </Surface>;
}

function SectionIntro({title,body}:{title:string;body:string}) {
  return <header className="ds-section-heading">
    <h2 className="ds-heading"><Editable field="title" value={title}/></h2>
    <WhenEditingOrPresent value={body}><div className="ds-section-description">
      <Editable field="body" value={body} multiline><Text>{body}</Text></Editable>
    </div></WhenEditingOrPresent>
  </header>;
}

export function FormSection(props:FormSectionProps) {
  const editing=useContext(EditingContext);
  const preview=useContext(PreviewImagesContext);
  const viewOnly=Boolean(editing||preview);
  const emailOnly=props.variant==='newsletter';
  const endpoint=formEndpoint.safeParse(props.endpoint);
  const canSubmit=endpoint.success&&Boolean(endpoint.data);
  const label=props.submitLabel.trim()||(emailOnly?'Subscribe':'Send message');

  return <Surface {...props} className="ds-form-section">
    <SectionIntro {...props}/>
    <Illustration {...props}/>
    {(viewOnly||canSubmit)&&<form className="ds-form" action={viewOnly?undefined:endpoint.data} method="post"
      onSubmit={viewOnly?event=>event.preventDefault():undefined}>
      <fieldset disabled={viewOnly}>
        {!emailOnly&&<label>Name <input name="name" autoComplete="name" maxLength={160} required/></label>}
        <label>Email <input name="email" type="email" autoComplete="email" maxLength={254} required/></label>
        {!emailOnly&&<label>Message <textarea name="message" rows={4} maxLength={4000} required/></label>}
      </fieldset>
      {viewOnly?<span className="ds-cta ds-cta-solid"><Editable field="submitLabel" value={label}/></span>:
        <button className="ds-cta ds-cta-solid" type="submit">{label}</button>}
    </form>}
  </Surface>;
}

function OfferCell({row,cell=emptyOfferCell,index}:{row:OfferRow;cell?:Cell;index:number}) {
  const editing=useContext(EditingContext);
  const field=`items.${index}.cells.${row.id}`;
  if(row.type==='pricing')return <WhenEditingOrPresent value={cell.value||cell.period}>
    <div className="ds-offer-price">
      <Editable field={field+'.value'} value={cell.value}/>
      <WhenEditingOrPresent value={cell.period}><small><Editable field={field+'.period'} value={cell.period}/></small></WhenEditingOrPresent>
    </div>
  </WhenEditingOrPresent>;
  if(row.type==='button'){
    const label=<Editable field={field+'.value'} value={cell.value}/>;
    if(cell.href&&cell.value.trim())return <a className="ds-cta ds-cta-solid" href={cell.href}>{label}</a>;
    return editing?<span className="ds-cta ds-cta-solid">{label}</span>:null;
  }
  return <WhenEditingOrPresent value={cell.value}>
    <Editable field={field+'.value'} value={cell.value} multiline><Text>{cell.value}</Text></Editable>
  </WhenEditingOrPresent>;
}

function hasOfferValue(row:OfferRow,cell?:Cell) {
  if(!cell)return false;
  if(row.type==='button')return Boolean(cell.value.trim()&&cell.href);
  if(row.type==='pricing')return Boolean(cell.value.trim()||cell.period.trim());
  return Boolean(cell.value.trim());
}

export function OffersSection(props:OffersSectionProps) {
  const editing=useContext(EditingContext);
  const insert=useContext(OfferRowsContext);
  const insertTableRow=(index:number)=>insert&&<tr className="offer-row-insert" role="presentation">
    <td colSpan={props.items.length+1} role="presentation">{insert(index)}</td>
  </tr>;
  return <Surface {...props} className="ds-offers">
    <SectionIntro {...props}/>
    <Illustration {...props}/>
    {!!props.items.length&&(props.variant==='comparison'?
        <div className="ds-offers-scroll" tabIndex={0} role="region" aria-label="Compare offers">
          <table className="ds-offers-table" role="table">
            <thead role="rowgroup"><tr role="row"><td role="cell"/>{props.items.map((item,index)=><th scope="col" role="columnheader" key={index} data-featured={item.featured||undefined}>
              <Editable field={`items.${index}.title`} value={item.title}/>
            </th>)}</tr></thead>
            <tbody role="rowgroup">{props.comparisonRows.map((row,rowIndex)=><Fragment key={row.id}>
              {insertTableRow(rowIndex)}
              <tr role="row">
                <th scope="row" role="rowheader"><Editable field={`comparisonRows.${rowIndex}.label`} value={row.label}/></th>
                {props.items.map((item,index)=><td role="cell" key={index}>
                  <OfferCell row={row} cell={item.cells[row.id]} index={index}/>
                </td>)}
              </tr>
            </Fragment>)}
            {insertTableRow(props.comparisonRows.length)}</tbody>
          </table>
        </div>:<ul className="ds-offer-cards" style={{'--columns':Math.max(1,props.items.length)} as CSSProperties}>
        {props.items.map((item,index)=><li key={index} data-featured={item.featured||undefined}>
          <h3><Editable field={`items.${index}.title`} value={item.title}/></h3>
          {props.comparisonRows.map((row,rowIndex)=>(editing||hasOfferValue(row,item.cells[row.id]))&&
            <Fragment key={row.id}>
              {insert?.(rowIndex,index)}
              <div className={`ds-offer-card-row is-${row.type}`}>
                {(editing||(row.label&&row.type!=='button'))&&<p className="ds-offer-row-label">
                  <Editable field={`comparisonRows.${rowIndex}.label`} value={row.label}/>
                </p>}
                <OfferCell row={row} cell={item.cells[row.id]} index={index}/>
              </div>
            </Fragment>
          )}
          {insert?.(props.comparisonRows.length,index)}
        </li>)}
      </ul>)}
  </Surface>;
}

export function TestimonialsSection(props:TestimonialsSectionProps) {
  return <Surface {...props} className="ds-testimonials">
    <SectionIntro {...props}/>
    <Illustration {...props}/>
    <ul className="ds-testimonial-list" style={{'--columns':Math.min(3,Math.max(1,props.items.length))} as CSSProperties}>
      {props.items.map((item,index)=><li key={index}><figure>
        <blockquote><Editable field={`items.${index}.quote`} value={item.quote} multiline><Text>{item.quote}</Text></Editable></blockquote>
        <WhenEditingOrPresent value={item.author||item.role||item.image}><figcaption>
          {item.image&&<Picture src={item.image} alt={item.alt} field={`items.${index}.image`}/>}
          <div>
            <WhenEditingOrPresent value={item.author}><p><Editable field={`items.${index}.author`} value={item.author}/></p></WhenEditingOrPresent>
            <WhenEditingOrPresent value={item.role}><small><Editable field={`items.${index}.role`} value={item.role}/></small></WhenEditingOrPresent>
          </div>
        </figcaption></WhenEditingOrPresent>
      </figure></li>)}
    </ul>
  </Surface>;
}

export const components={Article,Hero,Section,Photo,Cards,Links,Products,Catalog:CatalogSection,
  Form:FormSection,Offers:OffersSection,Testimonials:TestimonialsSection};
export function PageContent({data}:{data:PageData}){return <>{data.content.map(block=>{
 switch(block.type){case 'Article':return <Article key={block.props.id} {...block.props}/>;case 'Hero':return <Hero key={block.props.id} {...block.props}/>;case 'Section':return <Section key={block.props.id} {...block.props}/>;case 'Photo':return <Photo key={block.props.id} {...block.props}/>;case 'Cards':return <Cards key={block.props.id} {...block.props}/>;case 'Links':return <Links key={block.props.id} {...block.props}/>;case 'Products':return <Products key={block.props.id} {...block.props}/>;case 'Catalog':return <CatalogSection key={block.props.id} {...block.props}/>;case 'Form':return <FormSection key={block.props.id} {...block.props}/>;case 'Offers':return <OffersSection key={block.props.id} {...block.props}/>;case 'Testimonials':return <TestimonialsSection key={block.props.id} {...block.props}/>;}
})}</>}
export function PageFrame({
  children,designTheme='neutral',siteName='Your site',location='Independent website',theme='light',
  navigation=[{title:'Work',href:'/#work'},{title:'Elsewhere',href:'/#contact'}],headerTools,designSettings,storefront=false,
}:{
  children:ReactNode;designTheme?:DesignTheme;siteName?:string;location?:string;theme?:string;
  navigation?:{title:string;href:string}[];headerTools?:ReactNode;designSettings?:DesignSettings;storefront?:boolean;
}) {
  const menu=storefront&&!navigation.some(item=>
    item.href===shopPath||item.href==='/shop'||item.title.trim().toLowerCase()==='shop')
    ? [...navigation,{title:'Shop',href:shopPath}] : navigation;
  const navigationLinks = (editable:boolean) => menu.map((item,i)=><li key={i}>
    <a href={item.href}>{editable?<Editable field={`navigation.${i}.title`} value={item.title}/>:<InlineMarkdown>{item.title}</InlineMarkdown>}</a>
  </li>);
  const mobileMenu=menu.length>0&&<details className="ds-mobile-menu">
    <summary aria-label="Menu">
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14"/></svg>
    </summary>
    <nav aria-label="Main"><ul>{navigationLinks(true)}</ul></nav>
  </details>;
  const header=<header className="ds-header ds-container">
    <a href="/" className="ds-wordmark">{siteName}</a>
    {menu.length>0&&<nav className="ds-desktop-nav" aria-label="Main"><ul>{navigationLinks(true)}</ul></nav>}
    {storefront?<div className="ds-shop-header-actions">
      <div data-shop-control="cart" hidden/>
      {mobileMenu}
    </div>:mobileMenu}
  </header>;
  return <div className="paper" data-theme={theme} data-design={designTheme} data-custom-light={(designSettings?.palette?.paper?.light??designSettings?.light)?'':undefined}
    data-custom-dark={(designSettings?.palette?.paper?.dark??designSettings?.dark)?'':undefined} style={designVariables(designSettings,designTheme)}>
    <a className="ds-skip" href="#content">Skip to content</a>
    {headerTools?<div className="editable-header">{header}{headerTools}</div>:header}
    <main id="content">{children}</main>
    {storefront&&<CartDialog/>}
    <footer className="ds-footer ds-container">
      <div>
        <a className="ds-wordmark" href="/">{siteName}</a>
        <WhenEditingOrPresent value={location}><p className="ds-label"><Editable field="location" value={location}/></p></WhenEditingOrPresent>
      </div>
      {menu.length>0&&<nav aria-label="Site map"><p className="ds-footer-label">Site map</p><ul>{navigationLinks(false)}</ul></nav>}
      <a className="ds-back-top" href="#">Back to top</a>
    </footer>
  </div>;
}
