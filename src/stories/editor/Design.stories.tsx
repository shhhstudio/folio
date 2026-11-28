import {useState} from 'react';
import {Inspector} from '../../editor/inspector';
import {DesignPanel} from '../../editor/design-panel';
import type {DesignLibrary,DesignTheme} from '../../design-system/design';
import {PageContent,PageFrame} from '../../design-system/components';
import {templatePage} from '../../design-system/templates';
import '../../editor/inline.css';

export default {title:'Editor/Design'};
export const System = {render:()=>{
  const [theme,setTheme]=useState<DesignTheme>('fieldwork'),[appearance,setAppearance]=useState<'light'|'dark'|'auto'>('light');
  const [designs,setDesigns]=useState<DesignLibrary>({}),[status,setStatus]=useState('');
  const data=templatePage(theme);
  return <div className="inline-editor" style={{'--inspector-top':'20px'} as React.CSSProperties}>
    <PageFrame {...data.root.props} theme={appearance} designSettings={designs[theme]}><PageContent data={data}/></PageFrame>
    <Inspector title={theme[0].toUpperCase()+theme.slice(1)} context="Design" className="design-panel">
      <DesignPanel theme={theme} appearance={appearance} settings={designs[theme]} showDemo={false} dirty={!!designs[theme]} saving={false} status={status}
        onTheme={setTheme} onAppearance={setAppearance} onSettings={settings=>{setDesigns({...designs,[theme]:settings});setStatus('')}}
        onSave={()=>setStatus('Design enregistré dans cet aperçu.')}/>
    </Inspector>
  </div>;
}};
