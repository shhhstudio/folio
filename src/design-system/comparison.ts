import type {DesignTheme} from './design';
import {newSection,photos,sectionPresetIds} from './library';
import {heroDefaults} from './presets';
import {pageSchema} from './schema';

export function comparisonPage(theme:DesignTheme) {
  const sections=sectionPresetIds.map(preset=>newSection(preset,preset));
  for(const section of sections) {
    section.props.anchor=section.props.id;
    if(section.props.id==='intro')section.props.space='compact';
    if('label' in section.props && section.props.id!=='quote')section.props.label='';
    if(section.type==='Links')section.props.items=[
      {title:'Selected work',href:'#projects'},
      {title:'Field notes',href:'#article'},
      {title:'Contact',href:'#contact'},
    ];
  }
  return pageSchema.parse({
    root:{props:{
      designTheme:theme,siteName:'Out walking',title:'Out walking',
      description:'Photographs and notes from Lisbon and the Atlantic coast.',
      location:'Lisbon',theme:'light',draft:true,
      navigation:[{title:'Photographs',href:'#gallery'},{title:'Field notes',href:'#article'},{title:'Contact',href:'#contact'}],
    }},
    content:[
      {type:'Hero',props:{
        ...heroDefaults,...photos.coast,id:'hero',title:'Out walking',
        subtitle:'Photographs and notes from Lisbon and the Atlantic coast.',
        variant:'billboard',actions:[{label:'See the photographs',href:'#gallery',variant:'solid'}],
      }},
      ...sections,
    ],
  });
}
