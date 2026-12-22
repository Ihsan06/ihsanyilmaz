// POST /api/planer-meldung { schluessel } – der Planer (worker/planer) laesst
// mir eine Mail schicken: ein Beitrag aus dem Redaktionsplan ist gescheitert,
// oder der Plan laeuft bald aus.
//
// Die Adresse ist oeffentlich, der Schluessel nicht: der Planer hat ihn kurz
// vorher in die gemeinsame Datenbank gelegt, er gilt einmal und zehn Minuten.
// Aus der Anfrage kommt nichts in die Mail, alles steht in der Datenbank.
import { esc, mirMitteilen } from '../_lib/mitteilung.js';

const antwort = (ok, status = 200) => new Response(JSON.stringify({ ok }), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});
const wann = t => new Date(t).toLocaleString('de-DE', {
  timeZone: 'Europe/Berlin', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'
}) + ' Uhr';

export async function onRequestPost({ env, request }) {
  const db = env.DB;
  let d = null;
  try { d = await request.json(); } catch { /* unten abgewiesen */ }
  const schluessel = String(d?.schluessel || '');
  if (!db || !/^[a-f0-9]{64}$/.test(schluessel)) return antwort(false, 404);

  const z = await db.prepare('DELETE FROM studio_zugaenge WHERE name = ? RETURNING wert, erneuert')
    .bind('meldung:' + schluessel).first();
  if (!z || Date.now() - new Date(z.erneuert) > 10 * 60000) return antwort(false, 404);

  const { art, id } = JSON.parse(z.wert);
  const link = new URL(request.url).origin + '/admin/planen';

  if (art === 'fehler') {
    const e = await db.prepare('SELECT text, zeitpunkt, fehler FROM studio_warteschlange WHERE id = ?').bind(id).first();
    if (!e) return antwort(false, 404);
    const titel = String(e.text || '').split('\n')[0] || 'Beitrag';
    await mirMitteilen(env, {
      betreff: `Instagram: „${titel}“ ging nicht raus`,
      zeilen: [`Geplant für ${esc(wann(e.zeitpunkt))}, drei Versuche.`, `Meldung: ${esc(e.fehler)}`,
        'Die übrigen Beiträge laufen weiter wie geplant.'],
      link
    });
  } else if (art === 'ende') {
    const e = await db.prepare(
      "SELECT COUNT(*) AS n, MAX(zeitpunkt) AS letzter FROM studio_warteschlange WHERE plan = 1 AND status = 'geplant'"
    ).first();
    if (!e || !e.n) return antwort(true);
    await mirMitteilen(env, {
      betreff: 'Instagram: Der Redaktionsplan läuft bald aus',
      zeilen: [`Noch ${e.n === 1 ? 'ein Beitrag' : e.n + ' Beiträge'}, der letzte am ${esc(wann(e.letzter))}.`],
      link
    });
  }
  return antwort(true);
}
