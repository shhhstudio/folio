import {Picture} from '../design-system/components';
import {Editable,type GalleryEntry} from '../design-system/editable';
import {PhotoCarousel} from '../gallery/photo-carousel';
import {useEditorLanguage} from './language';

export function GalleryPreview({entries,photoField,onNavigate}:{
  entries:GalleryEntry[];
  photoField:string|null;
  onNavigate:(field:string)=>void;
}) {
  const {t}=useEditorLanguage();
  const position=entries.findIndex(({field})=>field+'image'===photoField);

  return <PhotoCarousel photos={entries.map(({entry})=>entry)}
    labels={{
      choose:t('Parcourir les photos'),
      previous:t('Photo précédente'),
      next:t('Photo suivante'),
      viewer:t('Visionneuse de photos'),
      close:t('Fermer la visionneuse'),
      goTo:(number,total)=>t('Aller à la photo {number} sur {total}',{number,total}),
      status:(number,total)=>t('Photo {number} sur {total}',{number,total}),
      enlarge:(alt,number)=>alt?t('Agrandir {name}',{name:alt}):t('Agrandir la photo {number}',{number}),
    }}
    editing={{
      selected:position>=0?position:undefined,
      onNavigate:index=>{if(position>=0&&entries[index])onNavigate(entries[index].field+'image');},
      photo:(index,active)=>{
        const {entry,field}=entries[index];
        return <Picture src={entry.image} alt={entry.alt} field={field+'image'}
          tabIndex={active?0:-1} draggable={false}/>;
      },
      caption:index=>{
        const {entry,field}=entries[index];
        return <Editable key={field} field={field+'caption'} value={entry.caption}/>;
      },
    }}/>
}
