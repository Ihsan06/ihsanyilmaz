// GET /bilder/<schluessel> – liefert ein hochgeladenes Bild aus R2 aus.
//
// Bewusst ueber die eigene Domain statt ueber eine oeffentliche R2-Adresse:
// so kontaktiert der Browser des Besuchers keinen fremden Server, und der
// Bucket bleibt komplett privat.
//
// Mehrere Schluessel-Muster, weil hier mehrere Welten zusammenlaufen:
//   <24 Hex>.<endung>            – Uploads des Content-Studios (Bucket-Wurzel),
//                                  Bilder und Videos
//   galerie/<uuid>.<endung>      – die schon vorhandene Admin-Galerie
//   vorschau/<slug>.jpg          – Beispielfahrzeuge der Website-Vorschauen
//   website/<24 Hex>.<endung>    – Bilder der eigenen Website (Admin → Website)
// Deshalb ein Sammelpfad ([[name]]) statt eines einzelnen Segments – die
// Galerie-Schluessel enthalten einen Schraegstrich.

import { STUDIO_DATEI, istVideo } from '../_lib/studiodatei.js';

const MUSTER = [
  STUDIO_DATEI,
  /^galerie\/[a-f0-9-]{36}\.[a-z0-9]{1,5}$/,
  /^website\/[a-f0-9]{24}\.(jpg|png|webp)$/,
  /^vorschau\/[a-z0-9-]{3,80}\.jpg$/,
];

export async function onRequestGet({ params, env, request }) {
  const teile = Array.isArray(params.name) ? params.name : [params.name];
  const schluessel = teile.join('/');

  // Nur die Muster, die die Uploads vergeben. Alles andere gar nicht erst
  // nachschlagen – schuetzt vor Rateversuchen und Pfadtricks.
  if (!MUSTER.some(m => m.test(schluessel))) {
    return new Response('Nicht gefunden', { status: 404 });
  }

  if (!env.BILDER) return new Response('Bildspeicher nicht verbunden', { status: 503 });

  // Safari spielt ein Video nur ab, wenn der Server Teilstuecke liefert.
  const bereich = istVideo(schluessel) &&
    /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
  if (bereich && (bereich[1] || bereich[2])) return teilstueck(env, schluessel, bereich);

  const objekt = await env.BILDER.get(schluessel);
  if (!objekt) return new Response('Nicht gefunden', { status: 404 });

  return new Response(objekt.body, { headers: kopfzeilen(objekt, schluessel) });
}

async function teilstueck(env, schluessel, [, von, bis]) {
  const stand = await env.BILDER.head(schluessel);
  if (!stand) return new Response('Nicht gefunden', { status: 404 });
  const ende = stand.size - 1;
  // "bytes=-500" heisst: die letzten 500 Bytes.
  const a = von ? Number(von) : Math.max(0, stand.size - Number(bis));
  const b = von && bis ? Math.min(Number(bis), ende) : ende;
  if (a > b) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${stand.size}` } });
  }
  const objekt = await env.BILDER.get(schluessel, { range: { offset: a, length: b - a + 1 } });
  if (!objekt) return new Response('Nicht gefunden', { status: 404 });
  const kopf = kopfzeilen(objekt, schluessel);
  kopf.set('Content-Range', `bytes ${a}-${b}/${stand.size}`);
  kopf.set('Content-Length', String(b - a + 1));
  return new Response(objekt.body, { status: 206, headers: kopf });
}

function kopfzeilen(objekt, schluessel) {
  const kopf = new Headers();
  objekt.writeHttpMetadata(kopf);
  kopf.set('etag', objekt.httpEtag);
  if (istVideo(schluessel)) kopf.set('Accept-Ranges', 'bytes');
  // Der Dateiname wechselt bei jeder neuen Datei, der Inhalt aendert sich
  // nie – deshalb darf sehr lange zwischengespeichert werden. Das haelt
  // zugleich die Zugriffe auf R2 niedrig.
  kopf.set('Cache-Control', 'public, max-age=31536000, immutable');
  return kopf;
}
