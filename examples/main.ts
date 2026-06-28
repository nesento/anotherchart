import { examples } from './examples';
import { renderGallery } from './gallery';

const app = document.querySelector<HTMLElement>('#app');
if (app) renderGallery(app, examples);
