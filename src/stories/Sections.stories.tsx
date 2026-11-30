import type {Meta,StoryObj} from '@storybook/react-vite';
import {Section,Hero,Photo,Cards,Links,Article} from '../design-system/components';
import {sectionDefaults,heroDefaults,photoDefaults,cardsDefaults,linksDefaults,articleDefaults} from '../design-system/presets';
import {sectionLibrary} from '../design-system/library';
import {photoEntries} from '../design-system/schema';
import {PhotoCarousel} from '../gallery/photo-carousel';
const meta={title:'Sections/Compose',component:Section,tags:['autodocs'],args:sectionDefaults,argTypes:{tone:{control:'select',options:['paper','blue','salmon','yellow','indigo','orange']},media:{control:'select',options:['none','scribble','discs','image']},layout:{control:'select',options:['centered','split','reverse']}}} satisfies Meta<typeof Section>;
export default meta;type Story=StoryObj<typeof meta>;
export const TextAndShape:Story={};
export const Photograph:Story={args:{media:'image',image:'/media/example.svg',alt:'An abstract landscape',layout:'split'}};
export const JustText:Story={args:{media:'none'}};
export const PhotoGallery={render:()=> <div className="ds-photo ds-photo-gallery" role="group" aria-label="Photo gallery">
  <PhotoCarousel photos={photoEntries(sectionLibrary.photoGallery.block.props)}/>
</div>};
export const EverySection={render:()=><><Hero {...heroDefaults}/><Section {...sectionDefaults}/><Photo {...photoDefaults}/><Cards {...cardsDefaults}/><Links {...linksDefaults}/><Article {...articleDefaults}/></>};
