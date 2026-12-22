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
//   texte     { de|en|es: { pfad: wortlaut } }     pfad wie in src/lib/texte.ts
//   werte     { schraube: wert }                    SCHRAUBEN unten
//   stellen   { pfad: { groesse, farbe, fett, kursiv, lage, breite, umbruch, aus } }
//   abschnitte{ reihenfolge: [id], aus: [id] }
//   grund     { abschnitt: { oben, unten, farbe, foto, schleier, fokus } }
//   bilder    { slot: '/bilder/website/<hex>.jpg' }
//   links     { id: 'https://…' }
//   aktion    { an, art, von, bis, ziel, bild }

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
const NACH_ABSCHNITT = new Map(ABSCHNITTE.map(a => [a.id, a]));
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
  { k: 'start.schleier', gruppe: 'Startbereich', titel: 'Abdunklung', art: 'zahl', min: 0, max: 80, schritt: 5, standard: 0, einheit: '%', hinweis: 'Dunkler macht den Text ruhiger, heller zeigt mehr vom Wasser.' },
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

// ─── Bilder ──────────────────────────────────────────────────────────
// Slot → gebautes Bild. „form“ ist das Seitenverhaeltnis, in dem das Bild auf
// der Seite steht – die Bildbearbeitung schlaegt genau diesen Zuschnitt vor.
const L = n => `/leistungen/${n}.jpg`;
export const BILDER = [
  ...[
    ['web-start', 'Autohaus, Startseite'], ['handy-start', 'Autohaus am Handy'], ['web-autohaus2', 'Autohaus, zweites Design'], ['handy-autohaus2', 'Zweites Design am Handy'],
    ['web-fahrzeuge', 'Fahrzeuge'], ['handy-fahrzeuge', 'Fahrzeuge am Handy'],
    ['web-cafe', 'Café, Startseite'], ['handy-cafe', 'Café am Handy'], ['web-karte', 'Speisekarte'], ['handy-karte', 'Speisekarte am Handy'],
    ['web-aktion', 'Aktionsfenster'], ['handy-aktion', 'Aktionsfenster am Handy'],
    ['adm-uebersicht', 'Verwaltung: Übersicht'], ['adm-reservierungen', 'Verwaltung: Reservierungen'], ['adm-karte', 'Verwaltung: Speisekarte'],
    ['adm-monitoring', 'Verwaltung: Monitoring'], ['adm-belegung', 'Verwaltung: Belegung'],
    ['ki-gestalten', 'Website gestalten'], ['ki-aktion', 'Aktionen bauen'], ['ki-content', 'Content erstellen'], ['ki-messenger', 'Updates per Chat-Bot'],
  ].map(([n, titel]) => ({ slot: 'leistung.' + n, titel, ort: 'Startbereich', bild: L(n), form: n.startsWith('handy') ? 430 / 932 : 1.6 })),
  { slot: 'demo.autohaus', titel: 'Handy links', ort: 'Demo Zugang', bild: L('handy-start'), form: 430 / 932 },
  { slot: 'demo.cafe', titel: 'Handy rechts', ort: 'Demo Zugang', bild: L('handy-cafe'), form: 430 / 932 },
];
const NACH_SLOT = new Map(BILDER.map(b => [b.slot, b]));

export const LINKS = [
  { id: 'linkedin', titel: 'LinkedIn', standard: 'https://www.linkedin.com/in/ihsan-yilmaz-3a634713a/' },
  { id: 'instagram', titel: 'Instagram', standard: 'https://www.instagram.com/aiy.web/' },
];

export const AKTION_STANDARD = { an: false, art: 'fenster', von: '', bis: '', ziel: '#demo', bild: '' };
export const AKTION_ARTEN = [{ wert: 'fenster', name: 'Fenster vor der Seite' }, { wert: 'leiste', name: 'Leiste am unteren Rand' }];

// ─── Texte: Stellen benennen ─────────────────────────────────────────
const GRUPPE = { nav: 'Menü', hero: 'Startbereich', leistungen: 'Startbereich', geo: 'Startbereich · KI-Suche', demo: 'Demo Zugang', ueber: 'Über mich', instagram: 'Instagram', projekte: 'Projekte', kontakt: 'Kontakt', fuss: 'Fußzeile', aktion: 'Aktion' };
const NAME = {
  eyebrow: 'Kleine Zeile', titel: 'Überschrift', titel1: 'Überschrift, erste Zeile', titel2: 'Überschrift, zweite Zeile', text: 'Text', unter: 'Zeile darunter',
  punkte: 'Punkt', ansichten: 'Umschalter', knopf: 'Knopf', anfragen: 'Knopf „Anfragen“', werte: 'Punkt', frage: 'Frage', antwort: 'Antwort', name: 'Name', quellen: 'Quelle',
  tech: 'Schlagwort', folgen: 'Knopf', senden: 'Knopf', linkedin: 'LinkedIn-Link', platz: 'Beispiel im Feld', kopf: 'Kopfzeile', rechte: 'Zeile unten', email: 'Beschriftung E-Mail',
  leistungen: '„Leistungen“', ueberMich: '„Über mich“', projekte: '„Projekte“', kontakt: '„Kontakt“', impressum: '„Impressum“', datenschutz: '„Datenschutz“', maps: 'Karten-Knopf',
  autohaus: 'Auswahl „Autohaus“', cafe: 'Auswahl „Café“', beide: 'Auswahl „Beide“', zustimmung1: 'Hinweis, Anfang', zustimmung2: 'Hinweis, Ende',
};
const EINTRAG = { leistungen: ['Smart Websites', 'Verwaltungsbereich', 'KI als Beschleuniger'] };

export function stelleName(pfad) {
  const teile = pfad.split('.');
  const gruppe = GRUPPE[teile[0]] || teile[0];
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

// Den eigenen Wortlaut ueber den gebauten legen. Gibt dasselbe Objekt zurueck,
// wenn nichts zu tun ist (React rendert dann nicht neu).
export function textMischen(gebaut, eigene) {
  const pfade = Object.keys(eigene || {});
  if (!pfade.length) return gebaut;
  const neu = structuredClone(gebaut);
  for (const p of pfade) {
    const teile = p.split('.');
    let o = neu;
    for (let i = 0; i < teile.length - 1 && o; i++) o = o[teile[i]];
    const k = teile[teile.length - 1];
    if (o && typeof o[k] === 'string') o[k] = eigene[p];
  }
  return neu;
}

// ─── Pruefen ─────────────────────────────────────────────────────────
const HEX = /^#[0-9a-f]{6}$/i;
export const BILDPFAD = /^\/(?:bilder\/(?:website\/)?[a-f0-9]{24}\.(?:jpg|png|webp)|leistungen\/[a-z0-9-]{2,40}\.jpg)$/;
const TAG = /^\d{4}-\d{2}-\d{2}$/;
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const zahl = (v, min, max) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null; };

export function linkSauber(roh) {
  const t = String(roh ?? '').trim();
  if (!t || t.length > 300 || /[\s"'<>\\`]/.test(t)) return '';
  if (/^#[a-z][a-z0-9-]{0,40}$/.test(t) || /^\/[a-z0-9][a-z0-9/_-]{0,120}$/i.test(t)) return t;
  if (/^(mailto:[^@]+@[^@]+\.[a-z]{2,}|tel:\+?[\d]{5,20})$/i.test(t)) return t;
  try { const u = new URL(t); return u.protocol === 'https:' && u.hostname.includes('.') ? u.href : ''; } catch { return ''; }
}

function wertPruefen(s, v) {
  if (s.art === 'farbe') return HEX.test(v) ? String(v).toUpperCase() : null;
  if (s.art === 'wahl') return s.werte.some(w => w.wert === String(v)) ? String(v) : null;
  return zahl(v, s.min, s.max);
}

const ohneSteuer = s => Array.from(String(s)).filter(z => { const c = z.codePointAt(0); return c === 10 || (c >= 32 && c !== 127); }).join('');
// Laenger als noetig wird kein Text: das Dreifache des Gebauten, mindestens 60.
export const maxLaenge = gebaut => Math.min(700, Math.max(60, (gebaut || '').length * 3));

// Bringt einen beliebigen Stand in Form. TEXTE sind die gebauten Texte
// (src/lib/texte.ts) – nur Stellen, die es dort gibt, werden angenommen.
export function saeubern(roh, TEXTE) {
  const r = obj(roh), aus = { texte: {}, werte: {}, stellen: {}, abschnitte: {}, grund: {}, bilder: {}, links: {}, aktion: {} };
  const abgelehnt = [];
  const gebaut = flach(TEXTE.de);

  for (const sp of SPRACHEN) {
    const basis = flach(TEXTE[sp]), ziel = {};
    for (const [p, w] of Object.entries(obj(obj(r.texte)[sp]))) {
      if (!(p in basis)) { abgelehnt.push(`Unbekannte Textstelle „${p}“.`); continue; }
      const t = ohneSteuer(String(w ?? '').replace(/\r\n?/g, '\n')).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').slice(0, maxLaenge(gebaut[p]));
      // Leerzeichen am Rand sind bei zusammengesetzten Saetzen Absicht.
      const wort = /^\s|\s$/.test(basis[p]) ? t : t.trim();
      if (wort !== basis[p]) ziel[p] = wort;
    }
    if (Object.keys(ziel).length) aus.texte[sp] = ziel;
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
    const reihe = [...new Set(ab.reihenfolge.filter(id => BEWEGLICH.includes(id)))];
    for (const id of BEWEGLICH) if (!reihe.includes(id)) reihe.push(id);
    if (reihe.join() !== BEWEGLICH.join()) aus.abschnitte.reihenfolge = reihe;
  }
  if (Array.isArray(ab.aus)) {
    const weg = [...new Set(ab.aus)].filter(id => NACH_ABSCHNITT.has(id) && !NACH_ABSCHNITT.get(id).fest);
    if (weg.length) aus.abschnitte.aus = weg;
  }

  for (const [id, v] of Object.entries(obj(r.grund))) {
    const a = NACH_ABSCHNITT.get(id);
    if (!a || a.oben) continue;
    const e = obj(v), z = {};
    for (const seite of ['oben', 'unten']) if (e[seite] != null) { const n = zahl(e[seite], 0, ABSTAND_MAX); if (n !== null && n !== a.rem * 16) z[seite] = n; }
    if (e.farbe && e.farbe !== 'standard' && (GRUENDE.some(g => g.wert === e.farbe) || HEX.test(e.farbe))) z.farbe = e.farbe;
    if (e.foto === 'aus' && a.foto) z.foto = 'aus';
    else if (e.foto && BILDPFAD.test(e.foto)) z.foto = e.foto;
    if (e.schleier != null) { const n = zahl(e.schleier, 20, 95); if (n !== null && n !== 86) z.schleier = n; }
    if (Array.isArray(e.fokus)) { const x = zahl(e.fokus[0], 0, 100), y = zahl(e.fokus[1], 0, 100); if (x !== null && y !== null && (x !== 50 || y !== 50)) z.fokus = [x, y]; }
    if (Object.keys(z).length) aus.grund[id] = z;
  }

  for (const [slot, pfad] of Object.entries(obj(r.bilder))) {
    if (!NACH_SLOT.has(slot) || !BILDPFAD.test(pfad)) abgelehnt.push('Ein Bild ließ sich nicht einsetzen.');
    else if (pfad !== NACH_SLOT.get(slot).bild) aus.bilder[slot] = pfad;
  }
  for (const l of LINKS) { const w = linkSauber(obj(r.links)[l.id]); if (w && w !== l.standard) aus.links[l.id] = w; }

  const ak = obj(r.aktion);
  if (Object.keys(ak).length) {
    const z = {
      an: ak.an === true, art: AKTION_ARTEN.some(a => a.wert === ak.art) ? ak.art : 'fenster',
      von: TAG.test(ak.von || '') ? ak.von : '', bis: TAG.test(ak.bis || '') ? ak.bis : '',
      ziel: linkSauber(ak.ziel) || '#demo', bild: BILDPFAD.test(ak.bild || '') ? ak.bild : '',
    };
    if (JSON.stringify(z) !== JSON.stringify(AKTION_STANDARD)) aus.aktion = z;
  }

  for (const k of Object.keys(aus)) if (!Object.keys(aus[k]).length) delete aus[k];
  return { stand: aus, abgelehnt };
}

export const istLeer = s => !s || !Object.keys(s).length;

// Gilt die Aktion heute? (Tag in Berlin)
export function aktionLaeuft(aktion, heute) {
  if (!aktion || !aktion.an) return false;
  return (!aktion.von || aktion.von <= heute) && (!aktion.bis || heute <= aktion.bis);
}
export const heuteBerlin = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());

// ─── CSS ─────────────────────────────────────────────────────────────
const LAGE = { links: 'left', mitte: 'center', rechts: 'right' };
// Pixel am Rechner → fliessend: am Handy etwas weniger (bis 62 %).
const fliessend = v => `clamp(${Math.round(v * 0.62)}px, ${Math.round(v / 11 * 100) / 100}vw, ${v}px)`;
const attr = p => `[data-t="${p}"]`;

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
  if (w['start.schleier']) r.push(`.hero-photo::before{content:"";position:absolute;inset:0;z-index:1;background:rgba(10,15,20,${w['start.schleier'] / 100})}`);

  // Abschnitte: Reihenfolge, Abstand, Hintergrund
  const luft = f('abstand.abschnitte'), g = s.grund || {};
  for (const a of ABSCHNITTE) {
    if (a.oben) continue;
    const e = g[a.id] || {}, z = [];
    for (const [seite, css] of [['oben', 'padding-top'], ['unten', 'padding-bottom']]) {
      if (e[seite] != null) z.push(`${css}:${fliessend(e[seite])}`);
      else if (luft) z.push(`${css}:${Math.round(a.rem * luft * 100) / 100}rem`);
    }
    if (e.farbe) { const gr = GRUENDE.find(x => x.wert === e.farbe); const c = gr ? gr.css : e.farbe; z.push(`--bg:${c}`, `background:${c}`); }
    if (e.foto && e.foto !== 'aus' && !a.foto) {
      const d = (e.schleier ?? 86) / 100, [x, y] = e.fokus || [50, 50];
      z.push(`background:linear-gradient(rgba(10,15,20,${d}),rgba(10,15,20,${d})),url(${e.foto}) ${x}% ${y}%/cover no-repeat`);
    }
    if (z.length) r.push(`#${a.id}{${z.join(';')}}`);
    if (e.farbe || (e.foto && e.foto !== 'aus')) r.push(`#${a.id} .abschnitt-wellen{display:none}`);   // eigene Wahl statt der Wellen
    if (a.foto && (e.foto || e.schleier != null || e.fokus)) {
      if (e.foto === 'aus') r.push(`#${a.id} .projekte-bg{display:none}`);
      else { const d = (e.schleier ?? 86) / 100, [x, y] = e.fokus || [50, 50]; r.push(`#${a.id} .projekte-bg{background-image:linear-gradient(rgba(14,21,28,${d}),rgba(14,21,28,${d})),url(${e.foto || a.foto});background-position:${x}% ${y}%${e.foto ? ';filter:none' : ''}}`); }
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
  if (JSON.stringify((a.abschnitte || {}).reihenfolge) !== JSON.stringify((b.abschnitte || {}).reihenfolge)) z.push('Reihenfolge der Abschnitte');
  const oa = (a.abschnitte || {}).aus || [], ob = (b.abschnitte || {}).aus || [];
  for (const x of ABSCHNITTE) if (oa.includes(x.id) !== ob.includes(x.id)) z.push(`Abschnitt „${x.titel}“ ${ob.includes(x.id) ? 'ausgeblendet' : 'eingeblendet'}`);
  for (const x of ABSCHNITTE) if (JSON.stringify((a.grund || {})[x.id]) !== JSON.stringify((b.grund || {})[x.id])) z.push(`Hintergrund oder Abstand „${x.titel}“`);
  for (const x of BILDER) if ((a.bilder || {})[x.slot] !== (b.bilder || {})[x.slot]) z.push(`Bild „${x.titel}“`);
  for (const x of LINKS) if ((a.links || {})[x.id] !== (b.links || {})[x.id]) z.push(`Link „${x.titel}“`);
  if (JSON.stringify(a.aktion) !== JSON.stringify(b.aktion)) z.push(`Aktion ${b.aktion && b.aktion.an ? 'eingeschaltet' : 'ausgeschaltet'}`);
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
  await db.batch([setzen(db, 'gestaltung', neu, zeit), setzen(db, 'gestaltung.verlauf', verlauf.slice(0, MAX_VERLAUF), zeit)]);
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
