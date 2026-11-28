import type {Meta, StoryObj} from '@storybook/react-vite';
import {PageFrame,PageContent} from '../design-system/components';
import {designThemes,type DesignSettings,type DesignTheme} from '../design-system/design';
import {comparisonPage} from '../design-system/comparison';
import {templatePage} from '../design-system/templates';

function Template({designTheme,theme,library=false,designSettings}:{
  designTheme:DesignTheme;theme:'light'|'dark'|'auto';library?:boolean;designSettings?:DesignSettings;
}) {
  const data=library?comparisonPage(designTheme):templatePage(designTheme);
  return <PageFrame {...data.root.props} theme={theme} designSettings={designSettings}><PageContent data={data}/></PageFrame>;
}
const meta = {
  title:'Themes/Templates',
  component:Template,
  args:{designTheme:'neutral',theme:'light'},
  argTypes:{designTheme:{control:'select',options:designThemes},theme:{control:'inline-radio',options:['light','dark','auto']}},
} satisfies Meta<typeof Template>;
export default meta;
type Story=StoryObj<typeof meta>;
export const Neutral:Story={};
export const Paper90:Story={args:{designTheme:'paper90'}};
export const Gazette:Story={args:{designTheme:'gazette'}};
export const Aperture:Story={args:{designTheme:'aperture'}};
export const Fieldwork:Story={args:{designTheme:'fieldwork'}};
export const Library:Story={args:{library:true}};
