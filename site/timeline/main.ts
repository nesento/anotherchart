import { renderHeader } from '../shared/nav';
import { examples } from '../../examples/examples';
import { renderGallery } from '../../examples/gallery';

renderHeader(['AnotherChart', 'TimelineChart']);

const app = document.querySelector<HTMLElement>('#app');
if (app) renderGallery(app, examples);
