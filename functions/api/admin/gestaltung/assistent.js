// /api/admin/gestaltung/assistent – das Gespraech im Gestalter.
//
//   GET                                          { eintraege[{id,zeit,wer,text,meta}] }
//   POST { nachricht, stand, auswahl, bilder }   { eintrag, stand } – stand ist der
//        Entwurf mit dem Vorschlag; gespeichert wird hier nichts an der Website
//   PUT  { id, zustand }                         was aus dem Vorschlag wurde
//   DELETE ?id=… | ?alle=1                       aus dem Gespraech nehmen
import { json, nurAngemeldet } from '../../../_lib/auth.js';
import { SCHEMA, anweisung, lage, anwenden, fragen } from '../../../_lib/gestaltungki.js';
import { saeubern, BILDPFAD } from '../../../_lib/gestaltung.js';
import { seiteSaeubern } from '../../../_lib/gestaltungseiten.js';
import { TEXTE } from '../../../../src/lib/texte.ts';

const TAGE = 90;
const lesen = t => { try { return JSON.parse(t); } catch { return {}; } };
const zeile = z => ({ ...z, meta: lesen(z.meta) });

async function schreiben(db, wer, text, meta = {}) {
  const zeit = new Date().toISOString();
  const r = await db.prepare('INSERT INTO gestaltung_gespraech (zeit, wer, text, meta) VALUES (?, ?, ?, ?)').bind(zeit, wer, text, JSON.stringify(meta)).run();
  return { id: r.meta.last_row_id, zeit, wer, text, meta };
}
const letzte = async (db, n) => ((await db.prepare('SELECT id, zeit, wer, text, meta FROM gestaltung_gespraech ORDER BY id DESC LIMIT ?').bind(n).all()).results || []).reverse().map(zeile);

export const onRequestGet = nurAngemeldet(async ({ env, waitUntil }) => {
  waitUntil(env.DB.prepare('DELETE FROM gestaltung_gespraech WHERE zeit < ?').bind(new Date(Date.now() - TAGE * 864e5).toISOString()).run());
  return json({ ok: true, eintraege: await letzte(env.DB, 80) }, 200, { 'Cache-Control': 'no-store' });
});

export const onRequestPost = nurAngemeldet(async ({ request, env }) => {
  const d = await request.json().catch(() => ({}));
  const nachricht = String(d.nachricht || '').trim().slice(0, 3000);
  if (!nachricht) return json({ ok: false, error: 'Bitte schreiben, was sich ändern soll.' }, 400);
  const { stand } = saeubern(d.stand, TEXTE);
  const bilder = (Array.isArray(d.bilder) ? d.bilder : []).filter(b => BILDPFAD.test(b)).slice(0, 5);

  // Das bisherige Gespraech als reiner Text. Was aus einem Vorschlag wurde,
  // steht dabei – sonst baut der Assistent auf Verworfenem auf.
  const verlauf = [];
  for (const e of await letzte(env.DB, 12)) {
    const m = e.meta, zusatz = e.wer === 'bot' && m.zeilen?.length ? `\n[Vorschlag: ${m.zeilen.join('; ')} – ${m.zustand || 'offen'}]` : '';
    const role = e.wer === 'ich' ? 'user' : 'assistant', content = e.text + zusatz;
    const vor = verlauf[verlauf.length - 1];
    if (vor && vor.role === role) vor.content += '\n\n' + content; else verlauf.push({ role, content });
  }
  while (verlauf.length && verlauf[0].role !== 'user') verlauf.shift();
  if (verlauf.length && verlauf[verlauf.length - 1].role === 'user') verlauf.pop();

  const herkunft = new URL(request.url).origin;
  let a;
  try {
    a = await fragen(env, {
      system: anweisung(TEXTE), schema: SCHEMA,
      messages: [...verlauf, { role: 'user', content: [
        ...bilder.map(b => ({ type: 'image', source: { type: 'url', url: herkunft + b } })),
        { type: 'text', text: `${lage({ stand, auswahl: d.auswahl, bilder }, TEXTE)}\n\n${nachricht}` },
      ] }],
    });
  } catch (err) { return json({ ok: false, error: err.message }, 502); }

  const v = anwenden(stand, a.aenderungen, TEXTE);
  const seite = a.seite && a.seite.titel ? { name: String(a.seite.name || a.seite.titel).slice(0, 40), ...seiteSaeubern({ ...a.seite, bild: bilder[0] || '' }, b => BILDPFAD.test(b || '')) } : null;
  await schreiben(env.DB, 'ich', nachricht, bilder.length ? { bilder } : {});
  const eintrag = await schreiben(env.DB, 'bot', String(a.antwort || '').slice(0, 2000), {
    ...(v.zeilen.length ? { ops: a.aenderungen, zeilen: v.zeilen, zustand: 'offen' } : {}),
    ...(v.abgelehnt.length ? { nein: v.abgelehnt } : {}), ...(seite ? { seite, zustand: 'offen' } : {}),
  });
  return json({ ok: true, eintrag, stand: v.stand });
});

export const onRequestPut = nurAngemeldet(async ({ request, env }) => {
  const { id, zustand } = await request.json().catch(() => ({}));
  if (!['offen', 'übernommen', 'verworfen', 'zurückgenommen'].includes(zustand)) return json({ ok: false, error: 'Ungültige Anfrage.' }, 400);
  await env.DB.prepare("UPDATE gestaltung_gespraech SET meta = json_set(meta, '$.zustand', ?) WHERE id = ?").bind(zustand, Number(id)).run();
  return json({ ok: true });
});

export const onRequestDelete = nurAngemeldet(async ({ request, env }) => {
  const q = new URL(request.url).searchParams;
  if (q.get('alle') === '1') await env.DB.prepare('DELETE FROM gestaltung_gespraech').run();
  else await env.DB.prepare('DELETE FROM gestaltung_gespraech WHERE id = ?').bind(Number(q.get('id'))).run();
  return json({ ok: true });
});
