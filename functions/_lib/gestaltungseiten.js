// Selbst angelegte Seiten der Website: /website/<slug>, gepflegt unter
// Admin → Website → Seiten. Gespeichert als JSON in „gestaltung_seiten“:
//   { eyebrow, titel, lead, abschnitte:[{titel,text,punkte[]}], fragen:[{frage,antwort}], bild, knopf, seo_titel, seo_text }
// Die Fragen gehen zusaetzlich als FAQPage in die strukturierten Daten.

export const SLUG = /^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/;

export async function seitenLinks(db) {
  try {
    const { results } = await db.prepare('SELECT slug, titel FROM gestaltung_seiten WHERE sichtbar = 1 ORDER BY angelegt').all();
    return results || [];
  } catch { return []; }   // Tabelle fehlt noch
}

const kurz = (v, n) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
const liste = v => (Array.isArray(v) ? v : []);

export function seiteSaeubern(roh, bildOk) {
  const r = roh && typeof roh === 'object' ? roh : {};
  return {
    eyebrow: kurz(r.eyebrow, 60), titel: kurz(r.titel, 110), lead: kurz(r.lead, 400),
    abschnitte: liste(r.abschnitte).slice(0, 8).map(a => ({ titel: kurz(a?.titel, 100), text: kurz(a?.text, 1200), punkte: liste(a?.punkte).slice(0, 8).map(p => kurz(p, 160)).filter(Boolean) })).filter(a => a.titel || a.text),
    fragen: liste(r.fragen).slice(0, 10).map(f => ({ frage: kurz(f?.frage, 160), antwort: kurz(f?.antwort, 600) })).filter(f => f.frage && f.antwort),
    bild: bildOk(r.bild) ? r.bild : '', knopf: kurz(r.knopf, 40) || 'Projekt anfragen',
    seo_titel: kurz(r.seo_titel, 70), seo_text: kurz(r.seo_text, 170),
  };
}

export function slugAus(text) {
  return String(text || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/é|è/g, 'e')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
}
