// Euro-Kurse fuer den KI-Verbrauch (aus dem Café-Projekt uebernommen).
//
// Anthropic rechnet in US-Dollar ab, das Monitoring zeigt Euro – jeden Tag zum
// Referenzkurs der Europaeischen Zentralbank (US-Dollar je Euro). Am
// Wochenende, an Feiertagen und vor der Veroeffentlichung (gegen 16 Uhr) gilt
// der letzte Kurs davor.
//
// Quelle: die Kursdatei der EZB mit den letzten 90 Tagen. Die Kurse liegen in
// „einstellungen“ (kurs.usd-eur) und werden hoechstens alle vier Stunden
// nachgezogen, wenn jemand das Monitoring oeffnet. Was gespeichert ist, bleibt.
// Ohne Verbindung gilt der gespeicherte Stand; gibt es keinen, zeigt das
// Monitoring US-Dollar. Mitgeschickt wird nichts.

const SCHLUESSEL = 'kurs.usd-eur';
const QUELLE = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml';
const FRISCH_MS = 4 * 3600e3, PAUSE_MS = 30 * 60e3, WARTEN_MS = 4000;
let fehlschlag = 0;   // je Instanz: wann der letzte Abruf scheiterte

const echterTag = t => /^\d{4}-\d{2}-\d{2}$/.test(t || '') && !Number.isNaN(Date.parse(t + 'T00:00:00Z'));

// <Cube time="…"> je Tag, darin eine Zeile je Waehrung → { 'JJJJ-MM-TT': US-Dollar je Euro }
export function kurseAusXml(text) {
  const kurse = {};
  for (const [, tag, innen] of String(text || '').matchAll(/<Cube\s+time=["'](\d{4}-\d{2}-\d{2})["']\s*>([\s\S]*?)<\/Cube>/g)) {
    const m = /currency=["']USD["']\s+rate=["']([\d.]+)["']/.exec(innen), wert = m ? Number(m[1]) : 0;
    if (echterTag(tag) && wert > 0.5 && wert < 2.5) kurse[tag] = wert;   // sonst ein Lesefehler
  }
  return kurse;
}

// Kurs des Tages, sonst der letzte davor, sonst der frueheste. Ohne Kurse: null.
export function kursSuche(kurse) {
  const tage = Object.keys(kurse || {}).filter(t => echterTag(t) && kurse[t] > 0).sort();
  if (!tage.length) return null;
  const suche = tag => { const t = tage.filter(x => x <= tag).pop() || tage[0]; return { tag: t, usdJeEuro: kurse[t] }; };
  suche.neuester = suche(tage[tage.length - 1]);
  return suche;
}

// Wirft nie; ohne Speicher und ohne Verbindung kommt {} zurueck.
export async function kurseHolen(db, { jetzt = new Date(), holen = fetch } = {}) {
  let stand = null;
  try { const z = await db.prepare('SELECT wert FROM einstellungen WHERE schluessel = ?').bind(SCHLUESSEL).first(); stand = z && JSON.parse(z.wert); } catch { /* dann ohne */ }
  const kurse = (stand && stand.kurse) || {};
  if (stand && jetzt - (Date.parse(stand.stand || '') || 0) < FRISCH_MS) return kurse;
  if (jetzt - fehlschlag < PAUSE_MS) return kurse;
  try {
    const a = await holen(QUELLE, { signal: AbortSignal.timeout(WARTEN_MS) });
    if (!a.ok) throw new Error('EZB antwortet mit ' + a.status);
    const neu = kurseAusXml(await a.text());
    if (!Object.keys(neu).length) throw new Error('EZB liefert keine Kurse');
    const alle = { ...kurse, ...neu };
    await db.prepare("INSERT INTO einstellungen (schluessel, wert, geaendert) VALUES (?1, ?2, ?3) ON CONFLICT(schluessel) DO UPDATE SET wert = ?2, geaendert = ?3")
      .bind(SCHLUESSEL, JSON.stringify({ stand: jetzt.toISOString(), kurse: alle }), jetzt.toISOString()).run();
    return alle;
  } catch (err) {
    fehlschlag = +jetzt;
    console.error('Euro-Kurs nicht abgerufen:', err && err.message);
    return kurse;
  }
}
