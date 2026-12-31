// KI-Verbrauch: zaehlt mit, was die Aufrufe der KI kosten – je Monat, nach
// Zweck und Modell. Zu sehen unter Admin → Monitoring (aus dem Café-Projekt).
//
// Wo:  Tabelle einstellungen, eine Zeile je Monat („ki.verbrauch.JJJJ-MM“).
//      Der Wert ist ein flaches JSON-Objekt aus Zaehlern:
//        "<zweck>|<modell>|n|e|a|cs|cl"   Aufrufe, Tokens Eingabe, Ausgabe,
//                                         Zwischenspeicher schreiben, lesen
//        "t|<TT>|k|n"                     je Tag: Millionstel Dollar, Aufrufe
//        "tb|<TT>|<zweck>|k|n"            je Tag und Zweck
// Wie: Eine SQL-Anweisung zaehlt hoch (json_set) – gleichzeitige Aufrufe gehen
//      nicht verloren.
// Was: Nur Zahlen. Kein Text einer Anfrage, keine Antwort.
//
// Die Kosten sind Tokens mal Listenpreis; massgeblich ist die Abrechnung bei
// Anthropic. Monatssummen entstehen beim Lesen aus den Tokens (ein
// berichtigter Preis gilt dann rueckwirkend), nur die Tage sind festgehalten.
import { heuteBerlin } from './gestaltung.js';
import { kurseHolen, kursSuche } from './euro-kurs.js';

export const BEREICHE = {
  assistent: 'Website-Assistent',
  sprache: 'Übersetzen (EN, ES)',
  beitrag: 'Instagram-Beiträge',
  bilder: 'Fotos beschreiben',
  demo: 'Demo-Texte',
};

// US-Dollar je Million Tokens: [Eingabe, Ausgabe, Zwischenspeicher schreiben, lesen].
// Quelle: platform.claude.com/docs/en/about-claude/pricing, gelesen am 31.12.2026.
// Fehlt ein Modell, zaehlt das Monitoring mit und sagt, dass der Preis fehlt.
const PREISE = {
  'claude-fable-5-2':  [8, 40, 10, 0.2],
  'claude-opus-5-6':   [4, 20, 5, 0.2],
  'claude-opus-5-5':   [4, 20, 5, 0.2],
  'claude-opus-5':     [5, 25, 6.25, 0.5],
  'claude-opus-4-8':   [5, 25, 6.25, 0.5],
  'claude-sonnet-5-6': [2, 10, 2.5, 0.1],
  'claude-sonnet-5-5': [2, 10, 2.5, 0.1],
  'claude-sonnet-5':   [2, 10, 2.5, 0.2],
  'claude-haiku-4-5':  [1, 5, 1.25, 0.1],
};
export const preisFuer = modell => PREISE[String(modell || '').replace(/-\d{8}$/, '')] || null;

const SCHLUESSEL = 'ki.verbrauch.';
const dollar = (p, e, a, cs, cl) => (p ? (e * p[0] + a * p[1] + cs * p[2] + cl * p[3]) / 1e6 : 0);
const ganz = n => Math.max(0, Math.round(Number(n) || 0));
const sauber = t => String(t || '').toLowerCase().replace(/[^a-z0-9.-]/g, '').slice(0, 60) || 'unbekannt';
const runden = n => Math.round(n * 10000) / 10000;

// Ist ein Ersatzmodell eingesprungen, steht jeder Versuch einzeln in
// usage.iterations – und zaehlt zum Preis seines Modells.
function versuche(d, modell) {
  const u = d.usage || {}, it = u.iterations;
  return (Array.isArray(it) && it.length && it.every(t => t && t.model) ? it : [{ ...u, model: d.model || modell }]).map(t => ({
    m: sauber(t.model || modell), e: ganz(t.input_tokens), a: ganz(t.output_tokens),
    cs: ganz(t.cache_creation_input_tokens), cl: ganz(t.cache_read_input_tokens),
  }));
}
// Was eine Antwort gekostet hat, in US-Cent.
export const kostenCent = (d, modell = '') => versuche(d || {}, modell).reduce((s, t) => s + dollar(preisFuer(t.m), t.e, t.a, t.cs, t.cl), 0) * 100;

// Nach jeder Antwort der KI; „daten“ ist die Antwort der Messages-API. Wirft
// nie – ein Fehler beim Zaehlen darf die eigentliche Arbeit nicht stoeren.
export async function verbrauchMerken(db, bereich, daten, modell = '') {
  try {
    if (!db || !daten || !daten.usage || !BEREICHE[bereich]) return;
    const tag = heuteBerlin(), tt = tag.slice(8), summe = new Map(), teile = versuche(daten, modell);
    const plus = (k, v) => { if (v) summe.set(k, (summe.get(k) || 0) + v); };
    let mikro = 0;
    teile.forEach((t, i) => {
      const k = `${bereich}|${t.m}|`;
      plus(k + 'n', i === teile.length - 1 ? 1 : 0);   // ein Aufruf zaehlt einmal, beim Modell, das geantwortet hat
      plus(k + 'e', t.e); plus(k + 'a', t.a); plus(k + 'cs', t.cs); plus(k + 'cl', t.cl);
      mikro += dollar(preisFuer(t.m), t.e, t.a, t.cs, t.cl) * 1e6;
    });
    for (const k of [`t|${tt}`, `tb|${tt}|${bereich}`]) { plus(k + '|k', Math.round(mikro)); plus(k + '|n', 1); }

    const werte = [SCHLUESSEL + tag.slice(0, 7), new Date().toISOString()], neu = [], hoch = [];
    [...summe].forEach(([name, zuwachs], i) => {
      const a = 3 + i * 2, b = a + 1;
      werte.push(name, zuwachs);
      neu.push(`?${a}, CAST(?${b} AS INTEGER)`);
      hoch.push(`'$."' || ?${a} || '"', coalesce(json_extract(wert, '$."' || ?${a} || '"'), 0) + CAST(?${b} AS INTEGER)`);
    });
    await db.prepare(
      `INSERT INTO einstellungen (schluessel, wert, geaendert) VALUES (?1, json_object(${neu.join(', ')}), ?2)
       ON CONFLICT(schluessel) DO UPDATE SET wert = json_set(wert, ${hoch.join(', ')}), geaendert = ?2`,
    ).bind(...werte).run();
  } catch (err) { console.error('KI-Verbrauch nicht gezählt:', err && err.message); }
}

function monatLesen(monat, wert) {
  let z = {};
  try { z = JSON.parse(wert) || {}; } catch { /* leere Zeile */ }
  const zwecke = {}, tage = {};
  const tagVon = t => (tage[t] ||= { tag: `${monat}-${t}`, kosten: 0, aufrufe: 0, zweck: {} });
  for (const [name, roh] of Object.entries(z)) {
    const v = Number(roh) || 0, [a, b, c, d] = name.split('|');
    if (a === 't') { if (c === 'k') tagVon(b).kosten = v / 1e6; else tagVon(b).aufrufe = v; continue; }
    if (a === 'tb') { const x = (tagVon(b).zweck[c] ||= { kosten: 0, aufrufe: 0 }); if (d === 'k') x.kosten = v / 1e6; else x.aufrufe = v; continue; }
    if (!BEREICHE[a]) continue;
    const m = ((zwecke[a] ||= {})[b] ||= { n: 0, e: 0, a: 0, cs: 0, cl: 0 });
    if (c in m) m[c] = v;
  }
  let ohnePreis = 0;
  const teuer = (x, y) => y.kosten - x.kosten || y.aufrufe - x.aufrufe;
  const bereiche = Object.entries(zwecke).map(([id, modelle]) => {
    let kosten = 0, aufrufe = 0;
    for (const [modell, m] of Object.entries(modelle)) {
      const p = preisFuer(modell);
      if (!p) ohnePreis += m.n;
      kosten += dollar(p, m.e, m.a, m.cs, m.cl); aufrufe += m.n;
    }
    return { id, name: BEREICHE[id], kosten, aufrufe };
  }).sort(teuer);
  return {
    monat, bereiche, ohnePreis,
    kosten: bereiche.reduce((s, b) => s + b.kosten, 0), aufrufe: bereiche.reduce((s, b) => s + b.aufrufe, 0),
    tage: Object.values(tage).map(({ zweck, ...t }) => ({ ...t, bereiche: Object.entries(zweck).map(([id, x]) => ({ id, name: BEREICHE[id] || id, ...x })).sort(teuer) })).sort((x, y) => (x.tag < y.tag ? -1 : 1)),
  };
}

// Betraege in einem Monat umrechnen. Die Tage tragen ihren eigenen Kurs; Summe
// und Zwecke entstehen aus den Tokens des Monats und bekommen den Kurs, zu dem
// seine Tage im Schnitt umgerechnet wurden – so passen Summe und Tage zusammen.
function umrechnen(m, suche, heute) {
  if (!suche) return;
  let usd = 0, euro = 0;
  for (const t of m.tage) {
    const kurs = suche(t.tag).usdJeEuro;
    usd += t.kosten; euro += t.kosten / kurs;
    t.kosten /= kurs;
    for (const b of t.bereiche) b.kosten /= kurs;
  }
  const kurs = euro > 0 ? usd / euro : suche(heute).usdJeEuro;
  m.dollar = runden(m.kosten);
  m.kosten /= kurs;
  for (const b of m.bereiche) b.kosten /= kurs;
}
const glatt = m => { m.kosten = runden(m.kosten); for (const b of m.bereiche) b.kosten = runden(b.kosten); for (const t of m.tage) { t.kosten = runden(t.kosten); for (const b of t.bereiche) b.kosten = runden(b.kosten); } return m; };

// Fuer das Monitoring. Betraege in „waehrung“ (EUR, sobald Kurse da sind).
//   { ok, waehrung, kurs, seit, heute, monat{…, bereiche[], tage[]}, monate[], zeitraum }
//   zeitraum: die Tage von..bis zusammen, ohne „von“ alles je Gezaehlte.
export async function verbrauchLesen(db, { von = '', bis = '', jetzt = new Date() } = {}) {
  if (!db) throw new Error('Keine Datenbank verbunden.');
  const { results } = await db.prepare(`SELECT schluessel, wert FROM einstellungen WHERE schluessel LIKE '${SCHLUESSEL}%' ORDER BY schluessel DESC LIMIT 120`).all();
  const tag = heuteBerlin(), laufend = tag.slice(0, 7);
  const alle = (results || []).map(z => monatLesen(z.schluessel.slice(SCHLUESSEL.length), z.wert)).filter(m => /^\d{4}-\d{2}$/.test(m.monat));
  const monat = alle.find(m => m.monat === laufend) || monatLesen(laufend, '{}');
  const suche = kursSuche(await kurseHolen(db, { jetzt }));
  for (const m of new Set([...alle, monat])) umrechnen(m, suche, tag);

  const zeitraum = { kosten: 0, aufrufe: 0 };
  for (const t of alle.flatMap(m => m.tage)) if ((!von || t.tag >= von) && (!bis || t.tag <= bis)) { zeitraum.kosten += t.kosten; zeitraum.aufrufe += t.aufrufe; }
  zeitraum.kosten = runden(zeitraum.kosten);
  const heute = monat.tage.find(t => t.tag === tag);
  return {
    ok: true, waehrung: suche ? 'EUR' : 'USD', kurs: suche ? suche.neuester : null,
    seit: alle.length ? alle[alle.length - 1].monat : null,
    heute: { kosten: runden(heute ? heute.kosten : 0), aufrufe: heute ? heute.aufrufe : 0 },
    monat: glatt(monat),
    monate: alle.filter(m => m.monat < laufend).slice(0, 12).map(m => ({ monat: m.monat, kosten: runden(m.kosten), aufrufe: m.aufrufe })),
    zeitraum,
  };
}
