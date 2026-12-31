// POST /api/admin/gestaltung/uebersetzen – deutsche Texte ins Englische und
// Spanische holen.
//   { sprachen: ['en','es'], texte: { pfad: 'deutscher Wortlaut' } } → { en: {…}, es: {…} }
// Pfade sind Textstellen der Website oder Bausteine (b.<id>). Der Gestalter
// schickt groessere Mengen in Haeppchen (zustand.ts).
import { json, nurAngemeldet } from '../../../_lib/auth.js';
import { fragen } from '../../../_lib/gestaltungki.js';
import { flach, stelleName } from '../../../_lib/gestaltung.js';
import { TEXTE } from '../../../../src/lib/texte.ts';

const NAME = { en: 'Englische (britisch)', es: 'Spanische (Sie-Form, usted)' };
const schema = sprachen => ({
  type: 'object', additionalProperties: false, required: ['texte'],
  properties: { texte: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['pfad', ...sprachen], properties: { pfad: { type: 'string' }, ...Object.fromEntries(sprachen.map(s => [s, { type: 'string' }])) } } } },
});
const system = sprachen => `Du übersetzt kurze Texte einer Website (AIY, Websites für lokale Betriebe in Würzburg) aus dem Deutschen ins ${sprachen.map(s => NAME[s]).join(' und ins ')}. Übersetze natürlich statt wörtlich und etwa gleich lang – die Texte stehen auf Knöpfen, in Überschriften und Karten. Namen, Marken und Zahlen bleiben. Zeilenumbrüche, Leerzeilen und Leerzeichen am Anfang oder Ende bleiben erhalten. In [Wort](Adresse) und **Wort** wird nur das Wort übersetzt, Zeichen und Adresse bleiben. Stehen bisherige Fassungen dabei, halte dich an deren Ton und Wortwahl.`;

export const onRequestPost = nurAngemeldet(async ({ request, env }) => {
  const d = await request.json().catch(() => ({}));
  const gewuenscht = ['en', 'es'].filter(s => !Array.isArray(d.sprachen) || d.sprachen.includes(s)), sprachen = gewuenscht.length ? gewuenscht : ['en', 'es'];
  const de = flach(TEXTE.de), da = Object.fromEntries(sprachen.map(s => [s, flach(TEXTE[s])]));
  const stellen = Object.entries(d.texte || {}).filter(([p, t]) => (p in de || /^b\.[a-z0-9]{6}(\.ende)?$/.test(p)) && typeof t === 'string' && t.trim()).slice(0, 80);
  const aus = Object.fromEntries(sprachen.map(s => [s, {}]));
  if (!stellen.length) return json({ ok: true, ...aus });
  let a;
  try {
    a = await fragen(env, {
      system: system(sprachen), schema: schema(sprachen), effort: 'low', zweck: 'sprache',
      messages: [{ role: 'user', content: JSON.stringify(stellen.map(([pfad, neu]) => (pfad in de
        ? { pfad, stelle: Object.values(stelleName(pfad)).join(', '), deutsch: neu, deutsch_bisher: de[pfad], ...Object.fromEntries(sprachen.map(s => ['bisher_' + s, da[s][pfad]])) }
        : { pfad, deutsch: neu })), null, 1) }],
    });
  } catch (err) { return json({ ok: false, error: err.message }, 502); }
  const erlaubt = new Set(stellen.map(([p]) => p));
  for (const z of a.texte || []) if (erlaubt.has(z.pfad)) for (const s of sprachen) if (String(z[s] || '').trim()) aus[s][z.pfad] = z[s];
  return json({ ok: true, ...aus });
});
