// Gemeinsam fuer functions/impressum.js und functions/datenschutz.js.
import { standLesen, gestaltungCss } from './gestaltung.js';
import { rechtHtml } from './rechtseite.js';

export const rechtsseite = art => async ({ request, env, next }) => {
  let stand = {};
  try { ({ stand } = await standLesen(env.DB)); } catch (err) { console.error('Stand nicht lesbar – Seite geht wie gebaut raus:', err); }
  const eigen = (stand.recht || {})[art], css = gestaltungCss({ werte: stand.werte || {} });
  if (!eigen && !css) return next();
  const kopf = new Headers(request.headers);
  for (const k of ['If-None-Match', 'If-Modified-Since']) kopf.delete(k);
  const roh = await next(new Request(request, { headers: kopf }));
  if (!(roh.headers.get('content-type') || '').includes('text/html')) return roh;
  let rw = new HTMLRewriter();
  if (css) rw = rw.on('head', { element(el) { el.append(`<style id="gestaltung">${css.replace(/<\/style/gi, '')}</style>`, { html: true }); } });
  if (eigen) rw = rw.on('[data-recht]', { element(el) { el.setInnerContent(rechtHtml(art, eigen.bausteine), { html: true }); } });
  const aus = rw.transform(roh), h = new Headers(aus.headers);
  h.delete('etag'); h.delete('last-modified'); h.set('Cache-Control', 'no-cache');
  return new Response(aus.body, { status: aus.status, headers: h });
};
