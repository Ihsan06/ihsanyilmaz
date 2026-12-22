// /api/admin/gestaltung – der Stand der Website (Admin → Website).
//
//   GET                                   { stand, version, verlauf[{zeit,wunsch}], assistent }
//   PUT  { stand, version, wunsch }       speichern; 409, wenn inzwischen ein anderer
//                                         Stand gespeichert wurde (zweites Geraet)
//   POST { was: 'zurueck' }               den letzten Schritt zuruecknehmen
//   POST { was: 'standard' }              alles wie gebaut
//   POST { was: 'stand', zeit }           einen frueheren Stand zurueckholen
//
// Was erlaubt ist, entscheidet saeubern() in functions/_lib/gestaltung.js.
import { json, nurAngemeldet } from '../../../_lib/auth.js';
import { standLesen, standSchreiben, standZurueck, verlaufLesen, saeubern } from '../../../_lib/gestaltung.js';
import { TEXTE } from '../../../../src/lib/texte.ts';

const alles = async (env, extra = {}) => {
  const [{ stand, version }, verlauf] = await Promise.all([standLesen(env.DB), verlaufLesen(env.DB)]);
  return json({
    ok: true, stand, version, verlauf: verlauf.map(({ zeit, wunsch }) => ({ zeit, wunsch })),
    assistent: !!env.ANTHROPIC_API_KEY, ...extra,
  }, 200, { 'Cache-Control': 'no-store' });
};

export const onRequestGet = nurAngemeldet(({ env }) => alles(env));

export const onRequestPut = nurAngemeldet(async ({ request, env }) => {
  const d = await request.json().catch(() => null);
  if (!d || typeof d.stand !== 'object') return json({ ok: false, error: 'Ungültige Anfrage.' }, 400);
  const { version } = await standLesen(env.DB);
  if ((d.version || '') !== version && !d.trotzdem) {
    return json({ ok: false, konflikt: true, error: 'Die Website wurde inzwischen an anderer Stelle geändert.' }, 409);
  }
  const { stand, abgelehnt } = saeubern(d.stand, TEXTE);
  await standSchreiben(env.DB, stand, d.wunsch);
  return alles(env, { abgelehnt });
});

export const onRequestPost = nurAngemeldet(async ({ request, env }) => {
  const d = await request.json().catch(() => ({}));
  if (d.was === 'zurueck') {
    if (!(await standZurueck(env.DB))) return json({ ok: false, error: 'Es gibt keinen früheren Stand.' }, 400);
    return alles(env);
  }
  if (d.was === 'standard') { await standSchreiben(env.DB, {}, 'Alles wie gebaut'); return alles(env); }
  if (d.was === 'stand') {
    const alt = (await verlaufLesen(env.DB)).find(v => v.zeit === d.zeit);
    if (!alt) return json({ ok: false, error: 'Dieser Stand ist nicht mehr da.' }, 404);
    await standSchreiben(env.DB, saeubern(alt.stand, TEXTE).stand, 'Früherer Stand zurückgeholt');
    return alles(env);
  }
  return json({ ok: false, error: 'Unbekannter Schritt.' }, 400);
});
