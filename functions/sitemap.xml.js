// GET /sitemap.xml – Startseite, Rechtstexte und die sichtbaren eigenen Seiten.
export async function onRequestGet({ env }) {
  let start = '', seiten = [];
  try {
    const [e, s] = await env.DB.batch([
      env.DB.prepare("SELECT geaendert FROM einstellungen WHERE schluessel = 'gestaltung'"),
      env.DB.prepare('SELECT slug, geaendert FROM gestaltung_seiten WHERE sichtbar = 1 ORDER BY angelegt'),
    ]);
    start = e.results[0]?.geaendert || ''; seiten = s.results;
  } catch (err) { console.error('Sitemap ohne eigene Seiten:', err); }
  const url = (pfad, stand) => `<url><loc>https://ihsan-yilmaz.de${pfad}</loc>${stand ? `<lastmod>${stand.slice(0, 10)}</lastmod>` : ''}</url>`;
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[url('/', start), ...seiten.map(s => url('/website/' + s.slug, s.geaendert)), url('/impressum'), url('/datenschutz')].join('\n')}
</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
