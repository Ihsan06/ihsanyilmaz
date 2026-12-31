// Selbst angelegte Seiten der Website: /website/<slug>, gepflegt unter
// Admin → Website → Seiten. Gespeichert als JSON in „gestaltung_seiten“:
//   { eyebrow, titel, lead, bild, knopf, ziel, menue,
//     teile: [{ id, breite, heller, bausteine[] }],
//     fragen: [{ frage, antwort }], seo_titel, seo_text }
// Die Teile bestehen aus Bausteinen (bausteine.js). Ohne „knopf“ gibt es keinen
// – weder oben noch am Ende. „menue“ stellt die Seite ins Menue. Die Fragen
// gehen zusaetzlich als FAQPage in die strukturierten Daten.
//
// seiteHtml() baut den Inhalt fuer den Server und fuer die Vorschau im
// Gestalter – dort aendert er sich beim Tippen mit.
import { ARTEN, BILDPFAD, bausteineHtml, bausteineSaeubern, esc, hash, linkSauber, textSauber } from './bausteine.js';

export const SLUG = /^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/;
export const MAX_MENUE = 3;
export const SEITEN_ARTEN = ARTEN.map(a => a.art).filter(a => a !== 'zaehler');   // der Countdown braucht die Startseite

export async function seitenLinks(db) {
  try {
    const { results } = await db.prepare("SELECT slug, titel, json_extract(inhalt, '$.menue') AS menue FROM gestaltung_seiten WHERE sichtbar = 1 ORDER BY angelegt").all();
    let n = 0;
    return (results || []).map(s => ({ slug: s.slug, titel: s.titel, ...(s.menue && n++ < MAX_MENUE ? { menue: true } : {}) }));
  } catch { return []; }   // Tabelle fehlt noch
}

const kurz = (v, n) => textSauber(v, n).trim();
const liste = v => (Array.isArray(v) ? v : []);

export function seiteSaeubern(roh) {
  const r = roh && typeof roh === 'object' ? roh : {}, gesehen = new Set();
  // Aeltere Seiten und Entwuerfe des Assistenten: Abschnitte aus Titel, Text und Punkten
  const teile = Array.isArray(r.teile) ? r.teile : liste(r.abschnitte).filter(a => a?.titel || a?.text).map((a, i) => ({
    heller: i % 2 === 0,
    bausteine: [a.titel && { art: 'titel', x: a.titel }, a.text && { art: 'text', x: a.text }, liste(a.punkte).filter(Boolean).length && { art: 'liste', x: liste(a.punkte).filter(Boolean).join('\n') }].filter(Boolean),
  }));
  return {
    eyebrow: kurz(r.eyebrow, 60), titel: kurz(r.titel, 110), lead: kurz(r.lead, 600),
    bild: BILDPFAD.test(r.bild || '') ? r.bild : '', knopf: kurz(r.knopf, 50), ziel: linkSauber(r.ziel) || '/#kontakt', menue: r.menue === true,
    teile: teile.slice(0, 12).map((t, i) => ({
      id: /^[a-z0-9]{6}$/.test(t?.id || '') ? t.id : hash(`teil${i}${JSON.stringify(t)}`),
      breite: ['schmal', 'breit'].includes(t?.breite) ? t.breite : 'normal', heller: t?.heller === true,
      bausteine: bausteineSaeubern(t?.bausteine, { gesehen, arten: SEITEN_ARTEN }),
    })),
    fragen: liste(r.fragen).slice(0, 12).map(f => ({ frage: kurz(f?.frage, 160), antwort: kurz(f?.antwort, 900) })).filter(f => f.frage || f.antwort),
    seo_titel: kurz(r.seo_titel, 70), seo_text: kurz(r.seo_text, 170),
  };
}

const absaetze = t => esc(t).split(/\n{2,}/).map(a => `<p>${a.replace(/\n/g, '<br>')}</p>`).join('');
const extern = z => (/^https:/.test(z) ? ' target="_blank" rel="noopener noreferrer"' : '');

export function seiteHtml(i, { entwurf = false } = {}) {
  const knopf = i.knopf ? `<a class="knopf" href="${esc(i.ziel)}"${extern(i.ziel)}>${esc(i.knopf)}</a>` : '', fragen = i.fragen.filter(f => f.frage && f.antwort);
  const letzter = i.teile[i.teile.length - 1];
  return `<section class="oben"><div class="b ${i.bild ? 'zwei' : ''}"><div>${i.eyebrow ? `<p class="eyebrow">${esc(i.eyebrow)}</p>` : ''}<h1>${esc(i.titel)}</h1>${i.lead ? `<div class="lead">${absaetze(i.lead)}</div>` : ''}${knopf}</div>${i.bild ? `<img src="${esc(i.bild)}" alt="">` : ''}</div></section>
${i.teile.map(t => `<section class="${t.heller ? 'heller' : ''}" data-teil="${t.id}"><div class="eigener-innen ${t.breite}">${bausteineHtml(t.bausteine, { entwurf })}</div></section>`).join('\n')}
${fragen.length ? `<section class="${letzter && letzter.heller ? '' : 'heller'}"><div class="b kurz"><h2>Häufige Fragen</h2>${fragen.map(f => `<details><summary>${esc(f.frage)}</summary>${absaetze(f.antwort)}</details>`).join('')}</div></section>` : ''}
${knopf ? `<section class="ende"><div class="b kurz"><h2>Lassen Sie uns sprechen</h2><p>Schreiben Sie mir kurz, worum es geht. Ich melde mich innerhalb von 24 Stunden.</p>${knopf}</div></section>` : ''}`;
}

export function slugAus(text) {
  return String(text || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/é|è/g, 'e')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
}
