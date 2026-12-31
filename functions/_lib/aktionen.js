// Aktionen der Startseite: je Anlass ein Fenster oder eine Leiste, dazu auf
// Wunsch ein Effekt. Vorbild sind die Aktionen des Café-Projekts. Gepflegt
// unter Admin → Website → Aktionen, gespeichert im Stand unter „aktionen“.
//
// Sind mehrere zugleich dran, zeigt die Seite eine: die, deren Zeitraum zuerst
// endet. Der Inhalt besteht aus Bausteinen (bausteine.js); die Leiste nimmt
// daraus Ueberschrift, Text, Countdown und Knopf.
//
// Eine Aktion:
//   an, art (fenster|leiste|effekt), von, bis, jaehrlich, haeufigkeit (einmal|besuch|immer)
//   breite, grund (karte|farbe|verlauf|bild), f1, f2, bild, schleier, ton, akzent
//   effekt (Name aus src/effekte), staerke (50–200 %), dauer (Sekunden, 0 = endlos)
//   bausteine[]
import { BILDPFAD, HEX, bausteineSaeubern, hash } from './bausteine.js';

export const ANLAESSE = [
  { id: 'silvester', name: 'Silvester' },
  { id: 'weihnachten', name: 'Weihnachten' },
  { id: 'ostern', name: 'Ostern' },
  { id: 'weinfest', name: 'Weinfest' },
  { id: 'sonstiges', name: 'Sonstiges' },
];
export const anlassName = id => (ANLAESSE.find(a => a.id === id) || {}).name || id;

export const AKTION_ARTEN = [{ wert: 'fenster', name: 'Fenster' }, { wert: 'leiste', name: 'Leiste unten' }, { wert: 'effekt', name: 'Nur Effekt' }];
export const HAEUFIGKEIT = [{ wert: 'einmal', name: 'Bis es geschlossen wird' }, { wert: 'besuch', name: 'Einmal je Besuch' }, { wert: 'immer', name: 'Bei jedem Aufruf' }];
export const BREITEN = [{ wert: 'schmal', name: 'Schmal' }, { wert: 'normal', name: 'Normal' }, { wert: 'breit', name: 'Breit' }];
export const GRUND_ARTEN = [{ wert: 'karte', name: 'Wie Karten' }, { wert: 'farbe', name: 'Farbe' }, { wert: 'verlauf', name: 'Verlauf' }, { wert: 'bild', name: 'Foto' }];
export const TOENE = [{ wert: 'auto', name: 'Automatisch' }, { wert: 'hell', name: 'Hell' }, { wert: 'dunkel', name: 'Dunkel' }];
export const EFFEKTE = [
  { wert: '', name: 'Ohne' }, { wert: 'feuerwerk', name: 'Feuerwerk' }, { wert: 'schnee', name: 'Schnee und Schlitten' },
  { wert: 'ostern', name: 'Osterhase und Eier' }, { wert: 'weinfest', name: 'Boxbeutel und Trauben' },
];
const PIXEL = { schmal: 420, normal: 540, breit: 780 };

export const AKTION_STANDARD = {
  an: false, art: 'fenster', von: '', bis: '', jaehrlich: false, haeufigkeit: 'einmal',
  breite: 'normal', grund: 'karte', f1: '#141D26', f2: '#0E151C', bild: '', schleier: 55, ton: 'auto', akzent: '',
  effekt: '', staerke: 100, dauer: 0, bausteine: [],
};

// ─── Tage ────────────────────────────────────────────────────────────
const TAG = /^\d{4}-\d{2}-\d{2}$/;
export const tagPlus = (tag, n) => { const d = new Date(tag + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const jahrPlus = (tag, n) => `${Number(tag.slice(0, 4)) + n}${tag.slice(4)}`;
// Ostersonntag (Meeus)
export function ostersonntag(j) {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return `${j}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String(n % 31 + 1).padStart(2, '0')}`;
}

// Der Zeitraum, der ab heute gilt. „jaehrlich“ rueckt ihn um ganze Jahre
// weiter, sobald er vorbei ist – „jahre“ nimmt auch der Countdown mit.
export function aktionZeit(a, heute) {
  let jahre = 0;
  if (a.jaehrlich && a.bis) while (jahrPlus(a.bis, jahre) < heute && jahre < 60) jahre++;
  return { von: a.von && jahrPlus(a.von, jahre), bis: a.bis && jahrPlus(a.bis, jahre), jahre };
}
export function aktionLaeuft(a, heute) {
  if (!a || !a.an) return false;
  const z = aktionZeit(a, heute);
  return (!z.von || z.von <= heute) && (!z.bis || heute <= z.bis);
}
// Alle, die heute dran sind; vorn die, die sich zeigt.
export function aktionenHeute(aktionen, heute) {
  const ende = id => aktionZeit(aktionen[id], heute).bis || '9999';
  return ANLAESSE.map(x => x.id).filter(id => aktionLaeuft((aktionen || {})[id], heute)).sort((x, y) => (ende(x) < ende(y) ? -1 : ende(x) > ende(y) ? 1 : 0));
}

// ─── Pruefen ─────────────────────────────────────────────────────────
const aus = (v, werte, standard) => (werte.some(w => w.wert === v) ? v : standard);
const zahl = (v, min, max, standard) => { const n = Math.round(Number(v)); return v !== '' && v != null && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : standard; };

export function aktionSaeubern(roh, gesehen) {
  const a = { ...AKTION_STANDARD, ...(roh && typeof roh === 'object' ? roh : {}) };
  let von = TAG.test(a.von || '') ? a.von : '', bis = TAG.test(a.bis || '') ? a.bis : '';
  if (von && bis && von > bis) [von, bis] = [bis, von];
  return {
    an: a.an === true, art: aus(a.art, AKTION_ARTEN, 'fenster'), von, bis, jaehrlich: a.jaehrlich === true && !!bis,
    haeufigkeit: aus(a.haeufigkeit, HAEUFIGKEIT, 'einmal'), breite: aus(a.breite, BREITEN, 'normal'), grund: aus(a.grund, GRUND_ARTEN, 'karte'),
    f1: HEX.test(a.f1) ? a.f1.toUpperCase() : AKTION_STANDARD.f1, f2: HEX.test(a.f2) ? a.f2.toUpperCase() : AKTION_STANDARD.f2,
    bild: BILDPFAD.test(a.bild || '') ? a.bild : '', schleier: zahl(a.schleier, 0, 90, 55), ton: aus(a.ton, TOENE, 'auto'), akzent: HEX.test(a.akzent || '') ? a.akzent.toUpperCase() : '',
    effekt: aus(a.effekt, EFFEKTE, ''), staerke: zahl(a.staerke, 50, 200, 100), dauer: zahl(a.dauer, 0, 120, 0),
    bausteine: bausteineSaeubern(a.bausteine, { gesehen, max: 20 }),
  };
}

// ─── Aussehen ────────────────────────────────────────────────────────
const leucht = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].reduce((s, v, i) => { v /= 255; return s + [0.2126, 0.7152, 0.0722][i] * (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0); };
export function aktionTon(a) {
  if (a.ton !== 'auto') return a.ton;
  if (a.grund === 'farbe') return leucht(a.f1) > 0.32 ? 'dunkel' : 'hell';
  if (a.grund === 'verlauf') return (leucht(a.f1) + leucht(a.f2)) / 2 > 0.32 ? 'dunkel' : 'hell';
  return 'hell';
}
// Die Stile von Fenster und Leiste, als Objekt fuer React.
export function aktionStil(a) {
  const z = {}, ton = aktionTon(a), dunkel = ton === 'dunkel';
  if (a.art !== 'leiste') z.width = `min(${PIXEL[a.breite]}px, 100%)`;
  if (a.grund === 'farbe') z.background = a.f1;
  if (a.grund === 'verlauf') z.background = `linear-gradient(160deg, ${a.f1}, ${a.f2})`;
  if (a.grund === 'bild' && a.bild) { const f = `rgba(${dunkel ? '255,255,255' : '8,13,18'},${a.schleier / 100})`; z.background = `linear-gradient(${f},${f}), url(${a.bild}) center/cover`; }
  if (dunkel) Object.assign(z, { '--fg': '#14202B', '--fg-muted': '#33434F', '--fg-subtle': '#5A6975' });
  else if (a.grund !== 'karte') Object.assign(z, { '--fg': '#FFFFFF', '--fg-muted': 'rgba(255,255,255,.84)', '--fg-subtle': 'rgba(255,255,255,.6)' });
  if (a.akzent) Object.assign(z, { '--accent': a.akzent, '--accent-2': leucht(a.akzent) > 0.2 ? `color-mix(in srgb, ${a.akzent} 58%, #141008)` : a.akzent });
  return z;
}
export const leisteTeile = a => ({
  titel: a.bausteine.find(b => b.art === 'titel' && b.g !== 'zeile'), text: a.bausteine.find(b => b.art === 'text'),
  zaehler: a.bausteine.find(b => b.art === 'zaehler' && b.bis), knopf: a.bausteine.find(b => b.art === 'knopf'),
});

// ─── Vorlagen ────────────────────────────────────────────────────────
// Je Anlass ein fertiger Inhalt in drei Sprachen: [id, Baustein, de, en, es,
// beim Countdown dazu der Satz am Ende]. Ab Werk aus; erst der Schalter in der
// Verwaltung bringt etwas auf die Website.
const VORLAGEN = {
  silvester: {
    f: { jaehrlich: true, grund: 'verlauf', f1: '#0B1B33', f2: '#1D1240', akzent: '#F2C14E', effekt: 'feuerwerk' },
    b: [
      ['siltag', { art: 'titel', g: 'zeile', lage: 'mitte' }, 'Silvester', "New Year's Eve", 'Nochevieja'],
      ['siltit', { art: 'titel', lage: 'mitte' }, 'Auf ein gutes neues Jahr', 'Here’s to a good new year', 'Por un buen año nuevo'],
      ['siltxt', { art: 'text', lage: 'mitte' }, 'Danke für Ihr Vertrauen. Ich freue mich auf neue Projekte.', 'Thank you for your trust. I look forward to new projects.', 'Gracias por su confianza. Espero con ilusión nuevos proyectos.'],
      ['siluhr', { art: 'zaehler', lage: 'mitte' }, 'Noch bis Mitternacht', 'Until midnight', 'Hasta la medianoche', 'Frohes neues Jahr', 'Happy New Year', 'Feliz Año Nuevo'],
      ['silknf', { art: 'knopf', lage: 'mitte', ziel: '/#kontakt' }, 'Projekt anfragen', 'Request a project', 'Solicitar proyecto'],
    ],
  },
  weihnachten: {
    f: { jaehrlich: true, grund: 'verlauf', f1: '#0E3B2E', f2: '#0A1F2B', akzent: '#E2B857', effekt: 'schnee' },
    b: [
      ['weitit', { art: 'titel', lage: 'mitte' }, 'Frohe Weihnachten', 'Merry Christmas', 'Feliz Navidad'],
      ['weilin', { art: 'linie', stil: 'stern' }],
      ['weitxt', { art: 'text', lage: 'mitte' }, 'Ihnen und Ihrem Team schöne Feiertage und etwas Ruhe zum Jahresende.', 'Happy holidays to you and your team, and a little rest at the end of the year.', 'Felices fiestas para usted y su equipo, y algo de calma al terminar el año.'],
      ['weiknf', { art: 'knopf', lage: 'mitte', ziel: '/#kontakt' }, 'Projekt für das neue Jahr anfragen', 'Request a project for the new year', 'Solicitar un proyecto para el año nuevo'],
    ],
  },
  ostern: {
    f: { grund: 'verlauf', f1: '#FFF6DD', f2: '#DDF1E2', akzent: '#B4436A', effekt: 'ostern' },
    b: [
      ['osttit', { art: 'titel', lage: 'mitte' }, 'Frohe Ostern', 'Happy Easter', 'Felices Pascuas'],
      ['osttxt', { art: 'text', lage: 'mitte' }, 'Ihnen und Ihrem Team sonnige Feiertage.', 'Sunny holidays to you and your team.', 'Unas fiestas soleadas para usted y su equipo.'],
      ['ostknf', { art: 'knopf', lage: 'mitte', ziel: '/#kontakt' }, 'Projekt anfragen', 'Request a project', 'Solicitar proyecto'],
    ],
  },
  weinfest: {
    f: { grund: 'verlauf', f1: '#3B0F2B', f2: '#1C1230', akzent: '#E3B65B', effekt: 'weinfest' },
    b: [
      ['wfetag', { art: 'titel', g: 'zeile', lage: 'mitte' }, 'Weinfestzeit in Würzburg', 'Wine festival season in Würzburg', 'Temporada de fiestas del vino en Würzburg'],
      ['wfetit', { art: 'titel', lage: 'mitte' }, 'Ihr Fest auf Ihrer Website', 'Your event on your website', 'Su fiesta en su página web'],
      ['wfetxt', { art: 'text', lage: 'mitte' }, 'So ein Fenster schalten Sie im Verwaltungsbereich selbst ein. In der Demo zum Anschauen.', 'You switch a window like this on yourself in the admin area. See it in the demo.', 'Usted mismo activa una ventana así en el área de administración. Véalo en la demo.'],
      ['wfeknf', { art: 'knopf', lage: 'mitte', ziel: '/#demo' }, 'Demo ansehen', 'View demo', 'Ver demo'],
    ],
  },
  sonstiges: {
    f: {},
    b: [
      ['sontit', { art: 'titel' }, 'Neu: Café-Websites mit Aktionsfenster', 'New: café websites with promo windows', 'Nuevo: páginas web para cafés con ventana de promoción'],
      ['sontxt', { art: 'text' }, 'Weihnachten, Silvester oder Weinfest – in Minuten auf Ihrer Startseite. In der Demo zum Anschauen.', "Christmas, New Year's Eve or a wine festival – on your homepage in minutes. See it in the demo.", 'Navidad, Nochevieja o fiesta del vino: en minutos en su página de inicio. Véalo en la demo.'],
      ['sonknf', { art: 'knopf', ziel: '/#demo' }, 'Demo ansehen', 'View demo', 'Ver demo'],
    ],
  },
};
// Der naechste Zeitraum je Anlass, von heute aus gerechnet.
function zeitraum(id, heute) {
  const j = Number(heute.slice(0, 4)), naechster = (von, bis) => (bis(j) < heute ? [von(j + 1), bis(j + 1)] : [von(j), bis(j)]);
  if (id === 'silvester') return naechster(y => `${y - 1}-12-28`, y => `${y}-01-01`);
  if (id === 'weihnachten') return naechster(y => `${y}-12-01`, y => `${y}-12-26`);
  if (id === 'ostern') return naechster(y => tagPlus(ostersonntag(y), -10), y => tagPlus(ostersonntag(y), 1));
  if (id === 'weinfest') return naechster(y => `${y}-05-20`, y => `${y}-06-15`);
  return ['', ''];
}

// { aktion, texte: { en: {…}, es: {…} }, basis: { en: {…}, es: {…} } }
export function aktionVorlage(id, heute) {
  const v = VORLAGEN[id], [von, bis] = zeitraum(id, heute), texte = { en: {}, es: {} }, basis = { en: {}, es: {} };
  const eintragen = (k, de, en, es) => { texte.en[k] = en; texte.es[k] = es; basis.en[k] = basis.es[k] = hash(de); };
  const bausteine = v.b.map(([kennung, rest, de, en, es, ende, endeEn, endeEs]) => {
    const b = { id: kennung, ...rest };
    if (de) { b.x = de; eintragen(`b.${kennung}`, de, en, es); }
    if (ende) { b.ende = ende; b.bis = `${bis}T00:00`; eintragen(`b.${kennung}.ende`, ende, endeEn, endeEs); }
    return b;
  });
  return { aktion: { ...AKTION_STANDARD, ...v.f, von, bis, bausteine }, texte, basis };
}

// Die Aktion im Stand; gibt es dort noch keine, zieht die Vorlage samt ihren
// Uebersetzungen ein. Veraendert „s“.
export function aktionHolen(s, id, heute) {
  if (s.aktionen && s.aktionen[id]) return s.aktionen[id];
  const v = aktionVorlage(id, heute);
  s.aktionen = { ...s.aktionen, [id]: v.aktion };
  for (const k of ['texte', 'basis']) for (const sp of ['en', 'es']) { s[k] = s[k] || {}; s[k][sp] = { ...s[k][sp], ...v[k][sp] }; }
  return v.aktion;
}

// Bis Dezember 2026 gab es genau eine Aktion mit festen Textstellen
// (aktion.titel, aktion.text, aktion.knopf). Aeltere Staende im Verlauf haben
// sie noch – sie wird zu „Sonstiges“.
export function alteAktion(r) {
  const alt = r.aktion, v = aktionVorlage('sonstiges', '2026-12-31'), teil = { sontit: 'titel', sontxt: 'text', sonknf: 'knopf' };
  const eigen = (sp, id) => ((r.texte || {})[sp] || {})['aktion.' + teil[id]];
  const bausteine = v.aktion.bausteine.map(b => ({ ...b, x: eigen('de', b.id) ?? b.x, ...(b.art === 'knopf' ? { ziel: alt.ziel || '/#demo' } : {}) })).filter(b => b.x);
  if (alt.bild) bausteine.unshift({ id: 'sonbld', art: 'bild', bild: alt.bild });
  const texte = { en: {}, es: {} };
  for (const sp of ['en', 'es']) for (const id of Object.keys(teil)) texte[sp]['b.' + id] = eigen(sp, id) ?? v.texte[sp]['b.' + id];
  return { aktion: { ...AKTION_STANDARD, an: alt.an === true, art: alt.art, von: alt.von, bis: alt.bis, bausteine }, texte };
}
