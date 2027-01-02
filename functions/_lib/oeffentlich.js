// Das Wenige vom Gestalter, das auch Besucher laden: gebaute Bilder, Links und
// Kontaktdaten, der eigene Wortlaut und der heutige Tag. Alles Uebrige (gestaltung.js) bleibt
// auf dem Server und im Adminbereich.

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

// ─── Kontaktdaten ────────────────────────────────────────────────────
// Stehen als „daten“ bei den Texten, gelten aber in allen Sprachen.
export const mapsLink = d => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${d.strasse}, ${d.ort}`).replace(/%20/g, '+');
// „49.7897, 9.9274“ → { lat, lon }; sonst null
export function kartenPunkt(t) {
  const m = /^\s*(-?\d{1,2}(?:\.\d{1,12})?)\s*,\s*(-?\d{1,3}(?:\.\d{1,12})?)\s*$/.exec(t || '');
  return m && Math.abs(m[1]) <= 85 && Math.abs(m[2]) <= 180 ? { lat: Number(m[1]), lon: Number(m[2]) } : null;
}
export function kartenBild(t) {
  const { lat, lon } = kartenPunkt(t) || { lat: 49.7897, lon: 9.9274 }, n = x => String(Number(x.toFixed(4)));
  return `https://www.openstreetmap.org/export/embed.html?bbox=${[lon - 0.0035, lat - 0.0018, lon + 0.0035, lat + 0.0018].map(n).join('%2C')}&layer=mapnik&marker=${n(lat)}%2C${n(lon)}`;
}

// ─── Links ───────────────────────────────────────────────────────────
// „stelle“ ist der Text, an dem der Link haengt (sonst die Kennung selbst);
// „profil“ steht an mehreren Stellen und deshalb auch unter „Aufbau“.
export const LINKS = [
  { id: 'linkedin', titel: 'LinkedIn', standard: 'https://www.linkedin.com/in/ihsan-yilmaz-3a634713a/', stelle: 'ueber.linkedin', profil: true },
  { id: 'instagram', titel: 'Instagram', standard: 'https://www.instagram.com/aiy.web/', stelle: 'instagram.folgen', profil: true },
  { id: 'nav.leistungen', titel: 'Menüpunkt Leistungen', standard: '/#leistungen' },
  { id: 'nav.ueberMich', titel: 'Menüpunkt Über mich', standard: '/#ueber-mich' },
  { id: 'nav.projekte', titel: 'Menüpunkt Projekte', standard: '/#projekte' },
  { id: 'nav.kontakt', titel: 'Menüpunkt Kontakt', standard: '/#kontakt' },
  { id: 'nav.anfragen', titel: 'Knopf im Handy-Menü', standard: '/#kontakt' },
  { id: 'projekte.anfragen', titel: 'Projekt anfragen', standard: '/#kontakt' },
  { id: 'kontakt.maps', titel: 'Karten-Knopf', standard: '' },      // ohne eigenen Link: die Anschrift bei Google Maps
];
const NACH_LINK = new Map(LINKS.map(l => [l.id, l.standard]));
export const linkZiel = (id, eigene, daten) => (eigene || {})[id] || NACH_LINK.get(id) || (id === 'kontakt.maps' ? mapsLink(daten) : '/');
// Dasselbe als Attribute: Abschnitte ohne Seitenwechsel, Fremdes in neuem Tab.
export function linkTeile(id, eigene, daten) {
  const z = linkZiel(id, eigene, daten);
  return { href: z.replace(/^\/#/, '#'), ...(fremd(z) ? { target: '_blank', rel: 'noopener noreferrer' } : {}) };
}

// ─── Adressen und Marken im Text ─────────────────────────────────────
export const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function linkSauber(roh) {
  const t = String(roh ?? '').trim();
  if (!t || t.length > 300 || /[\s"'<>\\`]/.test(t)) return '';
  if (/^#[a-z][a-z0-9-]{0,40}$/.test(t) || /^\/(?:[a-z0-9][a-z0-9/_-]{0,120})?(?:#[a-z][a-z0-9-]{0,40})?$/i.test(t)) return t;
  if (/^(mailto:[^@]+@[^@]+\.[a-z]{2,}|tel:\+?[\d]{5,20})$/i.test(t)) return t;
  try { const u = new URL(t); return u.protocol === 'https:' && u.hostname.includes('.') ? u.href : ''; } catch { return ''; }
}
export const fremd = href => /^https:/.test(href) && !/^https:\/\/(www\.)?ihsan-yilmaz\.de(\/|$)/.test(href);

// ─── Im Text: [Wort](Adresse) und **fett** ───────────────────────────
const MARKE = /\[([^[\]\n]{1,160})\]\(([^()\s]{1,300})\)|\*\*([^*\n]{1,300})\*\*/g;
export const hatMarken = t => new RegExp(MARKE.source).test(t || '');
export function textTeile(text) {
  const aus = [];
  let von = 0;
  for (const m of String(text ?? '').matchAll(MARKE)) {
    if (m.index > von) aus.push({ t: text.slice(von, m.index) });
    const href = m[2] ? linkSauber(m[2]) : '';
    aus.push(m[3] ? { t: m[3], fett: true } : href ? { t: m[1], href, fremd: fremd(href) } : { t: m[1] });
    von = m.index + m[0].length;
  }
  if (von < String(text ?? '').length) aus.push({ t: text.slice(von) });
  return aus;
}
export const textHtml = text => textTeile(text).map(x => (x.fett ? `<strong>${esc(x.t)}</strong>` : x.href ? `<a href="${esc(x.href)}"${x.fremd ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(x.t)}</a>` : esc(x.t))).join('');
// Gebaute Texte, in denen Marken gelten (Saetze; nicht Knoepfe und Ueberschriften).
export const mitMarken = pfad => /\.text$/.test(pfad);

// ─── Texte und Tag ───────────────────────────────────────────────────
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

// Was fuer eine Sprache gilt: ihr eigener Wortlaut und die Kontaktdaten, die
// es nur einmal gibt (unter „de“).
export const istDaten = pfad => pfad.startsWith('daten.');
export function eigeneTexte(stand, sprache) {
  const t = (stand && stand.texte) || {}, daten = sprache === 'de' ? [] : Object.entries(t.de || {}).filter(([p]) => istDaten(p));
  return daten.length ? { ...t[sprache], ...Object.fromEntries(daten) } : t[sprache];
}
export const datenVon = (gebaut, stand) => textMischen({ daten: gebaut.daten }, Object.fromEntries(Object.entries(((stand && stand.texte) || {}).de || {}).filter(([p]) => istDaten(p)))).daten;

// Heute in Berlin
export const heuteBerlin = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
