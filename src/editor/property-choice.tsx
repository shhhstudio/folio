import {Stack, SegmentGroup, Text} from '@chakra-ui/react';
import {useEditorLanguage} from './language';
import {useId} from 'react';

const labels:Record<string,string>={feature:'À la une',grid:'Grille',single:'Photo seule',gallery:'Galerie',centered:'Centrée',split:'Texte / visuel',reverse:'Visuel / texte',compact:'Serré',normal:'Normal',airy:'Aéré',wide:'Large',reading:'Lecture',none:'Aucun',discs:'Disques',scribble:'Trait',image:'Photo',light:'Clair',dark:'Sombre',auto:'Système',solid:'Bouton plein',link:'Lien discret'};
Object.assign(labels,{contact:'Contact',newsletter:'Newsletter',cards:'Cartes',comparison:'Comparatif',
  products:'Produits',collections:'Collections',standard:'Texte',quote:'Citation',left:'À gauche',
  pricing:'Tarification',text:'Texte',button:'Bouton'});

export function PropertyChoice({label, value, values, onChange}: {
  label: string;
  value: string;
  values: readonly string[];
  onChange: (value: string) => void;
}) {
  const {t}=useEditorLanguage();
  const id = useId();
  return <Stack gap="1.5" minW="0">
    <Text id={id} textStyle="sm" fontWeight="medium">{label}</Text>
    <SegmentGroup.Root aria-labelledby={id} value={value} onValueChange={({value}) => value && onChange(value)}
      size="sm" w="full" minW="0" p="0.5">
      <SegmentGroup.Indicator/>
      {values.map(v => <SegmentGroup.Item key={v} value={v} flex="1" minW="0" px="1" title={t(labels[v] ?? v)}>
        <SegmentGroup.ItemText display="inline-flex" alignItems="center" justifyContent="center" gap="1"
          whiteSpace="nowrap" fontSize="xs" minW="0">
          {['centered','split','reverse'].includes(v)&&<svg width="20" height="16" viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      {v==='centered'?<><path d="M5 4h14M7 8h10"/><rect x="6" y="12" width="12" height="5" rx="1"/></>:
       <><rect x={v==='split'?14:2} y="3" width="8" height="14" rx="1"/><path d={v==='split'?'M2 5h8M2 9h6M2 13h8':'M14 5h8M14 9h6M14 13h8'}/></>}
     </svg>}
          <span>{t(labels[v] ?? v)}</span>
        </SegmentGroup.ItemText>
        <SegmentGroup.ItemHiddenInput/>
      </SegmentGroup.Item>)}
    </SegmentGroup.Root>
  </Stack>;
}
