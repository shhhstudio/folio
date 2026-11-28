import {EditorProvider} from '../src/editor/editor-provider';
import type {Preview} from '@storybook/react-vite';
import '../src/design-system/styles.css';
import '../themes/neutral.css';
import '../themes/templates.css';
import {designThemes} from '../src/design-system/design';
import '../src/editor/design-panel.css';
const preview:Preview={parameters:{layout:'fullscreen',a11y:{test:'error'},controls:{expanded:true}},globalTypes:{theme:{toolbar:{icon:'circlehollow',items:['light','dark','auto']}},designTheme:{toolbar:{icon:'paintbrush',items:[...designThemes]}}},initialGlobals:{theme:'light',designTheme:'neutral'},decorators:[(Story,context)=>context.title.startsWith('Editor/')?<EditorProvider appearance={context.globals.theme}><Story/></EditorProvider>:context.title.startsWith('Themes/')?<Story/>:<div className="paper" data-theme={context.globals.theme} data-design={context.globals.designTheme}><Story/></div>]};
export default preview;
