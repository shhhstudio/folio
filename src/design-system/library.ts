import {articleDefaults, cardsDefaults, catalogDefaults, formDefaults, linksDefaults, offersDefaults, photoDefaults,
  productDefaults, productsDefaults, sectionDefaults, testimonialsDefaults} from './presets';
import type {PageData} from './schema';

export const photos = {
  coast: {media: 'image', image: '/folio-assets/starter/coast.webp', alt: 'Waves meet a rocky Atlantic shore'},
  city: {media: 'image', image: '/folio-assets/starter/city.webp', alt: 'Sunlight on a Lisbon street lined with terracotta rooftops'},
  studio: {media: 'image', image: '/folio-assets/starter/studio.webp', alt: 'Hands arranging paper studies on a studio table'},
} as const;
const item = (title: string, body: string, visual = {media: 'none', image: '', alt: ''} as {
  media: 'none'|'image'; image: string; alt: string;
}, href = '') => ({title, body, href, ...visual});
const mail = {label: 'Send an email', href: 'mailto:hello@example.com', variant: 'solid'} as const;

export const shopPageTemplates = {
  product: 'Fiche produit',
  shop: 'Boutique',
} as const;
export type ShopPageTemplate = keyof typeof shopPageTemplates;

export const sectionCategories = ['Text', 'Images', 'Collections', 'Contact', 'Shop'] as const;
type Category = typeof sectionCategories[number];
type Block = Exclude<PageData['content'][number], {type: 'Hero'}>;
type SectionPreset = {name: string; category: Category; block: Block};

function textBlock(props: Partial<typeof sectionDefaults>): Block {
  return {type: 'Section', props: {...sectionDefaults, id: '', media: 'none', label: '', ...props}};
}
function cardsBlock(props: Partial<typeof cardsDefaults>): Block {
  return {type: 'Cards', props: {...cardsDefaults, id: '', tone: 'paper', label: '', ...props}};
}

export const sectionLibrary = {
  intro: {name: 'Introduction', category: 'Text', block: textBlock({
    label: 'About', title: 'Here’s what I’m working on.', width: 'reading',
    body: 'I’m interested in the small decisions that make good work possible. This is where I keep track of them.',
  })},
  feature: {name: 'Image beside text', category: 'Images', block: textBlock({
    ...photos.studio, layout: 'split', label: 'In the studio', title: 'Work in progress',
    body: 'An afternoon of experiments with shape, paper, and light.',
  })},
  featureReverse: {name: 'Image on the left', category: 'Images', block: textBlock({
    ...photos.city, layout: 'reverse', label: 'A closer look', title: 'The long way home',
    body: 'I took the tram to the end of the line. Walking back turned out to be the better part of the trip.',
  })},
  statement: {name: 'Statement', category: 'Text', block: textBlock({
    variant: 'statement', title: 'Pay attention to the ordinary.', tone: 'yellow', body: '',
  })},
  quote: {name: 'Pull quote', category: 'Text', block: textBlock({
    variant: 'quote', title: 'A useful question is worth keeping open.', label: 'From the notebook', body: '', tone: 'salmon',
  })},
  article: {name: 'Markdown article', category: 'Text', block: {type: 'Article', props: {
    ...articleDefaults, id: '', label: 'Field note', title: 'The pleasure of starting over',
    body: 'There’s a point in a project where the first idea has done its job. It got you moving. Letting it go can be the most interesting part.\n\n## Make something small\n\nA sketch or a single page can make the next decision much easier.\n\n![Sun falling across a Lisbon street](/folio-assets/starter/city.webp)\n\nCome back the next morning and see what still feels right.',
  }}},
  photo: {name: 'Single photograph', category: 'Images', block: {type: 'Photo', props: {
    ...photoDefaults, ...photos.coast, id: '', caption: 'Atlantic coast, early morning',
  }}},
  photoGallery: {name: 'Swipeable photo gallery', category: 'Images', block: {type: 'Photo', props: {
    ...photoDefaults, ...photos.coast, id: '', variant: 'gallery', caption: 'Atlantic coast, early morning',
    photos: [
      {image: photos.city.image, alt: photos.city.alt, caption: 'On foot in Lisbon'},
      {image: photos.studio.image, alt: photos.studio.alt, caption: 'Afternoon at the studio'},
    ],
  }}},
  gallery: {name: 'Photo collection', category: 'Images', block: cardsBlock({
    variant: 'gallery', title: 'Along the coast', label: 'Photographs', space: 'normal',
    items: [item('Atlantic morning', '', photos.coast), item('The way home', '', photos.city), item('Window light', '', photos.studio)],
  })},
  projects: {name: 'Project grid', category: 'Collections', block: cardsBlock({
    title: 'Selected work', items: [
      item('The coastline series', 'A study in changing light.', photos.coast),
      item('An afternoon in the studio', 'Paper, ink and a useful constraint.', photos.studio),
      item('On foot', 'A walk across Lisbon.', photos.city),
    ],
  })},
  featured: {name: 'Featured story', category: 'Collections', block: cardsBlock({
    variant: 'feature', title: 'From the journal', label: 'Selected writing', items: [
      item('A city best explored on foot', 'About getting lost close to home.', photos.city),
      item('At the water’s edge', 'On the things we notice when we slow down.', photos.coast),
      item('The print table', 'A morning spent making something by hand.', photos.studio),
    ],
  })},
  index: {name: 'Writing index', category: 'Collections', block: cardsBlock({
    variant: 'list', title: 'Recent notes', items: [
      item('The pleasure of starting over', 'April 2026'),
      item('A quiet afternoon', 'March 2026'),
      item('What I keep on my desk', 'February 2026'),
    ],
  })},
  experience: {name: 'Experience', category: 'Collections', block: cardsBlock({
    variant: 'list', title: 'A few chapters', label: 'Experience', items: [
      item('Independent practice', '2022–present · Design and development'),
      item('Design team', '2018–2022 · Product design'),
      item('First studio', '2013–2018 · Web design and development'),
    ],
  })},
  services: {name: 'Services', category: 'Collections', block: cardsBlock({
    title: 'How I can help', variant: 'grid', items: [
      item('Direction', 'Find the story and turn it into a brief everyone can use.'),
      item('Design', 'Build a visual identity and a system that can grow with you.'),
      item('Web', 'Make a fast, accessible site you’ll be happy to look after.'),
    ],
  })},
  process: {name: 'Process', category: 'Collections', block: cardsBlock({
    variant: 'steps', title: 'How we’ll work', items: [
      item('Listen', 'We start with a conversation about what needs to change.'),
      item('Try', 'We make a small version and see how it feels in use.'),
      item('Refine', 'We take what works and give it the attention it deserves.'),
    ],
  })},
  questions: {name: 'Questions & answers', category: 'Contact', block: cardsBlock({
    variant: 'accordion', title: 'Before we start', width: 'reading', items: [
      item('What kinds of projects do you take on?', 'I work with small teams on identities, publications, and websites.'),
      item('Where are you based?', 'Lisbon, with time for projects across Europe.'),
      item('How do we start?', 'Send a few lines about who you are and what you’d like to make.'),
    ],
  })},
  contact: {name: 'Contact invitation', category: 'Contact', block: textBlock({
    variant: 'cta', tone: 'blue', title: 'Tell me what you have in mind.', body: 'A few lines are enough to start.',
    actions: [mail],
  })},
  links: {name: 'Links', category: 'Contact', block: {type: 'Links', props: {
    ...linksDefaults, id: '', media: 'none', tone: 'paper', label: '', title: 'Find me elsewhere',
    items: [{title: 'Email', href: 'mailto:hello@example.com'}, {title: 'Home', href: '/'}],
  }}},
  catalog: {name: 'Stripe collection', category: 'Shop', block: {type: 'Catalog', props: {...catalogDefaults,id:''}}},
  catalogCollections: {name: 'Stripe collection covers', category: 'Shop', block: {type: 'Catalog', props: {
    ...catalogDefaults,id:'',variant:'collections',title:'Explore the collections',
  }}},
  contactForm: {name: 'Contact form', category: 'Contact', block: {type: 'Form', props: {...formDefaults,id:''}}},
  newsletter: {name: 'Newsletter signup', category: 'Contact', block: {type: 'Form', props: {
    ...formDefaults,id:'',variant:'newsletter',title:'Studio notes by email',
    body:'A short note when there is something new to share.',
  }}},
  offers: {name: 'Offers and pricing', category: 'Collections', block: {type: 'Offers', props: {...offersDefaults,id:''}}},
  testimonials: {name: 'Testimonials', category: 'Collections', block: {type: 'Testimonials', props: {...testimonialsDefaults,id:''}}},
  product: {name: 'Featured product', category: 'Shop', block: {type: 'Products', props: {
    ...productsDefaults, id: '', items: [{
      ...productDefaults, ...photos.coast, title: 'Atlantic morning',
      body: 'An A3 print on matte paper, from the Atlantic coast series.',
      price: '35',
    }],
  }}},
  shop: {name: 'Product grid', category: 'Shop', block: {type: 'Products', props: {
    ...productsDefaults, id: '', variant: 'grid', layout: 'centered', title: 'Print shop',
    items: [
      {...productDefaults, ...photos.coast, title: 'Atlantic morning', price: '35', body: 'An A3 print on matte paper.'},
      {...productDefaults, ...photos.city, title: 'The way home', price: '28', body: 'An A4 print from Lisbon.'},
      {...productDefaults, ...photos.studio, title: 'Window light', price: '28', body: 'An A4 print from the studio.'},
    ],
  }}},
} satisfies Record<string, SectionPreset>;
export type SectionPresetId = keyof typeof sectionLibrary;
export const sectionPresetIds = Object.keys(sectionLibrary) as SectionPresetId[];

export function newSection(id: SectionPresetId, sectionId: string): Block {
  const block: Block = structuredClone(sectionLibrary[id].block);
  block.props.id = sectionId;
  return block;
}

const sampleImages=new Set([...Object.values(photos).map(({image})=>image),'/media/example.svg']);
export const isSampleMedia = (url:string) => sampleImages.has(url);

export function withoutSampleMedia<T extends PageData['content'][number]>(section:T):T {
  const block=structuredClone(section);
  const clear=(entry:{image:string;alt:string})=>{
    if(isSampleMedia(entry.image)){entry.image='';entry.alt='';}
  };
  clear(block.props);
  if('photos' in block.props)block.props.photos=block.props.photos.filter(photo=>!isSampleMedia(photo.image));
  if('items' in block.props)for(const item of block.props.items)if('image' in item)clear(item);
  if(block.type==='Article'){
    block.props.body=block.props.body.replace(
      /!\[[^\n\]]*\]\((\/(?:folio-assets\/starter\/[^)]+|media\/example\.svg))\)\n*/g,
      (source,url:string)=>isSampleMedia(url)?'':source,
    );
  }
  return block;
}
