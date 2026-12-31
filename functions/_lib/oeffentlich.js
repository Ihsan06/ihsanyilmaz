// Das Wenige vom Gestalter, das auch Besucher laden: gebaute Bilder und Links,
// der eigene Wortlaut und der heutige Tag. Alles Uebrige (gestaltung.js) bleibt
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

// ─── Links ───────────────────────────────────────────────────────────
export const LINKS = [
  { id: 'linkedin', titel: 'LinkedIn', standard: 'https://www.linkedin.com/in/ihsan-yilmaz-3a634713a/' },
  { id: 'instagram', titel: 'Instagram', standard: 'https://www.instagram.com/aiy.web/' },
];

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

// Heute in Berlin
export const heuteBerlin = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
