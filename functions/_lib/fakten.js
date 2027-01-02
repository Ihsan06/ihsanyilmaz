// Dieselben Fakten, die auf der Startseite stehen, in der Form, die Google und
// KI-Dienste lesen. Bewusst nichts, was dort nicht auch zu sehen ist. Gebaut
// wird damit in src/app/page.tsx; hat der Gestalter Kontaktdaten oder Profile
// geaendert, setzt functions/index.js die neue Fassung ein.
import { linkZiel } from './oeffentlich.js';

export function fakten(daten, links) {
  const [, plz = '', ort = daten.ort] = /^(\d{4,5})\s+(.+)$/.exec(daten.ort) || [], instagram = linkZiel('instagram', links), linkedin = linkZiel('linkedin', links);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfessionalService', '@id': 'https://ihsan-yilmaz.de/#betrieb', name: 'AIY | Ihsan Yilmaz', url: 'https://ihsan-yilmaz.de/',
        description: 'Websites mit Verwaltungsbereich für lokale Betriebe: Autohäuser, Cafés und Restaurants, kleine Unternehmen.',
        email: daten.email, image: 'https://ihsan-yilmaz.de/og.jpg',
        address: { '@type': 'PostalAddress', streetAddress: daten.strasse, postalCode: plz, addressLocality: ort, addressCountry: 'DE' },
        areaServed: ['Würzburg', 'Unterfranken', 'Deutschland'], knowsLanguage: ['de', 'en', 'es'],
        founder: { '@type': 'Person', name: 'Ihsan Yilmaz', jobTitle: 'Wirtschaftsinformatiker (M.Sc.)', sameAs: [linkedin] },
        sameAs: [instagram, linkedin],
      },
      { '@type': 'WebSite', '@id': 'https://ihsan-yilmaz.de/#website', url: 'https://ihsan-yilmaz.de/', name: 'AIY | Ihsan Yilmaz', inLanguage: ['de', 'en', 'es'], publisher: { '@id': 'https://ihsan-yilmaz.de/#betrieb' } },
    ],
  };
}
