import {heroDefaults} from './presets';
import type {DesignTheme} from './design';
import type {HeroProps, PageData} from './schema';
import {newSection, photos, type SectionPresetId} from './library';

export const templateDescriptions: Record<DesignTheme, string> = {
  neutral: 'A quiet, practical canvas for an independent site.',
  paper90: 'Printed grain, strong type, and overlapping inks.',
  gazette: 'A reading desk with soft violet paper and room for a lead story.',
  aperture: 'A wide photograph beside a narrow column, followed by a contact sheet.',
  fieldwork: 'A split introduction, clear services, and space to get in touch.',
};

type Block = PageData['content'][number];
const link = (title: string, href: string) => ({title, href});
const action = (label: string, href: string) => ({label, href, variant: 'solid'} as const);
function block(preset: SectionPresetId, anchor = '', firstItemHref?: string) {
  const section = newSection(preset, preset);
  section.props.anchor = anchor;
  if(firstItemHref && section.type==='Cards' && section.props.items[0])section.props.items[0].href=firstItemHref;
  return section;
}

const templates: Record<DesignTheme, {
  title: string; location: string; hero: Partial<HeroProps>;
  sections: Block[]; navigation: {title: string; href: string}[];
}> = {
  neutral: {
    title: 'Alex Morgan', location: 'Independent designer in Lisbon',
    hero: {subtitle: 'Design and development for people doing things their own way.', media: 'none', actions: [action('See my work', '#work')]},
    sections: [block('projects', 'work'), block('intro'), block('contact', 'contact')],
    navigation: [link('Work', '#work'), link('Contact', '#contact')],
  },
  paper90: {
    title: 'Sam Rivera', location: 'Notes, projects and other things',
    hero: {subtitle: 'A small corner of the internet for the things I make and keep.'},
    sections: [block('statement'), block('projects', 'work'), block('quote'), block('contact', 'contact')],
    navigation: [link('Work', '#work'), link('Contact', '#contact')],
  },
  gazette: {
    title: 'The Common Hours', location: 'Essays by Lou Martin',
    hero: {variant: 'masthead', media: 'none', subtitle: 'A journal about places, work, and paying attention.'},
    sections: [block('featured', 'journal'), block('index', '', '#article'), block('article', 'article'), block('contact', 'contact')],
    navigation: [link('Journal', '#journal'), link('Latest essay', '#article'), link('Contact', '#contact')],
  },
  aperture: {
    title: 'Mara Vale', location: 'Photographer on the Atlantic coast',
    hero: {...photos.coast, variant: 'billboard', subtitle: 'Photographs of places and the people who pass through them.'},
    sections: [block('gallery', 'work'), block('featureReverse'), block('contact', 'contact')],
    navigation: [link('Photographs', '#work'), link('Contact', '#contact')],
  },
  fieldwork: {
    title: 'Fieldwork Studio', location: 'Independent design in Lisbon',
    hero: {...photos.studio, variant: 'split', tone: 'yellow', subtitle: 'Identity, publication and web design for people building something worthwhile.', actions: [action('Discuss a project', '#contact')]},
    sections: [block('services', 'services'), block('process', 'process'), block('questions'), block('contact', 'contact')],
    navigation: [link('Services', '#services'), link('Process', '#process'), link('Contact', '#contact')],
  },
};

export function templatePage(theme: DesignTheme, title = templates[theme].title): PageData {
  const template = templates[theme];
  return {
    root: {props: {
      designTheme: theme, title, siteName: title, description: template.hero.subtitle ?? '',
      location: template.location, navigation: structuredClone(template.navigation), theme: 'light', draft: true,
    }},
    content: [
      {type: 'Hero', props: {...heroDefaults, ...template.hero, id: 'hero', title}},
      ...structuredClone(template.sections),
    ],
  };
}
