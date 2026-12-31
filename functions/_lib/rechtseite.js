// Impressum und Datenschutz. Der gebaute Text (recht.js) liegt als fertige
// Seite im Export; gibt es im Stand eine eigene Fassung, setzt der Server sie
// beim Ausliefern ein. Die Seiten sind reines HTML in einem Kasten
// [data-recht] – React fasst dessen Inhalt nicht an.
import { bausteineHtml } from './bausteine.js';
import { RECHT } from './recht.js';

export const rechtHtml = (art, bausteine = RECHT[art].bausteine, o = {}) => `<h1 class="display-h">${RECHT[art].titel}</h1>${bausteineHtml(bausteine, o).replace(/<(\/?)h3\b/g, '<$1h2')}`;      // die Abschnitte sind hier die zweite Ebene
