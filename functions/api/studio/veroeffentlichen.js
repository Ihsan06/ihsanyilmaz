// POST /api/admin/veroeffentlichen – stellt einen Beitrag auf Instagram ein.
//
//   { bilder: ["https://…/bilder/….jpg", …], text: "…", format: "beitrag"|"story" }
//
// Zwei Schritte, so verlangt es Meta: erst einen Container anlegen, dann
// veroeffentlichen. Dazwischen laedt Instagram das Bild von unserem Server –
// deshalb muessen die Adressen oeffentlich erreichbar sein und auf die eigene
// Domain zeigen. Fremde Adressen lehnt dieser Endpunkt ab: was hier
// hinausgeht, soll aus unserem eigenen Bestand kommen und nicht aus einem
// Feld, das jemand von aussen fuellt.
//
// Bei mehreren Bildern wird daraus eine Galerie: je Bild ein Kindcontainer,
// darueber ein Sammelcontainer. Stories nehmen genau ein Bild.
//
// Videos (Reels) gehen nicht hier raus, sondern nur ueber den Zeitplan
// (worker/planer): Instagram braucht dafuer bis zu einigen Minuten, so lange
// soll kein Browserfenster offen bleiben muessen.

import { istVideo } from '../../_lib/studiodatei.js';

const KOPF = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, private'
};

const BASIS = 'https://graph.instagram.com';
const MAX_BILDER = 10;          // Metas Grenze fuer eine Galerie
// Abstaende zwischen den Nachfragen, in Millisekunden. Frueher stand hier
// achtmal pauschal 1500 ms. Meistens ist der Container nach einer knappen
// Sekunde fertig – dann hat man trotzdem anderthalb gewartet. Kurz anfangen,
// dann groesser werden: der haeufige Fall wird schnell, der seltene lange
// bekommt insgesamt sogar mehr Zeit als vorher (14,2 s statt 12 s).
const ABSTAENDE = [250, 400, 650, 900, 1300, 1800, 2400, 3000, 3500];

export async function onRequestPost({ env, request }) {
  const db = env.DB;
  if (!db) return antwort({ ok: false, fehler: 'Keine Datenbank verbunden.' }, 500);

  let d;
  try { d = await request.json(); } catch { d = null; }
  if (!d) return antwort({ ok: false, fehler: 'Nichts erhalten.' }, 400);

  const eigene = new URL(request.url).origin;
  const bilder = (Array.isArray(d.bilder) ? d.bilder : [])
    .map(String)
    .filter(u => u.startsWith(eigene + '/bilder/') && !istVideo(u));

  if (!bilder.length) {
    return antwort({ ok: false, fehler: 'Keine gültigen Bilder übergeben.' }, 400);
  }
  // Lieber ablehnen als stillschweigend kuerzen. Frueher stand hier ein
  // .slice(0, MAX_BILDER) und die Antwort war trotzdem ok – wer zwoelf Bilder
  // ausgewaehlt hatte, bekam zehn gepostet und erfuhr es nie. Die Oberflaeche
  // begrenzt die Auswahl nicht, der Fall tritt also wirklich ein.
  if (bilder.length > MAX_BILDER) {
    return antwort({ ok: false, fehler:
      `Instagram nimmt höchstens ${MAX_BILDER} Bilder je Beitrag – ausgewählt sind ${bilder.length}.` }, 400);
  }

  const text = String(d.text || '').slice(0, 2200);   // Metas Grenze fuer die Bildunterschrift
  const story = d.format === 'story';
  if (story && bilder.length > 1) {
    return antwort({ ok: false, fehler: 'Eine Story nimmt genau ein Bild.' }, 400);
  }

  try {
    const { id, weg } = await beitragPosten(db, env, { bilder, text, story });
    return antwort({ ok: true, id, weg });
  } catch (err) {
    console.error('Veroeffentlichen:', err);
    return antwort({ ok: false, fehler: String(err.message || err) }, 502);
  }
}

// Der eigentliche Weg zu Instagram – herausgeloest, damit die Warteschlange
// (warteschlange.js, "Jetzt veröffentlichen") denselben Code nimmt und nicht
// eine zweite, leicht andere Fassung entsteht.
export async function beitragPosten(db, env, { bilder, text, story, alt = [] }) {
  const token = await tokenHolen(db, env);
  if (!token) throw new Error('Kein Zugriffstoken hinterlegt.');

  const id = await kontoId(token);
  const container = story
    ? await anlegen(id, token, { image_url: bilder[0], media_type: 'STORIES' })
    : (bilder.length === 1
      ? await bildAnlegen(id, token, { image_url: bilder[0], caption: text }, alt[0])
      : await galerie(id, token, bilder, text, alt));

  await fertig(container, token);
  const beitrag = await freigeben(id, container, token);
  if (!beitrag || !beitrag.id) throw new Error('Instagram hat keine Beitrags-ID zurückgegeben.');

  // Der Weg zum fertigen Beitrag – damit die Adminseite gleich hinzeigen kann.
  let weg = '';
  try {
    const m = await fragen(`${BASIS}/${beitrag.id}?fields=permalink&access_token=${enc(token)}`);
    weg = m.permalink || '';
  } catch { /* der Beitrag steht trotzdem */ }

  return { id: beitrag.id, weg };
}

// ─── Container ───

async function anlegen(id, token, felder) {
  const teile = Object.entries(felder).map(([k, v]) => `${k}=${enc(v)}`).join('&');
  const d = await fragen(`${BASIS}/${id}/media?${teile}&access_token=${enc(token)}`, 'POST');
  if (!d || !d.id) throw new Error('Instagram hat keinen Container angelegt.');
  return d.id;
}

// Bildbeschreibung fuer Vorlesegeraete und Suche. Nimmt Instagram sie nicht
// an, geht das Bild ohne raus – daran soll kein Beitrag scheitern.
async function bildAnlegen(id, token, felder, alt) {
  if (!alt) return anlegen(id, token, felder);
  try {
    return await anlegen(id, token, { ...felder, alt_text: String(alt).slice(0, 1000) });
  } catch (err) {
    console.error('Bild mit Beschreibung:', err);
    return anlegen(id, token, felder);
  }
}

async function galerie(id, token, bilder, text, alt = []) {
  // Die Kinder entstehen nebeneinander. Vorher lief das nacheinander: bei
  // fuenf Bildern waren das fuenf Wege nach Kalifornien hintereinander,
  // obwohl keines vom anderen abhaengt. Promise.all haelt die Reihenfolge –
  // und die ist wichtig, sie bestimmt, wie die Galerie durchgeblaettert wird.
  const kinder = await Promise.all(
    bilder.map((u, i) => bildAnlegen(id, token, { image_url: u, is_carousel_item: 'true' }, alt[i]))
  );
  return anlegen(id, token, {
    media_type: 'CAROUSEL',
    children: kinder.join(','),
    caption: text
  });
}

// Instagram laedt das Bild erst herunter, nachdem der Container angelegt ist.
// Wer sofort veroeffentlicht, bekommt "Media ID is not available". Also
// nachfragen, bis der Container fertig ist – und aufhoeren, wenn er scheitert.
async function fertig(container, token) {
  for (let i = 0; i <= ABSTAENDE.length; i++) {
    const d = await fragen(
      `${BASIS}/${container}?fields=status_code,status&access_token=${enc(token)}`
    );
    if (d.status_code === 'FINISHED') return;
    if (d.status_code === 'ERROR' || d.status_code === 'EXPIRED') {
      throw new Error(d.status || `Instagram konnte das Bild nicht verarbeiten (${d.status_code}).`);
    }
    if (i < ABSTAENDE.length) await new Promise(r => setTimeout(r, ABSTAENDE[i]));
  }
  throw new Error('Instagram hat das Bild nicht rechtzeitig verarbeitet. Bitte noch einmal versuchen.');
}

// "FINISHED" heisst bei Instagram nicht immer sofort veroeffentlichbar: am
// 21.11.2026 blieben zwei Stories mit "The media is not ready to be published"
// haengen, obwohl der Container fertig gemeldet war. Genau diesen Fall noch
// ein paar Mal versuchen, alles andere sofort durchreichen.
const NOCH_NICHT = /not ready|is not available|try again|noch nicht/i;
const PUBLIZIEREN = [2000, 4000, 6000, 8000];
async function freigeben(id, container, token) {
  for (let i = 0; ; i++) {
    try {
      return await fragen(
        `${BASIS}/${id}/media_publish?creation_id=${enc(container)}&access_token=${enc(token)}`,
        'POST'
      );
    } catch (err) {
      if (i >= PUBLIZIEREN.length || !NOCH_NICHT.test(String(err && err.message))) throw err;
      await new Promise(r => setTimeout(r, PUBLIZIEREN[i]));
    }
  }
}

// ─── Kleinkram ───

async function kontoId(token) {
  const d = await fragen(`${BASIS}/me?fields=user_id&access_token=${enc(token)}`);
  const id = d.user_id || d.id;
  if (!id) throw new Error('Das Konto ließ sich nicht bestimmen.');
  return id;
}

async function fragen(url, methode = 'GET') {
  const a = await fetch(url, { method: methode, headers: { Accept: 'application/json' } });
  const d = await a.json().catch(() => null);
  if (!a.ok || (d && d.error)) {
    const e = d && d.error;
    const teile = [e && e.error_user_msg, e && e.message].filter(Boolean);
    throw new Error(teile.join(' · ') || `Instagram antwortete mit ${a.status}.`);
  }
  return d || {};
}

async function tokenHolen(db, env) {
  const z = await db.prepare('SELECT wert FROM studio_zugaenge WHERE name = ?').bind('instagram').first();
  if (z && z.wert) return z.wert;
  // Die Profil-Seite verlaengert den Token still und legt ihn unter
  // einstellungen/ig_token ab – der ist frischer als das Secret.
  try {
    const e = await db.prepare('SELECT wert FROM einstellungen WHERE schluessel = ?').bind('ig_token').first();
    if (e && e.wert) return e.wert;
  } catch { /* Tabelle kann in Testumgebungen fehlen */ }
  return env.INSTAGRAM_TOKEN || null;
}

const enc = encodeURIComponent;
const antwort = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: KOPF });
