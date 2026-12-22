// POST /api/admin/gestaltung/bild – ein Bild fuer die Website ablegen.
//
//   multipart, Feld „datei“      zugeschnittenes oder neues Bild
//   JSON { aus: '/bilder/…' }    Kopie eines Bildes aus der Galerie
//   → { ok, pfad: '/bilder/website/<hex>.jpg' }
//
// Immer eine eigene Kopie unter website/: raeumt die Galerie oder die
// Warteschlange ihre Bilder weg, bleibt die Website heil.
import { json, nurAngemeldet } from '../../../_lib/auth.js';
import { TYPEN, GRENZE_DATEI, GRENZE_GESAMT, belegung, zufall, mb } from '../../studio/bild.js';

const ENDUNG = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

async function ablegen(env, daten, typ) {
  if (daten.byteLength > GRENZE_DATEI) return json({ ok: false, error: `Das Bild ist ${mb(daten.byteLength)} groß – erlaubt sind ${mb(GRENZE_DATEI)}.` }, 400);
  if ((await belegung(env)) + daten.byteLength > GRENZE_GESAMT) return json({ ok: false, error: 'Der Bildspeicher ist voll.' }, 507);
  const schluessel = `website/${zufall()}.${TYPEN[typ]}`;
  await env.BILDER.put(schluessel, daten, { httpMetadata: { contentType: typ, cacheControl: 'public, max-age=31536000, immutable' } });
  await env.DB.prepare('INSERT INTO studio_bilder (schluessel, groesse, typ, angelegt) VALUES (?, ?, ?, ?)')
    .bind(schluessel, daten.byteLength, typ, new Date().toISOString()).run();
  return json({ ok: true, pfad: '/bilder/' + schluessel });
}

export const onRequestPost = nurAngemeldet(async ({ request, env }) => {
  if (!env.BILDER) return json({ ok: false, error: 'Bildspeicher nicht verbunden.' }, 503);

  if ((request.headers.get('content-type') || '').includes('multipart/form-data')) {
    const datei = (await request.formData()).get('datei');
    if (!datei || typeof datei === 'string') return json({ ok: false, error: 'Keine Datei erhalten.' }, 400);
    if (!TYPEN[datei.type]) return json({ ok: false, error: 'Nur JPG, PNG oder WebP.' }, 400);
    return ablegen(env, await datei.arrayBuffer(), datei.type);
  }

  const { aus } = await request.json().catch(() => ({}));
  const m = /^\/bilder\/((?:website\/)?[a-f0-9]{24}\.(jpg|png|webp))$/.exec(aus || '');
  if (!m) return json({ ok: false, error: 'Unbekanntes Bild.' }, 400);
  // Auf Fotos mit erkennbaren Personen liegt in der Galerie eine Sperre – die gilt auch hier.
  const eintrag = await env.DB.prepare('SELECT freigabe FROM studio_vorrat WHERE schluessel = ?').bind(m[1]).first();
  if (eintrag && !eintrag.freigabe) return json({ ok: false, error: 'Dieses Bild ist in der Galerie nicht freigegeben.' }, 403);
  const o = await env.BILDER.get(m[1]);
  if (!o) return json({ ok: false, error: 'Das Bild liegt nicht mehr im Speicher.' }, 404);
  return ablegen(env, await o.arrayBuffer(), ENDUNG[m[2]]);
});
