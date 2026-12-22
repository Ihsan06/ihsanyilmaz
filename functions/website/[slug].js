// GET /website/<slug> – eine selbst angelegte Seite (Admin → Website → Seiten).
// Farben, Schrift und Ecken kommen aus demselben Stand wie die Startseite.
// Unsichtbare Seiten sieht nur, wer angemeldet ist – zum Gegenlesen.
import { istAngemeldet } from '../_lib/auth.js';
import { standLesen, gestaltungCss, LINKS } from '../_lib/gestaltung.js';
import { SLUG } from '../_lib/gestaltungseiten.js';
import { BILDMARKE_PFAD } from '../_lib/marke.js';

const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const abs = t => esc(t).split(/\n{2,}/).map(a => `<p>${a.replace(/\n/g, '<br>')}</p>`).join('');
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

export async function onRequestGet({ params, env, request, next }) {
  const slug = String(params.slug || '');
  if (!SLUG.test(slug)) return next();
  const z = await env.DB.prepare('SELECT * FROM gestaltung_seiten WHERE slug = ?').bind(slug).first().catch(() => null);
  if (!z || (!z.sichtbar && !(await istAngemeldet(request, env)))) return new Response(gibtsNicht(), { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

  const i = JSON.parse(z.inhalt), { stand } = await standLesen(env.DB).catch(() => ({ stand: {} }));
  const adresse = `https://ihsan-yilmaz.de/website/${slug}`, titel = i.seo_titel || `${i.titel} | AIY · Ihsan Yilmaz`, text = i.seo_text || i.lead.slice(0, 160);
  const link = id => esc((stand.links || {})[id] || LINKS.find(l => l.id === id).standard);
  const bild = i.bild ? new URL(i.bild, 'https://ihsan-yilmaz.de').href : '';

  const html = `<!doctype html>
<html lang="de"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titel)}</title>
<meta name="description" content="${esc(text)}">
${z.sichtbar ? `<link rel="canonical" href="${adresse}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(titel)}"><meta property="og:description" content="${esc(text)}"><meta property="og:url" content="${adresse}">${bild ? `<meta property="og:image" content="${esc(bild)}">` : ''}
<link rel="icon" href="/favicon.ico">
${ld({
  '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': adresse, url: adresse, name: titel, description: text, inLanguage: 'de', dateModified: z.geaendert, isPartOf: { '@id': 'https://ihsan-yilmaz.de/#website' }, about: { '@id': 'https://ihsan-yilmaz.de/#betrieb' } },
    ...(i.fragen.length ? [{ '@type': 'FAQPage', '@id': adresse + '#fragen', mainEntity: i.fragen.map(f => ({ '@type': 'Question', name: f.frage, acceptedAnswer: { '@type': 'Answer', text: f.antwort } })) }] : []),
  ],
})}
<style>${CSS}
${gestaltungCss({ werte: stand.werte || {} }).replace(/<\/style/gi, '')}</style>
</head><body>
<header><div class="b"><a class="marke" href="/" aria-label="Zur Startseite"><svg viewBox="0 0 100 100" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="${BILDMARKE_PFAD}"/></svg><span><b>AIY</b><small>Ihsan Yilmaz</small></span></a><nav><a href="/#projekte">Projekte</a><a href="/#demo">Demo</a><a class="knopf klein" href="/#kontakt">${esc(i.knopf)}</a></nav></div></header>
<main>
<section class="oben"><div class="b ${i.bild ? 'zwei' : ''}"><div>${i.eyebrow ? `<p class="eyebrow">${esc(i.eyebrow)}</p>` : ''}<h1>${esc(i.titel)}</h1><div class="lead">${abs(i.lead)}</div><a class="knopf" href="/#kontakt">${esc(i.knopf)}</a></div>${i.bild ? `<img src="${esc(i.bild)}" alt="">` : ''}</div></section>
${i.abschnitte.map((a, n) => `<section class="${n % 2 ? '' : 'heller'}"><div class="b schmal"><h2>${esc(a.titel)}</h2>${a.text ? abs(a.text) : ''}${a.punkte.length ? `<ul>${a.punkte.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</div></section>`).join('\n')}
${i.fragen.length ? `<section class="${i.abschnitte.length % 2 ? '' : 'heller'}"><div class="b schmal"><h2>Häufige Fragen</h2>${i.fragen.map(f => `<details><summary>${esc(f.frage)}</summary>${abs(f.antwort)}</details>`).join('')}</div></section>` : ''}
<section class="ende"><div class="b schmal"><h2>Lassen Sie uns sprechen</h2><p>Schreiben Sie mir kurz, worum es geht. Ich melde mich innerhalb von 24 Stunden.</p><a class="knopf" href="/#kontakt">${esc(i.knopf)}</a></div></section>
</main>
<footer><div class="b"><span>© ${new Date().getFullYear()} AIY · Ihsan Yilmaz</span><nav><a href="/">Startseite</a><a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a><a href="${link('instagram')}" rel="noopener">Instagram</a><a href="${link('linkedin')}" rel="noopener">LinkedIn</a></nav></div></footer>
</body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': z.sichtbar ? 'public, max-age=60' : 'no-store' } });
}

const gibtsNicht = () => `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Nicht gefunden</title><style>${CSS}</style><body><main><section class="oben"><div class="b"><h1>Diese Seite gibt es nicht.</h1><div class="lead"><p>Vielleicht hilft die Startseite weiter.</p></div><a class="knopf" href="/">Zur Startseite</a></div></section></main></body></html>`;

const CSS = `
@font-face{font-family:"Space Grotesk";src:url(/fonts/space-grotesk-latin.woff2) format("woff2");font-weight:300 700;font-display:swap}
:root{color-scheme:dark;--font-space-grotesk:"Space Grotesk";--font-geist-sans:system-ui;--bg:#0A0F14;--g-abschnitt:#0E151C;--fg:#F2F5F7;--fg-muted:#B4BFC9;--fg-subtle:#7C8A97;--surface:#141D26;--border:#26333E;--accent:#4DA3E0;--accent-2:#1B6FA8;--radius:12px;--font-display:var(--font-space-grotesk),system-ui,sans-serif;--font-body:var(--font-space-grotesk),system-ui,sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font-family:var(--font-body);line-height:1.6;-webkit-font-smoothing:antialiased}
.b{width:min(1120px,100% - 44px);margin:auto}.schmal{max-width:760px}
header{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(12px);border-bottom:1px solid var(--border)}
header .b{display:flex;align-items:center;justify-content:space-between;min-height:68px;gap:16px}
.marke{display:flex;align-items:center;gap:10px;color:var(--fg);text-decoration:none;line-height:1}.marke b{display:block;font-size:21px}.marke small{display:block;margin-top:3px;font-size:8px;letter-spacing:.14em;text-transform:uppercase;color:var(--fg-muted);white-space:nowrap}
nav{display:flex;align-items:center;gap:22px;flex-wrap:wrap}nav a:not(.knopf){color:var(--fg-muted);text-decoration:none;font-size:.9rem;font-weight:600}nav a:not(.knopf):hover{color:var(--accent)}
.knopf{display:inline-flex;align-items:center;padding:13px 24px;border-radius:var(--radius);background:var(--accent-2);color:#fff;font-weight:600;text-decoration:none;white-space:nowrap}.knopf:hover{filter:brightness(1.12)}.klein{padding:9px 16px;font-size:.9rem}
section{padding:clamp(48px,7vw,84px) 0}.heller{background:var(--g-abschnitt)}
.oben{background:linear-gradient(rgba(10,15,20,.45),var(--bg)),url(/wellen.jpg?v=1) center/cover}
.zwei{display:grid;grid-template-columns:1.1fr 1fr;gap:clamp(28px,5vw,64px);align-items:center}.zwei img{width:100%;border-radius:calc(var(--radius)*1.3);border:1px solid var(--border);display:block}
.eyebrow{margin:0 0 12px;color:var(--accent);font-size:.78rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase}
h1,h2{font-family:var(--font-display);letter-spacing:-.02em;line-height:1.1;margin:0 0 16px;text-wrap:balance}h1{font-size:clamp(2.1rem,5vw,3.4rem)}h2{font-size:clamp(1.5rem,3vw,2.1rem)}
p{margin:0 0 14px;color:var(--fg-muted)}.lead{margin-bottom:26px}.lead p{font-size:1.12rem;max-width:58ch}
ul{list-style:none;padding:0;margin:18px 0 0;display:grid;gap:10px}li{position:relative;padding-left:26px}li::before{content:"";position:absolute;left:2px;top:.62em;width:9px;height:9px;border-radius:3px;background:var(--accent)}
details{border-bottom:1px solid var(--border);padding:4px 0}summary{cursor:pointer;padding:14px 0;font-weight:600;list-style:none;display:flex;justify-content:space-between;gap:16px}summary::-webkit-details-marker{display:none}summary::after{content:"+";color:var(--accent);font-size:1.3rem;line-height:1}details[open] summary::after{content:"–"}
.ende{border-top:1px solid var(--border)}
footer{border-top:1px solid var(--border);padding:26px 0;font-size:.86rem;color:var(--fg-subtle)}footer .b{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
@media(max-width:760px){.zwei{grid-template-columns:1fr}header nav a:not(.knopf){display:none}}`;
