// Gestaltung der Website – was sich im Adminbereich unter „Website“ aendern
// laesst und in welchen Grenzen. Vorbild ist der Gestalter der Café-Demo
// (~/Desktop/Gastro, functions/_lib/aussehen.js), zugeschnitten auf diese Seite.
//
// EINE Rechnung fuer alle: der Server (functions/index.js, api/admin/gestaltung)
// und die Oberflaeche (src/app/admin/website, src/lib/sprache.tsx) benutzen
// dieselben Listen, dieselbe Pruefung und dasselbe CSS. Was hier nicht steht,
// laesst sich nicht verstellen – weder von Hand noch ueber den Assistenten.
//
// Gespeichert wird in „einstellungen“ (D1, Key/Value):
//   gestaltung          der Stand (nur Abweichungen vom Gebauten)
//   gestaltung.verlauf  [{ zeit, wunsch, stand }] – fruehere Staende, neueste zuerst
//
// Der Stand:
//   texte     { de|en|es: { pfad: wortlaut } }     pfad wie in src/lib/texte.ts;
//             Kontaktdaten (daten.…) nur unter de, sie gelten in allen Sprachen
//   werte     { schraube: wert }                    SCHRAUBEN unten
//   stellen   { pfad: { groesse, farbe, fett, kursiv, lage, breite, umbruch, aus } }
//   abschnitte{ reihenfolge: [id], aus: [id] }
//   grund     { abschnitt: { oben, unten, farbe, foto, schleier, fokus, fokusTablet, fokusHandy } }
//             fokus = [x, y] in Prozent am Rechner; ohne eigenen Wert gilt das
//             naechstgroessere Geraet. Im Startbereich nur foto und fokus.
//   bilder    { slot: '/bilder/website/<hex>.jpg' }
//   links     { id: 'https://…' | '/seite' | '/#abschnitt' }   LINKS in oeffentlich.js
//   eigene    [{ id: 'eigen-…', name, breite, bausteine[] }]   selbst gebaute Abschnitte
//   geloescht [ … ]                                 die letzten fuenf entfernten davon
//   aktionen  { anlass: { … } }                     siehe aktionen.js
//   recht     { impressum|datenschutz: { bausteine[] } }   eigene Fassung statt recht.js
//   basis     { en|es: { pfad: pruefsumme } }       zu welchem deutschen Wortlaut die
//             Uebersetzung gehoert; „!“ davor = von Hand geschrieben
//
// Bausteine (bausteine.js) tragen ihren deutschen Text selbst; die Fassungen in
// EN und ES stehen unter texte.en['b.<id>'].
import { ARTEN, BAUSTEIN_CSS, BILDPFAD, HEX, artName, bausteinMax, bausteineSaeubern, hash, linkSauber, ohneSteuer, textFelder, textSauber } from './bausteine.js';
import { ANLAESSE, aktionSaeubern, aktionenHeute, alteAktion, anlassName } from './aktionen.js';
import { RECHT } from './recht.js';
import { BILDER, LINKS, heuteBerlin, istDaten, kartenPunkt, mitMarken, textMischen } from './oeffentlich.js';
export { BILDER, LINKS, heuteBerlin, istDaten, mitMarken, textMischen };
export { BILDPFAD, linkSauber };

export const SPRACHEN = ['de', 'en', 'es'];

// ─── Abschnitte der Startseite ───────────────────────────────────────
// rem = gebauter Abstand oben und unten (Tailwind py-16 = 4rem, py-24 = 6rem)
export const ABSCHNITTE = [
  { id: 'leistungen', titel: 'Startbereich', fest: true, oben: true },
  { id: 'demo', titel: 'Demo Zugang', rem: 4 },
  { id: 'ueber-mich', titel: 'Über mich', rem: 6, foto: '/wuerzburg-lower.jpg' },
  { id: 'instagram', titel: 'Instagram', rem: 4 },
  { id: 'projekte', titel: 'Projekte', rem: 4 },
  { id: 'kontakt', titel: 'Kontakt', rem: 6, fest: true },
];
const BEWEGLICH = ABSCHNITTE.filter(a => !a.oben).map(a => a.id);
// Eigene Abschnitte kommen je nach Stand dazu.
export const MAX_EIGENE = 8;
const EIGEN = /^eigen-[a-z0-9]{6}$/;
export const istEigen = id => EIGEN.test(id || '');
export const abschnitteVon = s => [...ABSCHNITTE, ...((s && s.eigene) || []).map(e => ({ id: e.id, titel: e.name, rem: 5, eigen: true }))];
export const reihenfolgeVon = s => (s && s.abschnitte && s.abschnitte.reihenfolge) || [...BEWEGLICH, ...((s && s.eigene) || []).map(e => e.id)];
export const ABSTAND_MAX = 240;

export const GRUENDE = [
  { wert: 'standard', name: 'wie gebaut', css: '' },
  { wert: 'dunkel', name: 'dunkel', css: 'var(--g-grund, #0A0F14)' },
  { wert: 'mittel', name: 'etwas heller', css: 'var(--g-abschnitt, #0E151C)' },
  { wert: 'blau', name: 'ins Blau', css: 'var(--g-tief, #0B1B29)' },
  { wert: 'akzent', name: 'Hauch Akzentfarbe', css: 'color-mix(in srgb, var(--accent) 12%, var(--g-grund, #0A0F14))' },
];

// ─── Schriften ───────────────────────────────────────────────────────
// Nur, was ohnehin mitkommt oder unter /fonts liegt – keine fremden Server.
export const SCHRIFTEN = {
  space: { name: 'Space Grotesk (wie gebaut)', css: 'var(--font-space-grotesk), system-ui, sans-serif' },
  geist: { name: 'Geist – sachlich', css: 'var(--font-geist-sans), system-ui, sans-serif' },
  inter: { name: 'Inter – klar', css: '"G Inter", system-ui, sans-serif', datei: 'inter-latin' },
  playfair: { name: 'Playfair – elegante Serife', css: '"G Playfair", Georgia, serif', datei: 'playfair-latin' },
  georgia: { name: 'Georgia – klassisch', css: 'Georgia, "Times New Roman", serif' },
};
const schriftWerte = Object.entries(SCHRIFTEN).map(([wert, s]) => ({ wert, name: s.name }));

const ECKEN = [
  { wert: 'eckig', name: 'eckig', radius: '2px' },
  { wert: 'leicht', name: 'leicht gerundet', radius: '7px' },
  { wert: 'standard', name: 'wie gebaut', radius: '' },
  { wert: 'rund', name: 'rund', radius: '20px' },
];

// ─── Stellschrauben ──────────────────────────────────────────────────
// art 'prozent': Faktor, 100 = wie gebaut; px = Groesse am Rechner bei 100 –
// angezeigt wird das echte Mass, nie die Prozentzahl.
const proz = (k, gruppe, titel, px, min, max, hinweis = '') => ({ k, gruppe, titel, art: 'prozent', px, min, max, schritt: 5, standard: 100, hinweis });
const wahl = (k, gruppe, titel, werte, standard, hinweis = '') => ({ k, gruppe, titel, art: 'wahl', werte, standard, hinweis });
const farbe = (k, gruppe, titel, standard, hinweis = '') => ({ k, gruppe, titel, art: 'farbe', standard, hinweis });

export const SCHRAUBEN = [
  wahl('start.hintergrund', 'Startbereich', 'Hintergrund', [
    { wert: 'wellen', name: 'Wellen' }, { wert: 'netz', name: 'KI-Netz (früher)' }, { wert: 'ruhig', name: 'ruhige Fläche' },
  ], 'wellen', 'Die Wellen folgen der Akzentfarbe.'),
  wahl('start.tempo', 'Startbereich', 'Bewegung der Wellen', [
    { wert: 'still', name: 'steht' }, { wert: 'ruhig', name: 'ruhig' }, { wert: 'normal', name: 'normal' }, { wert: 'lebhaft', name: 'lebhaft' },
  ], 'normal'),
  { k: 'start.schleier', gruppe: 'Startbereich', titel: 'Abdunklung', art: 'zahl', min: 0, max: 80, schritt: 5, standard: 0, einheit: '%', hinweis: 'Dunkler macht den Text ruhiger, heller zeigt mehr vom Hintergrund.' },
  wahl('start.wechsel', 'Startbereich', 'Bilder wechseln', [
    { wert: 'aus', name: 'nicht von selbst' }, { wert: '4', name: 'alle 4 Sekunden' }, { wert: '6', name: 'alle 6 Sekunden' }, { wert: '9', name: 'alle 9 Sekunden' },
  ], '6'),

  proz('groesse.logo', 'Kopf', 'Logo', 30, 60, 180),
  proz('groesse.menue', 'Kopf', 'Menüpunkte', 14, 80, 150),

  wahl('schrift.ueberschrift', 'Schrift', 'Überschriften', schriftWerte, 'space'),
  wahl('schrift.text', 'Schrift', 'Fließtext', schriftWerte, 'space'),
  { ...proz('groesse.schrift', 'Schrift', 'Grundschrift', 16, 88, 125, 'Alles andere wächst oder schrumpft mit.'), schritt: 1 },
  proz('groesse.start', 'Schrift', 'Überschrift im Startbereich', 44, 60, 160),
  proz('groesse.ueberschrift', 'Schrift', 'Überschriften der Abschnitte', 48, 60, 150),
  proz('groesse.label', 'Schrift', 'Kleine Zeilen darüber', 12, 80, 180),

  farbe('farbe.akzent', 'Farben', 'Akzentfarbe', '#4DA3E0', 'Links, kleine Zeilen, Zeichen – und die Wellen.'),
  farbe('farbe.knopf', 'Farben', 'Knöpfe', '#1B6FA8', 'Mit weißer Schrift darauf.'),
  farbe('farbe.grund', 'Farben', 'Hintergrund', '#0A0F14'),
  farbe('farbe.abschnitt', 'Farben', 'Jeder zweite Abschnitt', '#0E151C'),
  farbe('farbe.karte', 'Farben', 'Karten und Felder', '#141D26'),
  farbe('farbe.text', 'Farben', 'Text', '#F2F5F7'),

  wahl('form.ecken', 'Form', 'Ecken', ECKEN.map(({ wert, name }) => ({ wert, name })), 'standard'),
  { ...proz('abstand.abschnitte', 'Form', 'Luft zwischen Abschnitten', 64, 40, 170), hinweis: 'Für alle Abschnitte. Einzelne stellst du unter „Aufbau“ ein.' },
];
const NACH_SCHRAUBE = new Map(SCHRAUBEN.map(s => [s.k, s]));

export const VORLAGEN = [
  { id: 'ozean', name: 'Ozean', werte: {} },
  { id: 'petrol', name: 'Petrol', werte: { 'farbe.akzent': '#3CC4B6', 'farbe.knopf': '#0F766E', 'farbe.grund': '#08110F', 'farbe.abschnitt': '#0C1816', 'farbe.karte': '#122220' } },
  { id: 'violett', name: 'Violett', werte: { 'farbe.akzent': '#A58FF0', 'farbe.knopf': '#5B3FB0', 'farbe.grund': '#0D0B14', 'farbe.abschnitt': '#13101D', 'farbe.karte': '#1C182A' } },
  { id: 'bernstein', name: 'Bernstein', werte: { 'farbe.akzent': '#F0A94B', 'farbe.knopf': '#A65A12', 'farbe.grund': '#110E0A', 'farbe.abschnitt': '#18140E', 'farbe.karte': '#221C14' } },
  { id: 'graphit', name: 'Graphit', werte: { 'farbe.akzent': '#C3CDD9', 'farbe.knopf': '#475569', 'farbe.grund': '#0B0C0E', 'farbe.abschnitt': '#121417', 'farbe.karte': '#1B1E22' } },
  { id: 'klassisch', name: 'Klassisch', werte: { 'schrift.ueberschrift': 'playfair', 'schrift.text': 'inter', 'form.ecken': 'eckig' } },
];

const NACH_SLOT = new Map(BILDER.map(b => [b.slot, b]));

// ─── Texte: Stellen benennen ─────────────────────────────────────────
const GRUPPE = { nav: 'Menü', hero: 'Startbereich', leistungen: 'Startbereich', geo: 'Startbereich · KI-Suche', demo: 'Demo Zugang', ueber: 'Über mich', instagram: 'Instagram', projekte: 'Projekte', kontakt: 'Kontakt', fuss: 'Fußzeile', aktion: 'Aktion', daten: 'Kontaktdaten' };
const NAME = {
  eyebrow: 'Kleine Zeile', titel: 'Überschrift', titel1: 'Überschrift, erste Zeile', titel2: 'Überschrift, zweite Zeile', text: 'Text', unter: 'Zeile darunter',
  punkte: 'Punkt', ansichten: 'Umschalter', knopf: 'Knopf', anfragen: 'Knopf „Anfragen“', werte: 'Punkt', frage: 'Frage', antwort: 'Antwort', name: 'Name', quellen: 'Quelle',
  tech: 'Schlagwort', folgen: 'Knopf', senden: 'Knopf', linkedin: 'LinkedIn-Link', platz: 'Beispiel im Feld', kopf: 'Kopfzeile', rechte: 'Zeile unten', email: 'Beschriftung E-Mail',
  leistungen: '„Leistungen“', ueberMich: '„Über mich“', projekte: '„Projekte“', kontakt: '„Kontakt“', impressum: '„Impressum“', datenschutz: '„Datenschutz“', maps: 'Karten-Knopf',
  autohaus: 'Auswahl „Autohaus“', cafe: 'Auswahl „Café“', beide: 'Auswahl „Beide“', zustimmung1: 'Hinweis, Anfang', zustimmung2: 'Hinweis, Ende',
  strasse: 'Straße und Hausnummer', ort: 'PLZ und Ort', karte: 'Punkt auf der Karte', instagram: 'Instagram-Name',
  web: 'Art „Webentwicklung“', automatisierung: 'Art „Automatisierung“', online: 'Stand „Online“', inArbeit: 'Stand „In Arbeit“',
  betrieb: 'Feld „Betrieb“', emailFeld: 'Feld „E-Mail“', anliegen: 'Feld „Anliegen“', namePlatz: 'Beispiel im Feld „Name“', betriebPlatz: 'Beispiel im Feld „Betrieb“', emailPlatz: 'Beispiel im Feld „E-Mail“', anliegenPlatz: 'Beispiel im Feld „Anliegen“',
  sendet: 'Knopf, während gesendet wird', gesendet: 'Nach dem Senden, Überschrift', gesendetText: 'Nach dem Senden, Text', nochmal: 'Nach dem Senden, Link', fertigTitel: 'Nach dem Senden, Überschrift', fertigText: 'Nach dem Senden, Text',
  fehler: 'Fehlermeldung', zuViel: 'Meldung bei zu vielen Anfragen', nichtVersandt: 'Meldung, wenn der Versand klemmt',
};
const NAME_GENAU = { 'daten.email': 'E-Mail-Adresse', 'kontakt.name': 'Feld „Name“' };
const EINTRAG = { leistungen: ['Smart Websites', 'Verwaltungsbereich', 'KI als Beschleuniger'] };

export function stelleName(pfad) {
  const teile = pfad.split('.');
  const gruppe = GRUPPE[teile[0]] || teile[0];
  if (NAME_GENAU[pfad]) return { gruppe, name: NAME_GENAU[pfad] };
  let zusatz = '';
  const i = teile.indexOf('eintraege');
  if (i > 0 && teile[i + 1] !== undefined) zusatz = (EINTRAG[teile[0]] || [])[teile[i + 1]] || `Eintrag ${Number(teile[i + 1]) + 1}`;
  if (teile[1] === 'vorteile' || teile[1] === 'beispiele') zusatz = `${teile[1] === 'vorteile' ? 'Karte' : 'Beispiel'} ${Number(teile[2]) + 1}`;
  const letzte = teile[teile.length - 1];
  const name = /^\d+$/.test(letzte) ? `${NAME[teile[teile.length - 2]] || 'Punkt'} ${Number(letzte) + 1}` : NAME[letzte] || letzte;
  return { gruppe: zusatz ? `${gruppe} · ${zusatz}` : gruppe, name };
}

// Alle Textstellen einer Sprache als pfad → wortlaut.
export function flach(objekt, vor = '', aus = {}) {
  for (const [k, v] of Object.entries(objekt)) {
    const p = vor ? `${vor}.${k}` : k;
    if (typeof v === 'string') aus[p] = v;
    else if (v && typeof v === 'object') flach(v, p, aus);
  }
  return aus;
}

// ─── Pruefen ─────────────────────────────────────────────────────────
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const zahl = (v, min, max) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null; };

function wertPruefen(s, v) {
  if (s.art === 'farbe') return HEX.test(v) ? String(v).toUpperCase() : null;
  if (s.art === 'wahl') return s.werte.some(w => w.wert === String(v)) ? String(v) : null;
  return zahl(v, s.min, s.max);
}

// Laenger als noetig wird kein Text: das Dreifache des Gebauten, mindestens 60 –
// Saetze, in denen Adressen stehen koennen, mindestens 300.
export const maxLaenge = (gebaut, pfad = '') => Math.min(700, Math.max(mitMarken(pfad) ? 300 : 60, (gebaut || '').length * 3));
// Kontaktdaten: eine Zeile, nie leer; Adresse und Kartenpunkt muessen stimmen.
export function datenFehler(pfad, wort) {
  if (!wort.trim()) return 'Fehlt noch.';
  if (pfad === 'daten.email' && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(wort.trim())) return 'Die Adresse ist noch nicht vollständig.';
  if (pfad === 'daten.karte' && !kartenPunkt(wort)) return 'Zwei Zahlen mit Komma, zum Beispiel 49.7897, 9.9274.';
  return '';
}

// ─── Bausteine im Stand ──────────────────────────────────────────────
const OHNE_UHR = ARTEN.map(a => a.art).filter(a => a !== 'zaehler');

// Wo ein Baustein steht: { b, liste, art: 'abschnitt'|'aktion', id, titel }
export function bausteinFinden(s, kennung) {
  for (const e of (s && s.eigene) || []) { const b = e.bausteine.find(x => x.id === kennung); if (b) return { b, liste: e.bausteine, art: 'abschnitt', id: e.id, titel: e.name }; }
  for (const [id, a] of Object.entries((s && s.aktionen) || {})) { const b = a.bausteine.find(x => x.id === kennung); if (b) return { b, liste: a.bausteine, art: 'aktion', id, titel: anlassName(id) }; }
  return null;
}
// Alle Texte darin: pfad → { de, max, gruppe, name }
export function bausteinTexte(s, auchGeloeschte = false) {
  const aus = new Map();
  const rein = (gruppe, liste) => { for (const b of liste) for (const [p, feld] of textFelder(b)) aus.set(p, { de: b[feld] || '', max: feld === 'x' ? bausteinMax(b.art) : 80, gruppe, name: feld === 'ende' ? 'Countdown, am Ende' : artName(b.art) }); };
  for (const e of (s && s.eigene) || []) rein(e.name, e.bausteine);
  for (const { id, name } of ANLAESSE) if (s && s.aktionen && s.aktionen[id]) rein('Aktion · ' + name, s.aktionen[id].bausteine);
  if (auchGeloeschte) for (const e of (s && s.geloescht) || []) rein(e.name, e.bausteine);
  return aus;
}

// ─── Uebersetzungen ──────────────────────────────────────────────────
// Nur fuer Vorlesehilfen oder zurzeit nirgends zu sehen – taucht in den Listen nicht auf.
export const UNSICHTBAR = /^(hero\.(eyebrow|knopf)|leistungen\.titel|geo\.(punkte\.\d|aria)|ueber\.linkedinAria|instagram\.ansehen|kontakt\.karte|fuss\.text|aktion\.zu)$/;

// Jede Textstelle mit ihrer Fassung in „sp“ und deren Zustand:
//   gebaut    nichts geaendert           ok        passt zum deutschen Text
//   fehlt     noch keine Fassung         veraltet  der deutsche Text ist neuer
//   „hand“ sagt dazu, ob sie von Hand geschrieben ist.
export function uebersetzungen(s, TEXTE, sp) {
  const de = flach(TEXTE.de), da = flach(TEXTE[sp]), t = (s && s.texte) || {}, eigenDe = t.de || {}, eigen = t[sp] || {}, basis = ((s && s.basis) || {})[sp] || {}, aus = [];
  for (const [k, gebautDe] of Object.entries(de)) {
    if (istDaten(k)) continue;
    const text = eigenDe[k] ?? gebautDe, b = basis[k], n = stelleName(k);
    let status = 'gebaut', hand = false;
    if (b) { hand = b[0] === '!'; status = b.replace('!', '') === hash(text) ? 'ok' : 'veraltet'; }
    else if (eigen[k] !== undefined) { status = 'ok'; hand = eigenDe[k] === undefined; }
    else if (eigenDe[k] !== undefined) status = 'fehlt';
    aus.push({ k, gruppe: n.gruppe, name: n.name, de: text, wort: eigen[k] ?? da[k], status, hand, max: maxLaenge(gebautDe, k), unsichtbar: UNSICHTBAR.test(k) });
  }
  for (const [k, x] of bausteinTexte(s)) {
    if (!x.de.trim()) continue;
    const b = basis[k], hat = eigen[k] !== undefined;
    aus.push({ k, gruppe: x.gruppe, name: x.name, de: x.de, wort: eigen[k] ?? '', status: !hat ? 'fehlt' : b && b.replace('!', '') !== hash(x.de) ? 'veraltet' : 'ok', hand: !!b && b[0] === '!', max: Math.round(x.max * 1.5), unsichtbar: false });
  }
  return aus;
}
// Eine Fassung eintragen und merken, zu welchem deutschen Text sie gehoert.
export function uebersetzungSetzen(s, sp, k, wort, TEXTE, hand = false) {
  const block = k.startsWith('b.'), de = block ? (bausteinTexte(s).get(k) || {}).de : ((s.texte || {}).de || {})[k] ?? flach(TEXTE.de)[k];
  if (de === undefined) return;
  s.texte = s.texte || {}; s.basis = s.basis || {};
  const t = (s.texte[sp] = s.texte[sp] || {}), b = (s.basis[sp] = s.basis[sp] || {});
  if (!block && wort === flach(TEXTE[sp])[k]) delete t[k]; else t[k] = wort;
  b[k] = (hand ? '!' : '') + hash(de);
}

// Einen Text aendern, egal in welcher Sprache. Wird der deutsche geaendert,
// merkt sich der Stand vorher, zu welchem Wortlaut die Uebersetzungen gehoeren –
// so faellt auf, dass sie jetzt veraltet sind.
export function textSetzen(s, sp, k, wort, TEXTE, hand = true) {
  if (istDaten(k)) sp = 'de';
  if (sp !== 'de') { uebersetzungSetzen(s, sp, k, wort, TEXTE, hand); return; }
  const block = k.startsWith('b.'), gebaut = flach(TEXTE.de)[k], ort = block && bausteinFinden(s, k.split('.')[1]);
  if (block ? !ort : gebaut === undefined) return;
  const feld = k.endsWith('.ende') ? 'ende' : 'x', vorher = block ? ort.b[feld] || '' : ((s.texte || {}).de || {})[k] ?? gebaut;
  for (const x of ['en', 'es']) if (((s.texte || {})[x] || {})[k] !== undefined && !((s.basis || {})[x] || {})[k]) { s.basis = s.basis || {}; (s.basis[x] = s.basis[x] || {})[k] = hash(vorher); }
  if (block) { ort.b[feld] = wort; return; }
  s.texte = s.texte || {};
  const de = (s.texte.de = s.texte.de || {});
  if (wort === gebaut) delete de[k]; else de[k] = wort;
}

// Was davon Besucher bekommen: ohne Entwuerfe, Geloeschtes und Aktionen, die
// gerade nicht laufen. „aktion“ ist die, die sich heute zeigt.
export function oeffentlich(s, heute) {
  const { basis, geloescht, recht, aktionen, ...z } = s || {}, [aktion = ''] = aktionenHeute(aktionen, heute), weg = (z.abschnitte || {}).aus || [];
  if (z.eigene) z.eigene = z.eigene.filter(e => !weg.includes(e.id));
  if (z.eigene && !z.eigene.length) delete z.eigene;
  if (aktion) z.aktionen = { [aktion]: aktionen[aktion] };
  const da = bausteinTexte(z);
  if (z.texte) z.texte = Object.fromEntries(Object.entries(z.texte).map(([sp, t]) => [sp, Object.fromEntries(Object.entries(t).filter(([p]) => !p.startsWith('b.') || da.has(p)))]));
  return { stand: z, aktion };
}

// Bringt einen beliebigen Stand in Form. TEXTE sind die gebauten Texte
// (src/lib/texte.ts) – nur Stellen, die es dort gibt, werden angenommen.
export function saeubern(roh, TEXTE) {
  let r = obj(roh);
  const aus = { texte: {}, werte: {}, stellen: {}, abschnitte: {}, grund: {}, bilder: {}, links: {}, eigene: [], geloescht: [], aktionen: {}, recht: {}, basis: {} };
  const abgelehnt = [];
  const gebaut = flach(TEXTE.de);
  if (Object.keys(obj(r.aktion)).length && !r.aktionen) {
    const alt = alteAktion(r), t = obj(r.texte);
    r = { ...r, aktionen: { sonstiges: alt.aktion }, texte: { ...t, en: { ...t.en, ...alt.texte.en }, es: { ...t.es, ...alt.texte.es } } };
  }

  // Zuerst alles aus Bausteinen: davon haengt ab, welche Abschnitte und
  // Uebersetzungen es gibt.
  const gesehen = new Set(), ids = new Set();
  for (const [k, max] of [['eigene', MAX_EIGENE], ['geloescht', 5]]) {
    for (const [i, e] of (Array.isArray(r[k]) ? r[k] : []).map(obj).entries()) {
      if (aus[k].length >= max) break;
      const id = istEigen(e.id) ? e.id : 'eigen-' + hash(k + i + JSON.stringify(e));
      if (ids.has(id)) continue;
      ids.add(id);
      aus[k].push({ id, name: ohneSteuer(e.name || '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Abschnitt', ...(['schmal', 'breit'].includes(e.breite) ? { breite: e.breite } : {}), bausteine: bausteineSaeubern(e.bausteine, { gesehen }) });
    }
  }
  for (const { id } of ANLAESSE) if (obj(r.aktionen)[id]) aus.aktionen[id] = aktionSaeubern(r.aktionen[id], gesehen);
  for (const art of Object.keys(RECHT)) {
    const e = obj(obj(r.recht)[art]);
    if (!Array.isArray(e.bausteine)) continue;
    const bausteine = bausteineSaeubern(e.bausteine, { arten: OHNE_UHR, max: 80 });
    if (JSON.stringify(bausteine) !== JSON.stringify(bausteineSaeubern(RECHT[art].bausteine, { arten: OHNE_UHR, max: 80 }))) aus.recht[art] = { bausteine };
  }
  const inBausteinen = bausteinTexte(aus, true);
  const bewegt = [...BEWEGLICH, ...aus.eigene.map(e => e.id)], abschnitte = new Map(abschnitteVon(aus).map(a => [a.id, a]));

  for (const sp of SPRACHEN) {
    const basis = flach(TEXTE[sp]), ziel = {};
    for (const [p, w] of Object.entries(obj(obj(r.texte)[sp]))) {
      if (p.startsWith('b.')) {                        // Uebersetzung eines Bausteins
        const b = sp !== 'de' && inBausteinen.get(p);
        if (b && String(w ?? '').trim()) ziel[p] = textSauber(w, Math.round(b.max * 1.5));
        continue;
      }
      if (/^aktion\.(titel|text|knopf)$/.test(p)) continue;   // gab es bis Dezember 2026
      if (!(p in basis)) { abgelehnt.push(`Unbekannte Textstelle „${p}“.`); continue; }
      if (istDaten(p)) {
        const t = ohneSteuer(String(w ?? '')).replace(/\s+/g, ' ').trim().slice(0, maxLaenge(gebaut[p]));
        if (sp !== 'de' || t === gebaut[p]) continue;
        const f = datenFehler(p, t);
        if (f) abgelehnt.push(`${stelleName(p).name}: ${f}`); else ziel[p] = t;
        continue;
      }
      const t = ohneSteuer(String(w ?? '').replace(/\r\n?/g, '\n')).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').slice(0, maxLaenge(gebaut[p], p));
      // Leerzeichen am Rand sind bei zusammengesetzten Saetzen Absicht.
      const wort = /^\s|\s$/.test(basis[p]) ? t : t.trim();
      if (wort !== basis[p]) ziel[p] = wort;
    }
    if (Object.keys(ziel).length) aus.texte[sp] = ziel;
  }
  for (const sp of ['en', 'es']) {
    const z = {};
    for (const [p, h] of Object.entries(obj(obj(r.basis)[sp]))) {
      if (!/^!?[a-z0-9]{6}$/.test(h)) continue;
      const hat = (aus.texte[sp] || {})[p] !== undefined;
      if (inBausteinen.has(p) ? hat : p in gebaut && (hat || (aus.texte.de || {})[p] !== undefined)) z[p] = h;
    }
    if (Object.keys(z).length) aus.basis[sp] = z;
  }

  for (const [k, v] of Object.entries(obj(r.werte))) {
    const s = NACH_SCHRAUBE.get(k);
    if (!s) { abgelehnt.push(`Unbekannte Einstellung „${k}“.`); continue; }
    const w = wertPruefen(s, v);
    if (w === null) abgelehnt.push(`„${s.titel}“: ${String(v).slice(0, 30)} geht nicht.`);
    else if (String(w).toUpperCase() !== String(s.standard).toUpperCase()) aus.werte[k] = w;
  }

  for (const [p, v] of Object.entries(obj(r.stellen))) {
    if (!(p in gebaut) && !/^(projekte\.eintraege|ueber\.vorteile)\.\d+$/.test(p)) continue;
    const e = obj(v), z = {};
    const g = zahl(e.groesse, 40, 300); if (g !== null && g !== 100 && e.groesse != null) z.groesse = g;
    const b = zahl(e.breite, 20, 100); if (b !== null && b !== 100 && e.breite != null) z.breite = b;
    if (HEX.test(e.farbe || '')) z.farbe = e.farbe.toUpperCase();
    if (e.fett === true || e.fett === false) z.fett = e.fett;
    if (e.kursiv === true) z.kursiv = true;
    if (['links', 'mitte', 'rechts'].includes(e.lage)) z.lage = e.lage;
    if (e.umbruch === false) z.umbruch = false;
    if (e.aus === true) z.aus = true;
    if (Object.keys(z).length) aus.stellen[p] = z;
  }

  const ab = obj(r.abschnitte);
  if (Array.isArray(ab.reihenfolge)) {
    const reihe = [...new Set(ab.reihenfolge.filter(id => bewegt.includes(id)))];
    for (const id of bewegt) if (!reihe.includes(id)) reihe.push(id);
    if (reihe.join() !== bewegt.join()) aus.abschnitte.reihenfolge = reihe;
  }
  if (Array.isArray(ab.aus)) {
    const weg = [...new Set(ab.aus)].filter(id => abschnitte.has(id) && !abschnitte.get(id).fest);
    if (weg.length) aus.abschnitte.aus = weg;
  }

  for (const [id, v] of Object.entries(obj(r.grund))) {
    const a = abschnitte.get(id);
    if (!a) continue;
    const e = obj(v), z = {};
    for (const seite of a.oben ? [] : ['oben', 'unten']) if (e[seite] != null) { const n = zahl(e[seite], 0, ABSTAND_MAX); if (n !== null && n !== a.rem * 16) z[seite] = n; }
    if (!a.oben && e.farbe && e.farbe !== 'standard' && (GRUENDE.some(g => g.wert === e.farbe) || HEX.test(e.farbe))) z.farbe = e.farbe;
    if (e.foto === 'aus' && a.foto) z.foto = 'aus';
    else if (e.foto && BILDPFAD.test(e.foto)) z.foto = e.foto;
    if (!a.oben && e.schleier != null) { const n = zahl(e.schleier, 20, 95); if (n !== null && n !== 86) z.schleier = n; }
    // Ohne Foto gibt es keinen Ausschnitt; 50/50 am Rechner ist ohnehin gebaut.
    if (z.foto ? z.foto !== 'aus' : a.foto) for (const k of FOKUS) {
      if (!Array.isArray(e[k])) continue;
      const x = zahl(e[k][0], 0, 100), y = zahl(e[k][1], 0, 100);
      if (x !== null && y !== null && (k !== 'fokus' || x !== 50 || y !== 50)) z[k] = [x, y];
    }
    if (Object.keys(z).length) aus.grund[id] = z;
  }

  for (const [slot, pfad] of Object.entries(obj(r.bilder))) {
    if (!NACH_SLOT.has(slot) || !BILDPFAD.test(pfad)) abgelehnt.push('Ein Bild ließ sich nicht einsetzen.');
    else if (pfad !== NACH_SLOT.get(slot).bild) aus.bilder[slot] = pfad;
  }
  for (const l of LINKS) { const w = linkSauber(obj(r.links)[l.id]).replace(/^#/, '/#'); if (w && w !== l.standard) aus.links[l.id] = w; }

  for (const k of Object.keys(aus)) if (!Object.keys(aus[k]).length) delete aus[k];
  return { stand: aus, abgelehnt };
}

// Halb getippte Kontaktdaten und Linkziele: saeubern laesst sie weg, und dann
// stuende wieder das Gebaute da. Der Gestalter speichert deshalb erst, wenn sie stimmen.
export function unfertig(s) {
  for (const [p, w] of Object.entries(((s && s.texte) || {}).de || {})) if (istDaten(p)) { const f = datenFehler(p, w); if (f) return `${stelleName(p).name}: ${f}`; }
  for (const l of LINKS) { const w = ((s && s.links) || {})[l.id]; if (w && !linkSauber(w)) return `Link „${l.titel}“: Die Adresse ist noch nicht vollständig.`; }
  return '';
}

export const istLeer = s => !s || !Object.keys(s).length;


// ─── CSS ─────────────────────────────────────────────────────────────
const LAGE = { links: 'left', mitte: 'center', rechts: 'right' };
// Pixel am Rechner → fliessend: am Handy etwas weniger (bis 62 %).
const fliessend = v => `clamp(${Math.round(v * 0.62)}px, ${Math.round(v / 11 * 100) / 100}vw, ${v}px)`;
const attr = p => `[data-t="${p}"]`;
// Ausschnitt je Geraet: [x, y] oder, ohne eigenen Wert, vom naechstgroesseren.
const FOKUS = ['fokus', 'fokusTablet', 'fokusHandy'];
export function fokusVon(e, geraet = 'rechner') {
  const k = { rechner: FOKUS.slice(0, 1), tablet: FOKUS.slice(0, 2), handy: FOKUS }[geraet].findLast(x => e && e[x]);
  return k ? e[k] : [50, 50];
}
const lage = ([x, y]) => `${x}% ${y}%`;
const fokusKlein = (wo, e) => [['fokusTablet', 1024], ['fokusHandy', 640]].filter(([k]) => e[k]).map(([k, b]) => `@media(max-width:${b}px){${wo}{background-position:${lage(e[k])}}}`);

export function gestaltungCss(s, { entwurf = false } = {}) {
  if (istLeer(s)) return '';
  const w = s.werte || {}, r = [], wurzel = [];
  const f = k => (w[k] === undefined ? null : w[k] / 100);

  // Farben: als Variablen auf der Wurzel und in den Flaechen, die sie selbst setzen.
  const grund = w['farbe.grund'], abschnitt = w['farbe.abschnitt'], karte = w['farbe.karte'], text = w['farbe.text'];
  if (w['farbe.akzent']) wurzel.push(`--accent:${w['farbe.akzent']}`, `--accent-soft:color-mix(in srgb, ${w['farbe.akzent']} 14%, transparent)`);
  if (w['farbe.knopf']) wurzel.push(`--accent-2:${w['farbe.knopf']}`);
  if (grund) wurzel.push(`--g-grund:${grund}`, `--bg:${grund}`);
  if (abschnitt) wurzel.push(`--g-abschnitt:${abschnitt}`);
  if (grund || abschnitt) wurzel.push(`--g-tief:color-mix(in srgb, var(--accent) 10%, ${grund || '#0A0F14'})`);
  const flaeche = [];
  if (karte) flaeche.push(`--surface:${karte}`, `--surface-2:color-mix(in srgb, ${karte} 90%, white)`, `--border:color-mix(in srgb, ${karte} 78%, white)`);
  if (text) flaeche.push(`--fg:${text}`, `--fg-muted:color-mix(in srgb, ${text} 72%, ${grund || '#0A0F14'})`, `--fg-subtle:color-mix(in srgb, ${text} 48%, ${grund || '#0A0F14'})`);
  const ecken = ECKEN.find(e => e.wert === w['form.ecken']);
  if (ecken && ecken.radius) wurzel.push(`--radius:${ecken.radius}`);

  for (const [k, variable] of [['schrift.ueberschrift', '--font-display'], ['schrift.text', '--font-body']]) {
    const sch = SCHRIFTEN[w[k]];
    if (!sch) continue;
    wurzel.push(`${variable}:${sch.css}`);
    if (sch.datei) r.push(`@font-face{font-family:${sch.css.split(',')[0]};src:url(/fonts/${sch.datei}.woff2) format("woff2");font-weight:100 900;font-display:swap}`);
  }
  if (wurzel.length) r.push(`:root{${wurzel.join(';')}}`);
  if (flaeche.length) r.push(`:root,.surface-base,.surface-alt,.surface-tief{${flaeche.join(';')}}`);
  if (grund) r.push(`.surface-base{--bg:${grund}}`);
  if (abschnitt) r.push(`.surface-alt{--bg:${abschnitt}}`);
  if (grund || abschnitt) r.push('.surface-tief{--bg:var(--g-tief)}');

  // Groessen: „zoom“ skaliert Schrift samt Abstaenden und bricht am Handy
  // genauso um wie gebaut – ein fester Pixelwert taete das nicht.
  if (f('groesse.schrift')) r.push(`html{font-size:${w['groesse.schrift']}%}`);
  if (f('groesse.logo')) r.push(`.kopf-logo{zoom:${f('groesse.logo')}}`);
  if (f('groesse.menue')) r.push(`header nav,header .sprachwahl{zoom:${f('groesse.menue')}}`);
  if (f('groesse.start')) r.push(`.slider-titel{zoom:${f('groesse.start')}}`);
  if (f('groesse.ueberschrift')) r.push(`main h2{zoom:${f('groesse.ueberschrift')}}`);
  if (f('groesse.label')) r.push(`main .eyebrow{zoom:${f('groesse.label')}}`);

  // Startbereich. Das Standbild unter den Wellen ist blau – mit eigener
  // Akzentfarbe weicht es der Grundflaeche, sonst blitzt es beim Laden auf.
  if (w['farbe.akzent'] || grund) r.push('.hero-photo{background-image:none}');
  if (w['start.hintergrund'] === 'netz') r.push('.hero-photo{background:linear-gradient(rgba(10,15,20,.55),rgba(10,15,20,.7)),url(/ki-netz.jpg?v=1) center/cover no-repeat}.hero-wellen{display:none}');
  if (w['start.hintergrund'] === 'ruhig') r.push('.hero-photo{background:var(--g-grund,#0A0F14)}.hero-wellen{display:none}');
  const start = (s.grund || {}).leistungen || {};
  if (start.foto) r.push(`.hero-photo{background:var(--g-grund,#0A0F14) url(${start.foto}) ${lage(fokusVon(start))}/cover no-repeat}`, ...fokusKlein('.hero-photo', start), '.hero-wellen{display:none}');
  if (w['start.schleier']) r.push(`.hero-photo::before{content:"";position:absolute;inset:0;z-index:1;background:rgba(10,15,20,${w['start.schleier'] / 100})}`);

  // Abschnitte: Reihenfolge, Abstand, Hintergrund
  if (s.eigene || s.aktionen) r.push(BAUSTEIN_CSS);
  const luft = f('abstand.abschnitte'), g = s.grund || {};
  for (const a of abschnitteVon(s)) {
    if (a.oben) continue;
    const e = g[a.id] || {}, z = [];
    for (const [seite, css] of [['oben', 'padding-top'], ['unten', 'padding-bottom']]) {
      if (e[seite] != null) z.push(`${css}:${fliessend(e[seite])}`);
      else if (luft) z.push(`${css}:${Math.round(a.rem * luft * 100) / 100}rem`);
    }
    if (e.farbe) { const gr = GRUENDE.find(x => x.wert === e.farbe); const c = gr ? gr.css : e.farbe; z.push(`--bg:${c}`, `background:${c}`); }
    if (e.foto && e.foto !== 'aus' && !a.foto) {
      const d = (e.schleier ?? 86) / 100;
      z.push(`background:linear-gradient(rgba(10,15,20,${d}),rgba(10,15,20,${d})),url(${e.foto}) ${lage(fokusVon(e))}/cover no-repeat`);
    }
    if (z.length) r.push(`#${a.id}{${z.join(';')}}`);
    if (e.foto && e.foto !== 'aus' && !a.foto) r.push(...fokusKlein('#' + a.id, e));
    if (e.farbe || (e.foto && e.foto !== 'aus')) r.push(`#${a.id} .abschnitt-wellen{display:none}`);   // eigene Wahl statt der Wellen
    if (a.foto && (e.foto || e.schleier != null || FOKUS.some(k => e[k]))) {
      if (e.foto === 'aus') r.push(`#${a.id} .projekte-bg{display:none}`);
      else { const d = (e.schleier ?? 86) / 100; r.push(`#${a.id} .projekte-bg{background-image:linear-gradient(rgba(14,21,28,${d}),rgba(14,21,28,${d})),url(${e.foto || a.foto});background-position:${lage(fokusVon(e))}${e.foto ? ';filter:none' : ''}}`, ...fokusKlein(`#${a.id} .projekte-bg`, e)); }
    }
  }
  const reihe = s.abschnitte && s.abschnitte.reihenfolge;
  if (reihe) r.push('main{display:flex;flex-direction:column}main>*{width:100%}', ...reihe.map((id, i) => `#${id}{order:${i + 1}}`));

  // Einzelne Stellen
  for (const [p, e] of Object.entries(s.stellen || {})) {
    const z = [];
    if (e.groesse) z.push(`zoom:${e.groesse / 100}`);
    if (e.farbe) z.push(`color:${e.farbe}!important`);
    if (e.fett !== undefined) z.push(`font-weight:${e.fett ? 700 : 400}!important`);
    if (e.kursiv) z.push('font-style:italic');
    if (e.lage) z.push(`text-align:${LAGE[e.lage]}`);
    if (e.breite) z.push(`max-width:${e.breite}%!important`);
    if (e.umbruch === false) z.push('white-space:nowrap');
    if (z.length) r.push(`${attr(p)}{${z.join(';')}}`);
    // Ausgeblendetes bleibt im Gestalter sichtbar – blass, damit man es wieder anklicken kann.
    if (e.aus) r.push(entwurf ? `${attr(p)}{opacity:.28!important;outline:1px dashed currentColor;outline-offset:3px}` : `${attr(p)}{display:none!important}`);
  }
  // Selbst gesetzte Zeilenumbrueche
  const umbruch = new Set(SPRACHEN.flatMap(sp => Object.entries((s.texte || {})[sp] || {}).filter(([, t]) => t.includes('\n')).map(([p]) => p)));
  if (umbruch.size) r.push(`${[...umbruch].map(attr).join(',')}{white-space:pre-line}`);
  return r.join('\n');
}

// ─── Lesbarkeit ──────────────────────────────────────────────────────
function leucht(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [a, b, c] = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * a + 0.7152 * b + 0.0722 * c;
}
export function kontrast(a, b) { const [x, y] = [leucht(a), leucht(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }

export function warnungen(s) {
  const w = (s && s.werte) || {}, v = k => w[k] || NACH_SCHRAUBE.get(k).standard, aus = [];
  if (kontrast(v('farbe.text'), v('farbe.grund')) < 4.5) aus.push('Der Text hebt sich kaum vom Hintergrund ab.');
  if (kontrast(v('farbe.text'), v('farbe.karte')) < 4.5) aus.push('Der Text auf Karten ist schwer zu lesen.');
  if (kontrast(v('farbe.akzent'), v('farbe.grund')) < 3) aus.push('Die Akzentfarbe ist auf dem Hintergrund schwer zu lesen.');
  if (kontrast('#FFFFFF', v('farbe.knopf')) < 4) aus.push('Weiße Schrift auf den Knöpfen ist schwer zu lesen – eine dunklere Farbe hilft.');
  for (const [p, e] of Object.entries((s && s.stellen) || {})) if (e.farbe && !e.aus && kontrast(e.farbe, v('farbe.grund')) < 3) aus.push(`„${stelleName(p).name}“ (${stelleName(p).gruppe}): Die Farbe ist auf dunklem Grund schwer zu lesen.`);
  return aus;
}

// ─── In Worte fassen (Assistent, Verlauf) ────────────────────────────
export function wertText(k, v) {
  const s = NACH_SCHRAUBE.get(k);
  if (!s) return String(v);
  const x = v === undefined ? s.standard : v;
  if (s.art === 'wahl') return (s.werte.find(w => w.wert === x) || {}).name || String(x);
  if (s.art === 'prozent') return `${Math.round(s.px * x / 100)} px`;
  return `${x}${s.einheit ? ' ' + s.einheit : ''}`;
}
export const schraube = k => NACH_SCHRAUBE.get(k) || null;

// Was sich zwischen zwei Staenden getan hat, in kurzen Zeilen.
export function unterschiede(alt, neu, TEXTE) {
  const a = alt || {}, b = neu || {}, z = [];
  const de = flach(TEXTE.de), ta = (a.texte || {}).de || {}, tb = (b.texte || {}).de || {};
  for (const p of new Set([...Object.keys(ta), ...Object.keys(tb)])) if ((ta[p] ?? de[p]) !== (tb[p] ?? de[p])) { const n = stelleName(p); z.push(`Text „${n.name}“ (${n.gruppe})`); }
  const wa = a.werte || {}, wb = b.werte || {};
  for (const s of SCHRAUBEN) if (String(wa[s.k] ?? s.standard) !== String(wb[s.k] ?? s.standard)) z.push(`${s.titel}: ${wertText(s.k, wb[s.k])}`);
  for (const p of new Set([...Object.keys(a.stellen || {}), ...Object.keys(b.stellen || {})])) if (JSON.stringify((a.stellen || {})[p]) !== JSON.stringify((b.stellen || {})[p])) z.push(`Darstellung „${stelleName(p).name}“ (${stelleName(p).gruppe})`);
  const reihe = (s, o) => reihenfolgeVon(s).filter(id => reihenfolgeVon(o).includes(id)).join();      // nur, was es vorher und nachher gibt
  if (reihe(a, b) !== reihe(b, a)) z.push('Reihenfolge der Abschnitte');
  const oa = (a.abschnitte || {}).aus || [], ob = (b.abschnitte || {}).aus || [];
  const ea = new Map((a.eigene || []).map(e => [e.id, e])), eb = new Map((b.eigene || []).map(e => [e.id, e]));
  for (const [id, e] of eb) if (!ea.has(id)) z.push(`Neuer Abschnitt „${e.name}“`); else if (JSON.stringify(ea.get(id)) !== JSON.stringify(e)) z.push(`Abschnitt „${e.name}“ geändert`);
  for (const [id, e] of ea) if (!eb.has(id)) z.push(`Abschnitt „${e.name}“ entfernt`);
  const alle = abschnitteVon(b);
  for (const x of alle) if (oa.includes(x.id) !== ob.includes(x.id)) z.push(`Abschnitt „${x.titel}“ ${ob.includes(x.id) ? 'ausgeblendet' : 'eingeblendet'}`);
  for (const x of alle) if (JSON.stringify((a.grund || {})[x.id]) !== JSON.stringify((b.grund || {})[x.id])) z.push(x.oben ? 'Hintergrundfoto im Startbereich' : `Hintergrund oder Abstand „${x.titel}“`);
  for (const x of BILDER) if ((a.bilder || {})[x.slot] !== (b.bilder || {})[x.slot]) z.push(`Bild „${x.titel}“`);
  for (const x of LINKS) if ((a.links || {})[x.id] !== (b.links || {})[x.id]) z.push(`Link „${x.titel}“`);
  for (const { id, name } of ANLAESSE) {
    const x = (a.aktionen || {})[id], y = (b.aktionen || {})[id];
    if (JSON.stringify(x) !== JSON.stringify(y)) z.push(`Aktion ${name} ${!!(x && x.an) !== !!(y && y.an) ? (y && y.an ? 'eingeschaltet' : 'ausgeschaltet') : 'geändert'}`);
  }
  for (const art of Object.keys(RECHT)) if (JSON.stringify((a.recht || {})[art]) !== JSON.stringify((b.recht || {})[art])) z.push(`${RECHT[art].titel} ${(b.recht || {})[art] ? 'geändert' : 'wie gebaut'}`);
  const vorher = bausteinTexte(a), nachher = bausteinTexte(b);
  for (const [sp, name] of [['en', 'Englisch'], ['es', 'Spanisch']]) {
    const x = (a.texte || {})[sp] || {}, y = (b.texte || {})[sp] || {}, n = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(p => x[p] !== y[p] && (!p.startsWith('b.') || (vorher.has(p) && nachher.has(p)))).length;
    if (n) z.push(`${name}: ${n} ${n === 1 ? 'Text' : 'Texte'}`);
  }
  return z;
}

// ─── Datenbank ───────────────────────────────────────────────────────
const lesen = t => { try { return JSON.parse(t); } catch { return null; } };
const MAX_VERLAUF = 40;

export async function standLesen(db) {
  const z = await db.prepare("SELECT wert, geaendert FROM einstellungen WHERE schluessel = 'gestaltung'").first();
  return { stand: (z && lesen(z.wert)) || {}, version: (z && z.geaendert) || '' };
}
export async function verlaufLesen(db) {
  const z = await db.prepare("SELECT wert FROM einstellungen WHERE schluessel = 'gestaltung.verlauf'").first();
  const v = z && lesen(z.wert);
  return Array.isArray(v) ? v : [];
}
const setzen = (db, k, wert, zeit) => db.prepare(
  'INSERT INTO einstellungen (schluessel, wert, geaendert) VALUES (?, ?, ?) ON CONFLICT(schluessel) DO UPDATE SET wert = excluded.wert, geaendert = excluded.geaendert',
).bind(k, JSON.stringify(wert), zeit);

export async function standSchreiben(db, neu, wunsch = '') {
  const [{ stand: alt }, verlauf] = await Promise.all([standLesen(db), verlaufLesen(db)]);
  const zeit = new Date().toISOString();
  if (JSON.stringify(alt) === JSON.stringify(neu)) return { geaendert: false };
  verlauf.unshift({ zeit, wunsch: String(wunsch).slice(0, 200), stand: alt });
  // Eine Zeile der Datenbank fasst 2 MB – bei grossen Staenden bleiben weniger im Verlauf.
  verlauf.length = Math.min(verlauf.length, MAX_VERLAUF);
  while (verlauf.length > 1 && JSON.stringify(verlauf).length > 700e3) verlauf.pop();
  await db.batch([setzen(db, 'gestaltung', neu, zeit), setzen(db, 'gestaltung.verlauf', verlauf, zeit)]);
  return { geaendert: true, version: zeit };
}
export async function standZurueck(db) {
  const verlauf = await verlaufLesen(db);
  const letzter = verlauf.shift();
  if (!letzter) return false;
  const zeit = new Date().toISOString();
  await db.batch([setzen(db, 'gestaltung', letzter.stand || {}, zeit), setzen(db, 'gestaltung.verlauf', verlauf, zeit)]);
  return true;
}
