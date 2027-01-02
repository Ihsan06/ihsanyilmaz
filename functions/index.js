// GET / – die Startseite, mit dem, was im Adminbereich unter „Website“
// geaendert wurde.
//
// Die Seite selbst ist statisch (Next-Export). Hier kommen dazu:
//   - ein <style> mit Farben, Groessen, Abstaenden (gestaltungCss)
//   - window.__AIY mit dem Stand – React beginnt damit und rendert dasselbe
//   - dieselben Texte und Bilder direkt im HTML, damit nichts nachspringt und
//     Suchmaschinen wie KI-Dienste den aktuellen Wortlaut lesen
//   - ausgeblendete Abschnitte fallen ganz weg, selbst gebaute kommen dazu
//   - mit auf den Weg geht nur, was gerade gilt (oeffentlich)
//
// Ist nichts geaendert oder die Datenbank nicht erreichbar, geht die Seite
// genau so raus, wie sie gebaut ist. Nur „/“ laeuft hier durch – Bilder, CSS
// und alle anderen Seiten kosten keinen Funktionsaufruf.
import { standLesen, gestaltungCss, istLeer, oeffentlich, heuteBerlin, flach } from './_lib/gestaltung.js';
import { eigenerInnen, eigenerKlasse, esc } from './_lib/bausteine.js';
import { datenVon, istDaten, kartenBild, linkTeile, mitMarken, textHtml } from './_lib/oeffentlich.js';
import { fakten } from './_lib/fakten.js';
import { seitenLinks } from './_lib/gestaltungseiten.js';
import { TEXTE } from '../src/lib/texte.ts';

// Dieselben Klassen wie in components/Header.tsx
const MENUE_KLASSE = 'text-sm font-semibold text-[var(--fg)] hover:text-[var(--accent)] transition-colors';
const sicher = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');

export async function onRequestGet({ request, env, next }) {
  let gespeichert = {}, seiten = [];
  try {
    [{ stand: gespeichert }, seiten] = await Promise.all([standLesen(env.DB), seitenLinks(env.DB)]);
  } catch (err) {
    console.error('Gestaltung nicht lesbar – Seite geht wie gebaut raus:', err);
  }
  const imGestalter = new URL(request.url).searchParams.has('gestalten');
  const { stand, aktion } = oeffentlich(gespeichert, heuteBerlin());
  if ((istLeer(stand) && !seiten.length) || imGestalter) return next();

  // Ohne die Bedingungen des Browsers fragen: ein 304 bezoege sich auf die
  // gebaute Seite, nicht auf die geaenderte.
  const kopf = new Headers(request.headers);
  for (const k of ['If-None-Match', 'If-Modified-Since']) kopf.delete(k);
  const roh = await next(new Request(request, { headers: kopf }));
  if (!(roh.headers.get('content-type') || '').includes('text/html')) return roh;

  const css = gestaltungCss(stand);
  const eigene = (stand.texte && stand.texte.de) || {}, basis = flach(TEXTE.de);
  const daten = datenVon(TEXTE.de, stand), datenNeu = Object.keys(eigene).some(istDaten), links = stand.links || {};
  const weg = new Set((stand.abschnitte && stand.abschnitte.aus) || []);

  let rw = new HTMLRewriter()
    .on('head', {
      element(el) {
        if (css) el.append(`<style id="gestaltung">${css.replace(/<\/style/gi, '')}</style>`, { html: true });
        el.append(`<script>window.__AIY=${sicher({ stand, seiten, aktion })}</script>`, { html: true });
      },
    })
    .on('[data-t]', {
      element(el) {
        const k = el.getAttribute('data-t');
        // Nur Stellen, die wirklich ein Text sind – Karten tragen auch ein data-t.
        if (k in eigene && k in basis) el.setInnerContent(mitMarken(k) ? textHtml(eigene[k]) : eigene[k], { html: mitMarken(k) });
      },
    })
    .on('img[data-bild]', { element(el) { const b = (stand.bilder || {})[el.getAttribute('data-bild')]; if (b) el.setAttribute('src', b); } })
    .on('a[data-link]', {
      element(el) {
        const id = el.getAttribute('data-link');
        if (!links[id] && !(datenNeu && id === 'kontakt.maps')) return;
        const teile = linkTeile(id, links, daten);
        for (const k of ['href', 'target', 'rel']) if (teile[k]) el.setAttribute(k, teile[k]); else el.removeAttribute(k);
      },
    });
  if (datenNeu) rw = rw.on('a[data-mail]', { element(el) { el.setAttribute('href', 'mailto:' + daten.email); } }).on('iframe[data-karte]', { element(el) { el.setAttribute('src', kartenBild(daten.karte)); } });
  if (datenNeu || links.instagram || links.linkedin) rw = rw.on('script[data-fakten]', { element(el) { el.setInnerContent(sicher(fakten(daten, links)), { html: true }); } });
  if (weg.size) rw = rw.on('main > section', { element(el) { if (weg.has(el.getAttribute('id'))) el.remove(); } });
  if (seiten.length) {
    rw = rw.on('.fuss-links', { element(el) { el.append(seiten.map(s => `<a href="/website/${s.slug}">${esc(s.titel)}</a>`).join(''), { html: true }); } });
    const menue = seiten.filter(s => s.menue);
    if (menue.length) rw = rw.on('header nav', { element(el) { el.append(menue.map(s => `<a href="/website/${s.slug}" class="${MENUE_KLASSE} whitespace-nowrap hidden xl:inline">${esc(s.titel)}</a>`).join(''), { html: true }); } });
  }
  // Selbst gebaute Abschnitte stehen im HTML hinter den gebauten; die Reihenfolge macht das CSS.
  if (stand.eigene) rw = rw.on('main', { element(el) { el.append(stand.eigene.map(e => `<section id="${e.id}" class="${eigenerKlasse}">${eigenerInnen(e)}</section>`).join(''), { html: true }); } });

  const aus = rw.transform(roh);
  const h = new Headers(aus.headers);
  h.delete('etag'); h.delete('last-modified');
  h.set('Cache-Control', 'no-cache');
  return new Response(aus.body, { status: aus.status, headers: h });
}
