import {Button, IconButton} from '@chakra-ui/react';
import {PropertyInput} from './property-field';
import {useState} from 'react';
import {sectionCategories,sectionLibrary,sectionPresetIds,type SectionPresetId} from '../design-system/library';
import {templatePage} from '../design-system/templates';
import type {DesignSettings,DesignTheme} from '../design-system/design';
import {SectionPreview} from './section-preview';

export function InsertControl({index,open,onToggle}:{index:number;open:boolean;onToggle:()=>void}) {
  return <div className={'insert-boundary '+(open?'is-open':'')}>
    <IconButton size="xs" variant="outline" bg="bg.panel" rounded="full" className="insert-trigger" aria-label={'Ajouter une section à la position '+(index+1)} aria-expanded={open} onClick={onToggle}>+</IconButton>
  </div>;
}

export function SectionPicker({onInsert,theme,appearance,settings}:{
  onInsert:(preset:SectionPresetId)=>void;theme:DesignTheme;appearance:string;settings?:DesignSettings;
}) {
  const [category,setCategory]=useState<string>('All');
  const [search,setSearch]=useState('');
  const query=search.trim().toLowerCase();
  const results=sectionPresetIds.filter(id=>{
    const item=sectionLibrary[id];
    return (category==='All'||item.category===category) &&
      (item.name+' '+id+' '+item.category+(id==='gallery'?' galerie':item.category==='Shop'?' boutique produit paiement stripe mollie paypal':'')).toLowerCase().includes(query);
  });
  const root=templatePage(theme).root;
  return <div className="section-library">
    <PropertyInput label="Rechercher une section" type="search" placeholder="Photo, article, services…" value={search} onChange={e=>setSearch(e.target.value)}/>
    <div className="library-filters" role="group" aria-label="Catégories de sections">
      {['All',...sectionCategories].map(name=><Button size="xs" variant={name===category?'subtle':'ghost'} key={name} type="button" aria-pressed={name===category}
        onClick={()=>setCategory(name)}>{({All:'Toutes',Text:'Textes',Images:'Images',Collections:'Collections',Contact:'Contact',Shop:'Boutique'}[name]??name)}</Button>)}
    </div>
    {results.length===0 && <p className="library-empty" role="status">Aucune section trouvée.</p>}
    <div className="library-grid">
      {results.map(id=>{
        const {name,block}=sectionLibrary[id];
        return <div className="library-item" key={id}>
          <SectionPreview data={{root,content:[block]}} theme={theme} appearance={appearance} settings={settings}/>
          <Button size="sm" variant="ghost" type="button" className="library-select" onClick={()=>onInsert(id)}>
            <span>{name}</span><span aria-hidden="true">+</span>
          </Button>
        </div>;
      })}
    </div>
  </div>;
}
