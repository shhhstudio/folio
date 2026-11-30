import {useEditorLanguage} from './language';
import {cardVariants, catalogVariants, formVariants, heroVariants, layouts, offerVariants, photoVariants, productVariants,
  type PageData} from '../design-system/schema';
import {PropertyChoice} from './property-choice';
import {PropertySelect} from './property-select';

type Section = PageData['content'][number];
type DisplayField = 'variant' | 'layout';
const heroModeLabels = {standard:'Centré',masthead:'Éditorial',billboard:'Grande image',split:'En colonnes'};

export const sectionNames: Record<Section['type'], string> = {
  Hero: 'Hero',
  Section: 'Texte et visuel',
  Cards: 'Cartes',
  Photo: 'Photos',
  Links: 'Liens',
  Article: 'Article Markdown',
  Products: 'Produits',
  Catalog: 'Catalogue Stripe',
  Form: 'Formulaire',
  Offers: 'Offres et tarifs',
  Testimonials: 'Témoignages',
};

export function SectionDisplay({section, onChange}: {
  section: Section;
  onChange: (field: DisplayField, value: string) => void;
}) {
  const {t}=useEditorLanguage();
  const {type, props} = section;
  return <>
    {type === 'Hero' && <>
      <PropertySelect label={t("Composition du Hero")} value={props.variant}
        options={heroVariants.map(value=>({value,label:t(heroModeLabels[value])}))}
        onChange={value=>onChange('variant',value)}/>
      {props.variant==='split'&&props.media!=='none'&&
        <PropertyChoice label={t("Position du visuel")} value={props.layout==='reverse'?'reverse':'split'}
          values={['split','reverse']} onChange={value=>onChange('layout',value)}/>}
    </>}
    {type === 'Cards' &&
      <PropertySelect label={t("Mode d’affichage")} value={props.variant} values={cardVariants}
        onChange={value => onChange('variant', value)}/>}
    {type === 'Photo' &&
      <PropertyChoice label={t("Mode d’affichage")} value={props.variant} values={photoVariants}
        onChange={value => onChange('variant', value)}/>}
    {type === 'Form' &&
      <PropertyChoice label={t("Type de formulaire")} value={props.variant} values={formVariants}
        onChange={value => onChange('variant', value)}/>}
    {type === 'Offers' &&
      <PropertyChoice label={t("Mode d’affichage")} value={props.variant} values={offerVariants}
        onChange={value => onChange('variant', value)}/>}
    {type === 'Catalog' &&
      <PropertyChoice label={t("Afficher")} value={props.variant} values={catalogVariants}
        onChange={value => onChange('variant', value)}/>}
    {type === 'Products' &&
      <PropertyChoice label={t("Mode d’affichage")} value={props.variant} values={productVariants}
        onChange={value => onChange('variant', value)}/>}
    {type === 'Section' && props.media==='none' &&
      <PropertyChoice label={t("Alignement")} value={props.layout==='centered'?'centered':'left'} values={['centered','left']}
        onChange={value=>onChange('layout',value==='left'?'split':'centered')}/>}
    {((type === 'Section' && props.media!=='none') || (type === 'Products' && props.variant === 'feature')) &&
      <PropertyChoice label={t("Disposition")} value={props.layout} values={layouts}
        onChange={value => onChange('layout', value)}/>}
  </>;
}
