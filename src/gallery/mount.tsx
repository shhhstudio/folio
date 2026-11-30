import {createRoot} from 'react-dom/client';
import {PhotoCarousel} from './photo-carousel';

for(const gallery of document.querySelectorAll<HTMLElement>('[data-photo-gallery]')) {
  const photos=Array.from(gallery.querySelectorAll<HTMLAnchorElement>('[data-photo-open]'),link=>({
    image:link.getAttribute('href')??'',
    alt:link.querySelector('img')?.alt??'',
    caption:link.dataset.caption??'',
  }));
  if(photos.length)createRoot(gallery).render(<PhotoCarousel photos={photos}/>);
}
