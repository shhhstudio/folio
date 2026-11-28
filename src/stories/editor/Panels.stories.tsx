import {Button, IconButton} from '@chakra-ui/react';
import {DeviceControl, type PreviewDevice} from '../../editor/device-control';
import {EditorMenu} from '../../editor/editor-menu';
import {PropertyInput} from '../../editor/property-field';
import {Inspector} from '../../editor/inspector';
import {PaletteSelect} from '../../editor/palette-select';
import {resolvePalette,type Tone} from '../../design-system/design';
import {useState} from 'react';
import {PropertyList} from '../../editor/property-list';
import '../../editor/inline.css';
import './editor-story.css';
export default {title:'Editor/Panneaux',tags:['autodocs']};
export const SectionEtLien={render:()=>{const [selected,setSelected]=useState<number|null>(null),[tone,setTone]=useState<Tone>('paper'),[items,setItems]=useState([{title:'Example project',href:'https://example.com'},{title:'Example note',href:'/archives/'}]);return <div className="editor-specimen"><Inspector title={selected===null?'Cartes':items[selected].title} context="Section" label="Propriétés" onBack={selected===null?undefined:()=>setSelected(null)}><div className="option-fields">{selected===null?<><PaletteSelect value={tone} palette={resolvePalette('paper90',{palette:{blue:{name:'Sapin',light:'#37624a'}}})} appearance="light" onChange={setTone}/><PropertyList label="Cartes" items={items} onChange={setItems} onSelect={setSelected} onAdd={()=>setItems([...items,{title:'Nouvelle carte',href:'/'}])}/></>:<PropertyInput label="Destination" value={items[selected].href} onChange={e=>setItems(items.map((item,i)=>i===selected?{...item,href:e.target.value}:item))}/>}</div></Inspector></div>}};
export const Barre = {render: () => {
  const [menu, setMenu] = useState<'pages' | 'sections' | null>(null);
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  return <div className="editor-specimen">
    <header className="edit-top">
      <div className="edit-tools">
        <IconButton size="sm" variant="ghost" aria-label="Voir le site">↗</IconButton>
        <EditorMenu label="Pages" open={menu === 'pages'} onOpenChange={open => setMenu(open ? 'pages' : null)}>
          <p style={{padding: 12}}>Gestion des pages</p>
        </EditorMenu>
        <EditorMenu label="Sections" open={menu === 'sections'} onOpenChange={open => setMenu(open ? 'sections' : null)}>
          <p>Ordre des sections</p>
        </EditorMenu>
      </div>
      <DeviceControl value={device} onChange={setDevice}/>
      <span className="edit-status">Enregistré</span>
      <div className="edit-actions"><Button size="sm" variant="ghost" disabled>Annuler</Button><Button size="sm">Enregistrer</Button></div>
    </header>
  </div>;
}};
export const Guide={render:()=> <div className="editor-specimen"><h1>Éditeur / Référence</h1><p>Cette rubrique documente l’interface d’édition. Les composants du site sont dans Fondations, Sections et Pages.</p><ul><li>Pages : sélection et création, états vide/erreur/attente.</li><li>Contrôles : selects, segments, listes, photos et insertion.</li><li>Panneaux : vue d’ensemble puis détail de la sélection.</li><li>Le texte visible s’édite sur la page ; les propriétés règlent les liens et la présentation.</li><li>Listes : glisser-déposer avec aperçu ombré, ou Alt + ↑/↓.</li></ul></div>};
