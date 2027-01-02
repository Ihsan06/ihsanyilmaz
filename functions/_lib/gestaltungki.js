// Der Assistent im Gestalter: was er zu sehen bekommt, was er vorschlagen darf
// und wie aus einem Vorschlag ein Stand wird. Er liefert nur eine Liste
// einzelner Aenderungen – ausgefuehrt und geprueft wird hier, mit denselben
// Regeln wie von Hand (saeubern in gestaltung.js). Speichern muss der Mensch.
import {
  ABSCHNITTE, SCHRAUBEN, VORLAGEN, BILDER, LINKS, GRUENDE, SPRACHEN, MAX_EIGENE,
  flach, saeubern, wertText, unterschiede, stelleName, heuteBerlin, abschnitteVon, reihenfolgeVon, istEigen, bausteinFinden, textSetzen,
} from './gestaltung.js';
import { ANLAESSE, AKTION_ARTEN, BREITEN, EFFEKTE, GRUND_ARTEN, HAEUFIGKEIT, aktionHolen } from './aktionen.js';
import { artName, hash, inhaltLesen } from './bausteine.js';
import { verbrauchMerken } from './ki-verbrauch.js';

const ARTEN = ['text', 'einstellung', 'darstellung', 'vorlage', 'reihenfolge', 'abschnitt', 'hintergrund', 'bild', 'link', 'aktion', 'inhalt', 'baustein'];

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
          eigenschaft: { type: 'string', description: 'Bei text die Sprache (de, en, es), bei darstellung, hintergrund, aktion und baustein die Eigenschaft, bei inhalt mit ziel neu der Name des Abschnitts; sonst leer.' },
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

export const SEITE_SCHEMA = SCHEMA.properties.seite.anyOf[1];
export const SCHREIBREGELN = `- Kurz: Überschrift, ein bis zwei Sätze, höchstens drei Punkte. Sie-Form, keine Ausrufezeichen, keine Superlative.
- Nutzen für den Betrieb zuerst. Nichts erfinden: keine Zahlen, Kunden, Referenzen, Auszeichnungen oder Funktionen, die nicht im Text oder in der Nachricht stehen. Keine echten Kundennamen nennen.
- Preise nur, wenn Ihsan sie nennt, und als Endpreis ohne Steuerzusatz.`;
const werte = l => l.map(w => `${w.wert || 'leer'} (${w.name})`).join(', ');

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
${SCHREIBREGELN}

# Arten von Änderungen
text – ziel: Textpfad, eigenschaft: ${SPRACHEN.join('|')}, wert: der ganze neue Wortlaut. Beginnt oder endet der gebaute Text mit einem Leerzeichen, behalte es. In Texten, deren Pfad auf .text endet, sind [Wort](Adresse) als Link und **fett** möglich. Kontaktdaten (daten.…) gelten in allen Sprachen, nur de setzen; daten.karte ist der Punkt auf der Karte („Breite, Länge“) – nur ändern, wenn Ihsan die Koordinaten nennt. Impressum und Datenschutz ziehen nicht mit, weise bei neuer Anschrift oder E-Mail darauf hin.
einstellung – ziel: Name der Einstellung, wert: neuer Wert („standard“ setzt zurück).
darstellung – ziel: Textpfad, eigenschaft: groesse (40–300, 100 = gebaut), farbe (#RRGGBB), fett (ja|nein), kursiv (ja|nein), lage (links|mitte|rechts), breite (20–100 %), umbruch (ja|nein), aus (ja|nein; blendet die Stelle aus). „standard“ setzt die Eigenschaft zurück. Karten heißen projekte.eintraege.N und ueber.vorteile.N.
vorlage – ziel: ${VORLAGEN.map(v => `${v.id} (${v.name})`).join(', ')}.
reihenfolge – wert: alle beweglichen Abschnitte mit Komma getrennt.
abschnitt – ziel: Abschnitt, wert: an|aus.
hintergrund – ziel: Abschnitt (leistungen kennt nur foto und fokus, abgedunkelt wird dort mit der Einstellung start.schleier), eigenschaft: oben|unten (Abstand 0–240 px), farbe (${GRUENDE.map(g => g.wert).join('|')} oder #RRGGBB), schleier (20–95), foto (Bildpfad oder „aus“ oder „standard“), fokus, fokusTablet, fokusHandy (Ausschnitt des Fotos am Rechner, Tablet, Handy: „x y“ in Prozent, 50 50 = Mitte).
bild – ziel: Bildplatz, wert: Bildpfad aus den angehängten Bildern oder „standard“.
link – wohin ein Link oder Knopf führt. ziel: ${LINKS.map(l => `${l.id} (${l.titel})`).join(', ')}; wert: /#abschnitt, /seite, https://…, mailto:… oder tel:…; „standard“ setzt zurück.
aktion – Fenster oder Leiste auf der Startseite zu einem Anlass. ziel: ${ANLAESSE.map(a => `${a.id} (${a.name})`).join(', ')}; Angebote und alles andere sind „sonstiges“. eigenschaft: an (ja|nein), art (${werte(AKTION_ARTEN)}), von, bis (JJJJ-MM-TT oder leer), jaehrlich (ja|nein), haeufigkeit (${werte(HAEUFIGKEIT)}), breite (${werte(BREITEN)}), grund (${werte(GRUND_ARTEN)}), f1, f2 (#RRGGBB, Farbe und zweite Farbe des Verlaufs), akzent (#RRGGBB), bild (Bildpfad, Hintergrund bei grund bild), effekt (${werte(EFFEKTE)}), staerke (50–200), dauer (Sekunden, 0 = ohne Ende). Jeder Anlass hat eine fertige Vorlage mit Zeitraum, Text, Farben und Effekt – oft reicht „an“. Zugleich zeigt sich nur eine Aktion.
inhalt – ersetzt den ganzen Inhalt einer Aktion oder eines eigenen Abschnitts. ziel: Anlass, Kennung eigen-… oder „neu“ (neuer Abschnitt auf der Startseite, höchstens ${MAX_EIGENE}; eigenschaft ist dann sein Name). wert in Kurzschrift, eine Zeile je Baustein: „# Überschrift“, „## kleine Überschrift“, „~ kleine Zeile darüber“, „- Punkt“, „---“ (Trennlinie), „[[Knopftext|/#kontakt]]“ (Ziele: /#kontakt, /#demo, /#projekte, /website/…, https://…), „![Beschreibung](Bildpfad)“, „@ JJJJ-MM-TTThh:mm | Text davor | Text danach“ (Countdown, nur in Aktionen); alles andere ist Text, darin [Wort](Adresse) als Link und **fett**. Nur Deutsch – die Übersetzung entsteht beim Speichern.
baustein – ein einzelner Baustein aus eigenen Abschnitten oder Aktionen. ziel: seine id. eigenschaft: g (Größe: klein|normal|gross, bei Überschriften auch zeile, bei Fotos klein|mittel|voll), lage (links|mitte|rechts), farbe (#RRGGBB), sp (ganz|links|rechts, für zwei Spalten), stil, ziel (Adresse des Knopfs), bild, alt, bis, entfernen (ja). Seinen Wortlaut ändert „text“ mit ziel b.<id>.

Impressum, Datenschutz und die Texte eigener Seiten ändert Ihsan unter „Seiten“ selbst.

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
  const { basis, geloescht, recht, ...rest } = stand;
  const z = [`Heute: ${heuteBerlin()}`, `Abweichungen vom Gebauten (JSON): ${JSON.stringify(rest)}`];
  const ort = auswahl?.art === 'baustein' && bausteinFinden(stand, auswahl.k);
  if (ort) z.push(`Ausgewählt: baustein ${auswahl.k} (${artName(ort.b.art)}) in „${ort.titel}“${ort.b.x ? `, Wortlaut ${JSON.stringify(ort.b.x)}` : ''}`);
  else if (auswahl && auswahl.k && auswahl.art !== 'baustein') {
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
  const s = structuredClone(alt || {}), nein = [], heute = heuteBerlin();
  const ast = (o, k) => (o[k] = o[k] || {});
  const ja = w => /^(ja|an|true|1)$/i.test(w);
  for (const o of Array.isArray(ops) ? ops.slice(0, 120) : []) {
    const { art, ziel = '', eigenschaft: e = '' } = o, wert = String(o.wert ?? ''), weg = wert === 'standard';
    if (art === 'text') {
      const sp = SPRACHEN.includes(e) ? e : 'de';
      if (ziel.startsWith('b.') && !bausteinFinden(s, ziel.split('.')[1])) { nein.push('Diesen Baustein gibt es nicht mehr.'); continue; }
      if (!ziel.startsWith('b.') && !(ziel in flach(TEXTE.de))) { nein.push(`Text „${ziel}“ gibt es nicht.`); continue; }
      if (weg) { for (const k of ['texte', 'basis']) if (s[k]?.[sp]) delete s[k][sp][ziel]; } else textSetzen(s, sp, ziel, wert, TEXTE, false);
    }
    else if (art === 'einstellung') {
      if (weg) delete ast(s, 'werte')[ziel]; else ast(s, 'werte')[ziel] = wert;
      if (ziel === 'start.hintergrund') delete ast(s, 'grund').leistungen;      // sonst laege das eigene Foto darueber
    }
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
      const a = ast(s, 'abschnitte'), info = abschnitteVon(s).find(x => x.id === ziel), liste = new Set(a.aus || []);
      if (!info || info.fest) { nein.push(`„${info ? info.titel : ziel}“ lässt sich nicht ausblenden.`); continue; }
      if (wert === 'aus' || /^nein$/i.test(wert)) liste.add(ziel); else liste.delete(ziel);
      a.aus = [...liste];
    } else if (art === 'hintergrund') {
      const g = ast(ast(s, 'grund'), ziel);
      if (weg || wert === '') delete g[e]; else g[e] = ['oben', 'unten', 'schleier'].includes(e) ? Number(wert.replace(/[^\d.]/g, '')) : e.startsWith('fokus') ? (wert.match(/\d+/g) || []).slice(0, 2).map(Number) : wert;
    } else if (art === 'bild') { if (weg) delete ast(s, 'bilder')[ziel]; else ast(s, 'bilder')[ziel] = wert; }
    else if (art === 'link') { if (weg) delete ast(s, 'links')[ziel]; else ast(s, 'links')[ziel] = wert; }
    else if (art === 'aktion') {
      const id = ziel || 'sonstiges';
      if (!ANLAESSE.some(x => x.id === id)) { nein.push(`Die Aktion „${id}“ gibt es nicht.`); continue; }
      const a = aktionHolen(s, id, heute);
      if (e === 'ziel') { const k = a.bausteine.find(b => b.art === 'knopf'); if (k) k.ziel = wert; continue; }
      a[e] = ['an', 'jaehrlich'].includes(e) ? ja(wert) : ['staerke', 'dauer', 'schleier'].includes(e) ? Number(wert.replace(/[^\d.]/g, '')) : weg ? '' : wert;
    } else if (art === 'inhalt') {
      if (ANLAESSE.some(x => x.id === ziel)) { const a = aktionHolen(s, ziel, heute); a.bausteine = inhaltLesen(wert, ziel + wert, a.bausteine.some(b => b.lage === 'mitte') ? { lage: 'mitte' } : {}); continue; }
      const da = (s.eigene || []).find(x => x.id === ziel);
      if (da) { da.bausteine = inhaltLesen(wert, ziel + wert); continue; }
      if (istEigen(ziel)) { nein.push('Diesen Abschnitt gibt es nicht mehr.'); continue; }
      if ((s.eigene || []).length >= MAX_EIGENE) { nein.push(`Mehr als ${MAX_EIGENE} eigene Abschnitte gehen nicht.`); continue; }
      abschnittDazu(s, { id: 'eigen-' + hash(e + wert), name: e || 'Neuer Abschnitt', bausteine: inhaltLesen(wert, e + wert) });
    } else if (art === 'baustein') {
      const ort = bausteinFinden(s, ziel);
      if (!ort) { nein.push('Diesen Baustein gibt es nicht mehr.'); continue; }
      if (e === 'entfernen') ort.liste.splice(ort.liste.indexOf(ort.b), 1);
      else if (['g', 'lage', 'farbe', 'sp', 'stil', 'ziel', 'bild', 'alt', 'bis'].includes(e)) { if (weg) delete ort.b[e]; else ort.b[e] = wert; }
    }
  }
  const { stand, abgelehnt } = saeubern(s, TEXTE);
  return { stand, zeilen: unterschiede(alt || {}, stand, TEXTE), abgelehnt: [...nein, ...abgelehnt] };
}

// Ein neuer eigener Abschnitt kommt vor den Kontakt.
export function abschnittDazu(s, e) {
  const reihe = reihenfolgeVon(s).filter(id => id !== e.id), i = reihe.indexOf('kontakt');
  reihe.splice(i < 0 ? reihe.length : i, 0, e.id);
  s.eigene = [...(s.eigene || []).filter(x => x.id !== e.id), e];
  s.abschnitte = { ...s.abschnitte, reihenfolge: reihe };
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
