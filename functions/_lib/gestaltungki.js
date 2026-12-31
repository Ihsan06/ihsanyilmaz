// Der Assistent im Gestalter: was er zu sehen bekommt, was er vorschlagen darf
// und wie aus einem Vorschlag ein Stand wird. Er liefert nur eine Liste
// einzelner Aenderungen – ausgefuehrt und geprueft wird hier, mit denselben
// Regeln wie von Hand (saeubern in gestaltung.js). Speichern muss der Mensch.
import {
  ABSCHNITTE, SCHRAUBEN, VORLAGEN, BILDER, LINKS, GRUENDE, AKTION_STANDARD, SPRACHEN,
  flach, saeubern, wertText, unterschiede, stelleName, heuteBerlin,
} from './gestaltung.js';
import { verbrauchMerken } from './ki-verbrauch.js';

const ARTEN = ['text', 'einstellung', 'darstellung', 'vorlage', 'reihenfolge', 'abschnitt', 'hintergrund', 'bild', 'link', 'aktion'];

export const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['antwort', 'aenderungen', 'seite'],
  properties: {
    antwort: { type: 'string', description: 'Ein bis drei kurze Sätze an Ihsan. Keine Aufzählung der Änderungen, die zeigt die Oberfläche.' },
    aenderungen: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['art', 'ziel', 'eigenschaft', 'wert'],
        properties: {
          art: { type: 'string', enum: ARTEN },
          ziel: { type: 'string', description: 'Kennung aus dem Verzeichnis; leer, wo keine nötig ist.' },
          eigenschaft: { type: 'string', description: 'Bei text die Sprache (de, en, es), bei darstellung, hintergrund und aktion die Eigenschaft; sonst leer.' },
          wert: { type: 'string' },
        },
      },
    },
    seite: {
      anyOf: [{ type: 'null' }, {
        type: 'object', additionalProperties: false,
        required: ['name', 'eyebrow', 'titel', 'lead', 'abschnitte', 'fragen', 'knopf', 'seo_titel', 'seo_text'],
        properties: {
          name: { type: 'string', description: 'Kurzer Name für die Fußzeile, höchstens 30 Zeichen.' },
          eyebrow: { type: 'string' }, titel: { type: 'string' }, lead: { type: 'string' },
          abschnitte: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['titel', 'text', 'punkte'], properties: { titel: { type: 'string' }, text: { type: 'string' }, punkte: { type: 'array', items: { type: 'string' } } } } },
          fragen: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['frage', 'antwort'], properties: { frage: { type: 'string' }, antwort: { type: 'string' } } } },
          knopf: { type: 'string' }, seo_titel: { type: 'string', description: 'Höchstens 60 Zeichen.' }, seo_text: { type: 'string', description: 'Höchstens 155 Zeichen.' },
        },
      }],
    },
  },
};

// Fester Teil: aendert sich nur mit dem Code und liegt deshalb im Prompt-Cache.
export function anweisung(TEXTE) {
  const schrauben = SCHRAUBEN.map(s => {
    const bereich = s.art === 'wahl' ? s.werte.map(w => `${w.wert} (${w.name})`).join(', ') : s.art === 'farbe' ? '#RRGGBB'
      : s.art === 'prozent' ? `${s.min}–${s.max} Prozent; 100 = ${s.px} px am Rechner` : `${s.min}–${s.max}${s.einheit || ''}`;
    return `${s.k} – ${s.gruppe}, ${s.titel}: ${bereich}; gebaut: ${s.standard}`;
  }).join('\n');
  const texte = Object.entries(flach(TEXTE.de)).map(([p, t]) => `${p} [${stelleName(p).gruppe}] ${JSON.stringify(t)}`).join('\n');
  return `Du hilfst Ihsan Yilmaz im Adminbereich, seine eigene Website ihsan-yilmaz.de zu ändern. Er baut Websites für lokale Betriebe aus Würzburg (AIY). Du schlägst Änderungen vor; er sieht sie sofort in der Vorschau, übernimmt oder verwirft sie und speichert selbst. Sag deshalb nie, etwas sei schon online.

# So arbeitest du
- Setze genau den Wunsch um, nichts nebenher. Ist er eindeutig, frag nicht nach. Fehlt etwas Wesentliches, frag in „antwort“ und lass „aenderungen“ leer.
- Geht etwas mit dem Verzeichnis unten nicht, sag das in einem Satz und biete das Nächstliegende an.
- „Größer“ und „kleiner“ ohne Angabe: ein sichtbarer, kein riesiger Schritt (etwa 10–15 %), ausgehend vom aktuellen Wert.
- Hat er eine Stelle ausgewählt und sagt „das“ oder „hier“, ist diese Stelle gemeint.
- Text auf dunklem Grund muss lesbar bleiben, weiße Schrift auf Knöpfen ebenso.
- Dieselbe Änderung an mehreren Sprachen: Wird ein deutscher Text geändert, ändere EN und ES gleich mit.

# So schreibst du Texte für die Website
- Kurz: Überschrift, ein bis zwei Sätze, höchstens drei Punkte. Sie-Form, keine Ausrufezeichen, keine Superlative.
- Nutzen für den Betrieb zuerst. Nichts erfinden: keine Zahlen, Kunden, Referenzen, Auszeichnungen oder Funktionen, die nicht im Text oder in der Nachricht stehen. Keine echten Kundennamen nennen.
- Preise nur, wenn Ihsan sie nennt, und als Endpreis ohne Steuerzusatz.

# Arten von Änderungen
text – ziel: Textpfad, eigenschaft: ${SPRACHEN.join('|')}, wert: der ganze neue Wortlaut. Beginnt oder endet der gebaute Text mit einem Leerzeichen, behalte es.
einstellung – ziel: Name der Einstellung, wert: neuer Wert („standard“ setzt zurück).
darstellung – ziel: Textpfad, eigenschaft: groesse (40–300, 100 = gebaut), farbe (#RRGGBB), fett (ja|nein), kursiv (ja|nein), lage (links|mitte|rechts), breite (20–100 %), umbruch (ja|nein), aus (ja|nein; blendet die Stelle aus). „standard“ setzt die Eigenschaft zurück. Karten heißen projekte.eintraege.N und ueber.vorteile.N.
vorlage – ziel: ${VORLAGEN.map(v => `${v.id} (${v.name})`).join(', ')}.
reihenfolge – wert: alle beweglichen Abschnitte mit Komma getrennt.
abschnitt – ziel: Abschnitt, wert: an|aus.
hintergrund – ziel: Abschnitt außer leistungen, eigenschaft: oben|unten (Abstand 0–240 px), farbe (${GRUENDE.map(g => g.wert).join('|')} oder #RRGGBB), schleier (20–95), foto (Bildpfad oder „aus“ oder „standard“).
bild – ziel: Bildplatz, wert: Bildpfad aus den angehängten Bildern oder „standard“.
link – ziel: ${LINKS.map(l => l.id).join('|')}, wert: Adresse.
aktion – Hinweis auf der Startseite; eigenschaft: an (ja|nein), art (fenster|leiste), von, bis (JJJJ-MM-TT oder leer), ziel (#kontakt, #demo oder Adresse), bild (Bildpfad oder leer). Den Wortlaut ändert „text“ mit aktion.titel, aktion.text, aktion.knopf.

# Neue Seite
Nur wenn er ausdrücklich eine neue Seite oder Unterseite möchte, fülle „seite“, sonst null. Sie erscheint unter /website/<name>, zunächst unsichtbar. Drei bis fünf Abschnitte, drei bis fünf Fragen mit klaren, eigenständigen Antworten (auch für Google und KI-Suche).

# Abschnitte in gebauter Reihenfolge
${ABSCHNITTE.map(a => `${a.id} – ${a.titel}${a.oben ? ' (immer oben)' : ''}${a.fest ? ' (nicht ausblendbar)' : ''}`).join('\n')}

# Einstellungen
${schrauben}

# Bildplätze
${BILDER.map(b => `${b.slot} – ${b.ort}: ${b.titel}`).join('\n')}

# Texte, wie sie gebaut sind (Deutsch)
${texte}`;
}

// Wechselnder Teil: der aktuelle Entwurf, die Auswahl, angehaengte Bilder.
export function lage({ stand, auswahl, bilder }, TEXTE) {
  const z = [`Heute: ${heuteBerlin()}`, `Abweichungen vom Gebauten (JSON): ${JSON.stringify(stand)}`];
  if (auswahl && auswahl.k) {
    const n = auswahl.art === 'text' ? stelleName(auswahl.k) : null;
    const jetzt = n && ((stand.texte?.de || {})[auswahl.k] ?? flach(TEXTE.de)[auswahl.k]);
    z.push(`Ausgewählt: ${auswahl.art} ${auswahl.k}${n ? ` (${n.gruppe}, ${n.name})` : ''}${jetzt ? `, Wortlaut ${JSON.stringify(jetzt)}` : ''}`);
  }
  if (bilder.length) z.push(`Angehängte Bilder, in der gezeigten Reihenfolge: ${bilder.join(', ')}`);
  return `<lage>\n${z.join('\n')}\n</lage>`;
}

// Die Liste auf einen Stand anwenden. Gibt den gesaeuberten neuen Stand, die
// Aenderungen in Worten und das, was nicht ging, zurueck.
export function anwenden(alt, ops, TEXTE) {
  const s = structuredClone(alt || {}), nein = [];
  const ast = (o, k) => (o[k] = o[k] || {});
  const ja = w => /^(ja|an|true|1)$/i.test(w);
  for (const o of Array.isArray(ops) ? ops.slice(0, 120) : []) {
    const { art, ziel = '', eigenschaft: e = '' } = o, wert = String(o.wert ?? ''), weg = wert === 'standard';
    if (art === 'text') { const sp = SPRACHEN.includes(e) ? e : 'de'; if (weg) delete ast(ast(s, 'texte'), sp)[ziel]; else ast(ast(s, 'texte'), sp)[ziel] = wert; }
    else if (art === 'einstellung') { if (weg) delete ast(s, 'werte')[ziel]; else ast(s, 'werte')[ziel] = wert; }
    else if (art === 'darstellung') {
      const z = ast(ast(s, 'stellen'), ziel);
      if (weg || !wert) delete z[e];
      else z[e] = ['fett', 'kursiv', 'umbruch', 'aus'].includes(e) ? ja(wert) : ['groesse', 'breite'].includes(e) ? Number(wert.replace(/[^\d.]/g, '')) : wert;
    } else if (art === 'vorlage') {
      const v = VORLAGEN.find(x => x.id === ziel);
      if (!v) { nein.push(`Vorlage „${ziel}“ gibt es nicht.`); continue; }
      const w = ast(s, 'werte');
      for (const k of vorlagenSchrauben()) delete w[k];
      Object.assign(w, v.werte);
    } else if (art === 'reihenfolge') ast(s, 'abschnitte').reihenfolge = wert.split(/[\s,]+/).filter(Boolean);
    else if (art === 'abschnitt') {
      const a = ast(s, 'abschnitte'), info = ABSCHNITTE.find(x => x.id === ziel), liste = new Set(a.aus || []);
      if (!info || info.fest) { nein.push(`„${info ? info.titel : ziel}“ lässt sich nicht ausblenden.`); continue; }
      if (wert === 'aus' || /^nein$/i.test(wert)) liste.add(ziel); else liste.delete(ziel);
      a.aus = [...liste];
    } else if (art === 'hintergrund') {
      const g = ast(ast(s, 'grund'), ziel);
      if (weg || wert === '') delete g[e]; else g[e] = ['oben', 'unten', 'schleier'].includes(e) ? Number(wert.replace(/[^\d.]/g, '')) : wert;
    } else if (art === 'bild') { if (weg) delete ast(s, 'bilder')[ziel]; else ast(s, 'bilder')[ziel] = wert; }
    else if (art === 'link') { if (weg) delete ast(s, 'links')[ziel]; else ast(s, 'links')[ziel] = wert; }
    else if (art === 'aktion') { s.aktion = { ...AKTION_STANDARD, ...(s.aktion || {}) }; s.aktion[e] = e === 'an' ? ja(wert) : wert; }
  }
  const { stand, abgelehnt } = saeubern(s, TEXTE);
  return { stand, zeilen: unterschiede(alt || {}, stand, TEXTE), abgelehnt: [...nein, ...abgelehnt] };
}

// Alles, was eine Vorlage setzt – beim Wechsel wird genau das zurueckgestellt.
export const vorlagenSchrauben = () => [...new Set(VORLAGEN.flatMap(v => Object.keys(v.werte)))];
export { wertText };

// Ein Aufruf bei Claude mit festem Antwortformat. Wirft mit einem Satz, den
// man so anzeigen kann.
export async function fragen(env, { system, messages, schema, effort = 'medium', max = 16000, zweck = 'assistent' }) {
  if (!env.ANTHROPIC_API_KEY) throw new Error('Der Assistent ist nur auf der veröffentlichten Website eingerichtet.');
  let r;
  try {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'anthropic-beta': 'server-side-fallback-2026-07-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-opus-5-6', max_tokens: max, fallbacks: 'default',
        output_config: { effort, format: { type: 'json_schema', schema } },
        system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
        messages,
      }),
    });
  } catch { throw new Error('Claude ist gerade nicht erreichbar.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Claude meldet: ${d?.error?.message || `HTTP ${r.status}`}`);
  await verbrauchMerken(env.DB, zweck, d);
  // Erst den Stop-Grund pruefen – sonst wird halbes JSON gelesen.
  if (d.stop_reason === 'refusal') throw new Error('Das wurde abgelehnt – bitte anders formulieren.');
  if (d.stop_reason === 'max_tokens') throw new Error('Die Antwort wurde zu lang – bitte in kleineren Schritten.');
  if (d.stop_reason === 'schema_enforcement_failed') throw new Error('Die Antwort war unvollständig – bitte noch einmal versuchen.');
  try { return JSON.parse((d.content || []).filter(b => b.type === 'text').map(b => b.text).join('')); }
  catch { throw new Error('Die Antwort war nicht lesbar – bitte noch einmal versuchen.'); }
}
