import {useEditorLanguage} from './language';
import {Button, IconButton} from '@chakra-ui/react';
import {PropertyInput} from './property-field';
import {useState, type ReactNode} from 'react';
import {newSection,sectionCategories,sectionLibrary,sectionPresetIds,type SectionPresetId} from '../design-system/library';
import {templatePage} from '../design-system/templates';
import type {DesignSettings,DesignTheme} from '../design-system/design';
import {Inspector} from './inspector';
import {SectionDisplay, sectionNames} from './section-display';
import {SectionPreview} from './section-preview';

export function InsertBoundary({label,onClick,open,className=''}:{
  label:string;onClick:()=>void;open?:boolean;className?:string;
}) {
  return <div className={`insert-boundary ${open?'is-open':''} ${className}`}>
    <IconButton size="xs" variant="outline" rounded="full" className="insert-trigger" aria-label={label}
      aria-expanded={open} onClick={onClick}>+</IconButton>
  </div>;
}
export function InsertControl({index,open,onToggle}:{index:number;open:boolean;onToggle:()=>void}) {
  const {t}=useEditorLanguage();
  return <InsertBoundary label={t('Ajouter une section à la position {position}',{position:index+1})}
    open={open} onClick={onToggle}/>;
}

type InsertableSection = ReturnType<typeof newSection>;

const pickerPresets: SectionPresetId[] = ['feature', 'projects',
  ...sectionPresetIds.filter(id => id !== 'feature' && id !== 'projects')];
const keywords: Partial<Record<SectionPresetId, string>> = {
  intro: 'introduction texte', feature: 'photo image texte', featureReverse: 'photo image texte',
  statement: 'déclaration', quote: 'citation', article: 'markdown',
  photoGallery: 'galerie carrousel swipe photos',
  gallery: 'galerie photos images', projects: 'projets grille cartes collection',
  featured: 'à la une', index: 'liste écrits', experience: 'liste expérience', services: 'grille services',
  process: 'étapes parcours', questions: 'questions réponses faq', contact: 'invitation', links: 'liens',
  catalogCollections: 'collections catégories boutique', contactForm: 'formulaire message',
  newsletter: 'formulaire inscription email', offers: 'prix offres tarifs comparatif', testimonials: 'témoignages avis citations',
};
const categoryNames = {All:'Toutes',Text:'Textes',Images:'Images',Collections:'Collections',Contact:'Contact',Shop:'Boutique'};

export function SectionPicker({onInsert,onClose,dock,position,theme,appearance,settings}:{
  onInsert:(section:InsertableSection)=>void;onClose:()=>void;dock?:ReactNode;position:string;
  theme:DesignTheme;appearance:string;settings?:DesignSettings;
}) {
  const {t}=useEditorLanguage();
  const [category,setCategory]=useState<string>('All');
  const [search,setSearch]=useState('');
  const [draft,setDraft]=useState<InsertableSection|null>(null);
  const query=search.trim().toLowerCase();
  const results=new Map<InsertableSection['type'],SectionPresetId>();
  for (const id of pickerPresets) {
    const {name,category:group,block:{type}}=sectionLibrary[id];
    const terms=[name,id,group,sectionNames[type],t(sectionNames[type]),keywords[id],group==='Shop'?'boutique paiement stripe mollie paypal':''];
    if ((category==='All'||category===group) && !results.has(type) && terms.join(' ').toLowerCase().includes(query)) {
      results.set(type,id);
    }
  }
  const root=templatePage(theme).root;
  const preview=(section:InsertableSection,zoomedOut=false)=><SectionPreview data={{root,content:[section]}}
    theme={theme} appearance={appearance} settings={settings} zoomedOut={zoomedOut}/>;
  return (
    <Inspector key={draft?'display':'library'} title={draft?t(sectionNames[draft.type]):t("Ajouter une section")}
      context={draft?t("Ajouter une section"):undefined} onBack={draft?()=>setDraft(null):undefined}
      className="library-panel" dock={dock} closeLabel={t("Fermer l’ajout de section")} onClose={onClose} focusClose>
      {draft ? (
        <div className="option-fields">
          <SectionDisplay section={draft} onChange={(field,value)=>setDraft(current=>{
            if (!current) return current;
            const next=structuredClone(current);
            Object.assign(next.props,{[field]:value});
            return next;
          })}/>
          {preview(draft,true)}
          <Button size="sm" justifySelf="start" type="button" onClick={()=>onInsert(draft)}>{t("Ajouter la section")}</Button>
        </div>
      ) : (
        <div className="option-fields">
          <small>{position}</small>
          <div className="section-library">
            <PropertyInput label={t("Rechercher une section")} type="search" placeholder={t("Photo, article, services…")}
              value={search} onChange={e=>setSearch(e.target.value)}/>
            <div className="library-filters" role="group" aria-label={t("Catégories de sections")}>
              {(['All',...sectionCategories] as const).map(name=>(
                <Button size="xs" variant={name===category?'subtle':'ghost'} key={name} type="button"
                  aria-pressed={name===category} onClick={()=>setCategory(name)}>{t(categoryNames[name])}</Button>
              ))}
            </div>
            {results.size===0 && <p className="library-empty" role="status">{t("Aucune section trouvée.")}</p>}
            <div className="library-grid">
              {[...results].map(([type,id])=>{
                const {block}=sectionLibrary[id];
                const hasModes='variant' in block.props;
                return <div className="library-item" key={type}>
                  {preview(block)}
                  <Button size="sm" variant="ghost" type="button" className="library-select" onClick={()=>{
                    const section=newSection(id,'');
                    if (hasModes) setDraft(section);
                    else onInsert(section);
                  }}>
                    <span>{t(sectionNames[type])}</span><span aria-hidden="true">{hasModes?'›':'+'}</span>
                  </Button>
                </div>;
              })}
            </div>
          </div>
        </div>
      )}
    </Inspector>
  );
}
