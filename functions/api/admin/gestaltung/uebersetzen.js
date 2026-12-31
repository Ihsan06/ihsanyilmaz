// POST /api/admin/gestaltung/uebersetzen – geaenderte deutsche Texte ins
// Englische und Spanische holen.
//   { texte: { pfad: 'deutscher Wortlaut' } } → { en: {…}, es: {…} }
import { json, nurAngemeldet } from '../../../_lib/auth.js';
import { fragen } from '../../../_lib/gestaltungki.js';
import { flach, stelleName } from '../../../_lib/gestaltung.js';
import { TEXTE } from '../../../../src/lib/texte.ts';

const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['texte'],
  properties: { texte: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['pfad', 'en', 'es'], properties: { pfad: { type: 'string' }, en: { type: 'string' }, es: { type: 'string' } } } } },
};
const SYSTEM = `Du übersetzt kurze Texte einer Website (AIY, Websites für lokale Betriebe in Würzburg) aus dem Deutschen ins Englische (britisch) und Spanische (Sie-Form, usted). Übersetze natürlich statt wörtlich und etwa gleich lang – die Texte stehen auf Knöpfen, in Überschriften und Karten. Namen, Marken und Zahlen bleiben. Zeilenumbrüche und Leerzeichen am Anfang oder Ende bleiben erhalten. Zu jeder Stelle stehen die bisherigen Fassungen dabei: halte dich an deren Ton und Wortwahl.`;

export const onRequestPost = nurAngemeldet(async ({ request, env }) => {
  const { texte } = await request.json().catch(() => ({}));
  const de = flach(TEXTE.de), en = flach(TEXTE.en), es = flach(TEXTE.es);
  const stellen = Object.entries(texte || {}).filter(([p, t]) => p in de && typeof t === 'string' && t.trim()).slice(0, 80);
  if (!stellen.length) return json({ ok: true, en: {}, es: {} });
  let a;
  try {
    a = await fragen(env, {
      system: SYSTEM, schema: SCHEMA, effort: 'low', zweck: 'sprache',
      messages: [{ role: 'user', content: JSON.stringify(stellen.map(([pfad, neu]) => ({ pfad, stelle: Object.values(stelleName(pfad)).join(', '), deutsch_neu: neu, deutsch_bisher: de[pfad], englisch_bisher: en[pfad], spanisch_bisher: es[pfad] })), null, 1) }],
    });
  } catch (err) { return json({ ok: false, error: err.message }, 502); }
  const aus = { en: {}, es: {} }, erlaubt = new Set(stellen.map(([p]) => p));
  for (const z of a.texte || []) if (erlaubt.has(z.pfad)) { aus.en[z.pfad] = z.en; aus.es[z.pfad] = z.es; }
  return json({ ok: true, ...aus });
});
