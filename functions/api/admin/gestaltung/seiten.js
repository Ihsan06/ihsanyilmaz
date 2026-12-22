// /api/admin/gestaltung/seiten – eigene Unterseiten /website/<slug>.
//   GET                                       { seiten[{slug,titel,inhalt,sichtbar,geaendert}] }
//   POST { titel, inhalt, sichtbar }          neu anlegen → { slug }
//   PUT  { slug, titel, inhalt, sichtbar }    aendern (die Adresse bleibt)
//   DELETE ?slug=…
import { json, nurAngemeldet } from '../../../_lib/auth.js';
import { SLUG, slugAus, seiteSaeubern } from '../../../_lib/gestaltungseiten.js';
import { BILDPFAD } from '../../../_lib/gestaltung.js';

const sauber = d => ({ titel: String(d.titel || '').trim().slice(0, 40), inhalt: seiteSaeubern(d.inhalt, b => BILDPFAD.test(b || '')), sichtbar: d.sichtbar ? 1 : 0 });
const alle = async db => ((await db.prepare('SELECT slug, titel, inhalt, sichtbar, geaendert FROM gestaltung_seiten ORDER BY angelegt').all()).results || []).map(z => ({ ...z, inhalt: JSON.parse(z.inhalt), sichtbar: !!z.sichtbar }));

export const onRequestGet = nurAngemeldet(async ({ env }) => json({ ok: true, seiten: await alle(env.DB) }, 200, { 'Cache-Control': 'no-store' }));

export const onRequestPost = nurAngemeldet(async ({ request, env }) => {
  const s = sauber(await request.json().catch(() => ({})));
  if (!s.titel || !s.inhalt.titel) return json({ ok: false, error: 'Name und Überschrift fehlen.' }, 400);
  const basis = slugAus(s.titel);
  if (!SLUG.test(basis)) return json({ ok: false, error: 'Aus dem Namen lässt sich keine Adresse bilden.' }, 400);
  let slug = basis;
  for (let i = 2; await env.DB.prepare('SELECT 1 FROM gestaltung_seiten WHERE slug = ?').bind(slug).first(); i++) slug = `${basis}-${i}`;
  const jetzt = new Date().toISOString();
  await env.DB.prepare('INSERT INTO gestaltung_seiten (slug, titel, inhalt, sichtbar, angelegt, geaendert) VALUES (?, ?, ?, ?, ?, ?)').bind(slug, s.titel, JSON.stringify(s.inhalt), s.sichtbar, jetzt, jetzt).run();
  return json({ ok: true, slug, seiten: await alle(env.DB) });
});

export const onRequestPut = nurAngemeldet(async ({ request, env }) => {
  const d = await request.json().catch(() => ({})), s = sauber(d);
  if (!s.titel || !s.inhalt.titel) return json({ ok: false, error: 'Name und Überschrift fehlen.' }, 400);
  const r = await env.DB.prepare('UPDATE gestaltung_seiten SET titel = ?, inhalt = ?, sichtbar = ?, geaendert = ? WHERE slug = ?').bind(s.titel, JSON.stringify(s.inhalt), s.sichtbar, new Date().toISOString(), String(d.slug)).run();
  if (!r.meta.changes) return json({ ok: false, error: 'Diese Seite gibt es nicht mehr.' }, 404);
  return json({ ok: true, seiten: await alle(env.DB) });
});

export const onRequestDelete = nurAngemeldet(async ({ request, env }) => {
  await env.DB.prepare('DELETE FROM gestaltung_seiten WHERE slug = ?').bind(new URL(request.url).searchParams.get('slug') || '').run();
  return json({ ok: true, seiten: await alle(env.DB) });
});
