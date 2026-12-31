// Bausteine: Ueberschrift, Text, Foto, Liste, Knopf … – daraus bestehen eigene
// Abschnitte der Startseite, eigene Seiten, das Aktionsfenster und die
// Rechtstexte. Vorbild ist der Baukasten des Café-Projekts.
//
// EINE Rechnung fuer alle: Pruefung, HTML und CSS stehen nur hier. Server,
// Website (React) und Gestalter benutzen dieselbe Datei. Gespeichert wird ein
// Modell, nie HTML – alles Sichtbare wird hier maskiert.
//
// Ein Baustein: { id, art, … }. „id“ (6 Zeichen) ist zugleich der Schluessel
// seiner Uebersetzung: texte.en['b.<id>'].

// ─── Adressen, Bilder, Text ──────────────────────────────────────────
export const HEX = /^#[0-9a-f]{6}$/i;
export const BILDPFAD = /^\/(?:bilder\/(?:website\/)?[a-f0-9]{24}\.(?:jpg|png|webp)|leistungen\/[a-z0-9-]{2,40}\.jpg)$/;
export const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function linkSauber(roh) {
  const t = String(roh ?? '').trim();
  if (!t || t.length > 300 || /[\s"'<>\\`]/.test(t)) return '';
  if (/^#[a-z][a-z0-9-]{0,40}$/.test(t) || /^\/(?:[a-z0-9][a-z0-9/_-]{0,120})?(?:#[a-z][a-z0-9-]{0,40})?$/i.test(t)) return t;
  if (/^(mailto:[^@]+@[^@]+\.[a-z]{2,}|tel:\+?[\d]{5,20})$/i.test(t)) return t;
  try { const u = new URL(t); return u.protocol === 'https:' && u.hostname.includes('.') ? u.href : ''; } catch { return ''; }
}
const fremd = href => /^https:/.test(href) && !/^https:\/\/(www\.)?ihsan-yilmaz\.de(\/|$)/.test(href);

export const ohneSteuer = s => Array.from(String(s)).filter(z => { const c = z.codePointAt(0); return c === 10 || (c >= 32 && c !== 127); }).join('');
// Zeilenumbrueche bleiben, auch leere Zeilen davor und danach – hoechstens vier.
export const textSauber = (v, n) => ohneSteuer(String(v ?? '').replace(/\r\n?/g, '\n')).replace(/[ \t]+\n/g, '\n').replace(/\n{6,}/g, '\n\n\n\n\n').slice(0, n);
const zeileSauber = (v, n) => ohneSteuer(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

// Kurze Pruefsumme – merkt, zu welchem deutschen Wortlaut eine Uebersetzung gehoert.
export function hash(t) {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36).padStart(6, '0').slice(-6);
}
export const neueId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');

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
export const ohneMarken = text => textTeile(text).map(x => x.t).join('');

// ─── Arten ───────────────────────────────────────────────────────────
export const ARTEN = [
  { art: 'titel', name: 'Überschrift', neu: { x: 'Überschrift' } },
  { art: 'text', name: 'Text', neu: { x: 'Text' } },
  { art: 'bild', name: 'Foto', neu: {} },
  { art: 'bilder', name: 'Fotos nebeneinander', neu: { bilder: [] } },
  { art: 'liste', name: 'Liste', neu: { x: 'Erster Punkt\nZweiter Punkt' } },
  { art: 'knopf', name: 'Knopf', neu: { x: 'Projekt anfragen', ziel: '/#kontakt' } },
  { art: 'linie', name: 'Trennlinie', neu: {} },
  { art: 'abstand', name: 'Abstand', neu: {} },
  { art: 'zaehler', name: 'Countdown', neu: { x: 'Noch', ende: 'Es ist so weit.' } },
];
export const artName = art => (ARTEN.find(a => a.art === art) || {}).name || art;
export const TITEL_GROESSEN = [{ wert: 'zeile', name: 'Kleine Zeile' }, { wert: 'klein', name: 'Klein' }, { wert: 'normal', name: 'Normal' }, { wert: 'gross', name: 'Groß' }];
export const TEXT_GROESSEN = [{ wert: 'klein', name: 'Klein' }, { wert: 'normal', name: 'Normal' }, { wert: 'gross', name: 'Groß' }];
export const BILD_GROESSEN = [{ wert: 'klein', name: 'Klein' }, { wert: 'mittel', name: 'Mittel' }, { wert: 'voll', name: 'Volle Breite' }];
export const LISTEN = [{ wert: 'punkte', name: 'Punkte' }, { wert: 'haken', name: 'Haken' }, { wert: 'zahlen', name: 'Zahlen' }];
export const LINIEN = [{ wert: 'linie', name: 'Linie' }, { wert: 'punkte', name: 'Punkte' }, { wert: 'stern', name: 'Stern' }];
export const SPALTEN = [{ wert: 'ganz', name: 'Ganz' }, { wert: 'links', name: 'Links' }, { wert: 'rechts', name: 'Rechts' }];
export const MAX_BAUSTEINE = 40;
const LAGEN = ['links', 'mitte', 'rechts'];
const MAX = { titel: 160, text: 4000, liste: 1600, knopf: 50, zaehler: 80 };
export const bausteinMax = art => MAX[art] || 200;

const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const wahl = (v, werte, standard) => (werte.some(w => (w.wert || w) === v) && v !== standard ? v : undefined);

// Liste in Form bringen. „gesehen“ haelt Kennungen ueber mehrere Listen
// eindeutig. Fehlt eine, entsteht sie aus Stelle und Inhalt – immer dieselbe,
// damit zweimal Pruefen nichts veraendert.
export function bausteineSaeubern(roh, { gesehen = new Set(), arten = ARTEN.map(a => a.art), max = MAX_BAUSTEINE } = {}) {
  const aus = [];
  for (const [i, r] of (Array.isArray(roh) ? roh : []).slice(0, max).entries()) {
    const b = obj(r), art = b.art;
    if (!arten.includes(art)) continue;
    let id = /^[a-z0-9]{6}$/.test(b.id || '') ? b.id : hash(`${gesehen.size}.${i}.${art}.${b.x || ''}`);
    for (let n = 0; gesehen.has(id); n++) id = hash(id + n);
    gesehen.add(id);
    const z = { id, art };
    const setz = (k, v) => { if (v !== undefined && v !== '' && v !== false) z[k] = v; };
    setz('sp', wahl(b.sp, SPALTEN, 'ganz'));
    if (['titel', 'text', 'bild', 'knopf', 'linie', 'zaehler'].includes(art)) setz('lage', wahl(b.lage, LAGEN, ''));
    if (['titel', 'text'].includes(art) && HEX.test(b.farbe || '')) z.farbe = b.farbe.toUpperCase();
    if (art === 'titel') { z.x = textSauber(b.x, MAX.titel).trim(); setz('g', wahl(b.g, TITEL_GROESSEN, 'normal')); }
    if (art === 'text') { z.x = textSauber(b.x, MAX.text); setz('g', wahl(b.g, TEXT_GROESSEN, 'normal')); setz('fett', b.fett === true); setz('kursiv', b.kursiv === true); }
    if (art === 'liste') { z.x = textSauber(b.x, MAX.liste).split('\n').map(p => p.trim()).filter((p, n, l) => p || n === l.length - 1).slice(0, 30).join('\n'); setz('stil', wahl(b.stil, LISTEN, 'punkte')); }
    if (art === 'bild') { z.bild = BILDPFAD.test(b.bild || '') ? b.bild : ''; setz('alt', zeileSauber(b.alt, 160)); setz('g', wahl(b.g, BILD_GROESSEN, 'voll')); }
    if (art === 'bilder') z.bilder = (Array.isArray(b.bilder) ? b.bilder : []).map(obj).filter(x => BILDPFAD.test(x.bild || '')).slice(0, 4).map(x => ({ bild: x.bild, ...(zeileSauber(x.alt, 160) ? { alt: zeileSauber(x.alt, 160) } : {}) }));
    if (art === 'knopf') { z.x = zeileSauber(b.x, MAX.knopf); z.ziel = (linkSauber(b.ziel) || '/#kontakt').replace(/^#/, '/#'); setz('stil', wahl(b.stil, ['rand'], '')); }
    if (art === 'linie') setz('stil', wahl(b.stil, LINIEN, 'linie'));
    if (art === 'abstand') setz('g', wahl(b.g, TEXT_GROESSEN, 'normal'));
    if (art === 'zaehler') { z.x = zeileSauber(b.x, MAX.zaehler); z.ende = zeileSauber(b.ende, MAX.zaehler); z.bis = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(b.bis || '') ? b.bis : ''; }
    aus.push(z);
  }
  return aus;
}

// Die Textfelder eines Bausteins: [Schluessel, Feld]
export const textFelder = b => (['titel', 'text', 'liste', 'knopf'].includes(b.art) ? [[`b.${b.id}`, 'x']] : b.art === 'zaehler' ? [[`b.${b.id}`, 'x'], [`b.${b.id}.ende`, 'ende']] : []);

// ─── HTML ────────────────────────────────────────────────────────────
const UHR = { de: ['Tage', 'Std.', 'Min.', 'Sek.'], en: ['days', 'hrs', 'min', 'sec'], es: ['días', 'h', 'min', 's'] };

// texte: eigene Fassungen der gewaehlten Sprache { 'b.<id>': … } · jahre: um so
// viele Jahre rueckt ein jaehrlicher Countdown weiter · entwurf: im Gestalter,
// dort tragen Texte ihre Rohfassung mit und leere Bilder einen Platzhalter.
export function bausteineHtml(liste, { texte = {}, sprache = 'de', jahre = 0, entwurf = false } = {}) {
  const einer = b => {
    const wort = (k = `b.${b.id}`, feld = 'x') => texte[k] ?? b[feld] ?? '';
    const x = wort(), stil = [b.lage && `text-align:${{ links: 'left', mitte: 'center', rechts: 'right' }[b.lage]}`, b.farbe && `color:${b.farbe}`].filter(Boolean).join(';');
    const kopf = (kl, mehr = '') => `class="${kl}" data-b="${b.id}"${stil ? ` style="${stil}"` : ''}${mehr}`;
    const t = ` data-t="b.${b.id}"${entwurf ? ` data-roh="${esc(x)}"` : ''}`;
    if (b.art === 'titel') { const tag = { zeile: 'p', klein: 'h3' }[b.g] || 'h2'; return x || entwurf ? `<${tag} ${kopf(`bs-titel ${b.g || 'normal'}`, t)}>${textHtml(x)}</${tag}>` : ''; }
    if (b.art === 'text') return x.trim() || entwurf ? `<div ${kopf(`bs-text ${b.g || 'normal'}${b.fett ? ' fett' : ''}${b.kursiv ? ' kursiv' : ''}`, t)}>${textHtml(x)}</div>` : '';
    if (b.art === 'liste') { const tag = b.stil === 'zahlen' ? 'ol' : 'ul'; return `<${tag} ${kopf(`bs-liste ${b.stil || 'punkte'}`)}>${x.split('\n').filter(p => p.trim()).map(p => `<li>${textHtml(p)}</li>`).join('')}</${tag}>`; }
    if (b.art === 'knopf') return x || entwurf ? `<p ${kopf('bs-knopfzeile')}><a class="bs-knopf ${b.stil || ''}" href="${esc(b.ziel)}"${fremd(b.ziel) ? ' target="_blank" rel="noopener noreferrer"' : ''}${t}>${esc(x)}</a></p>` : '';
    if (b.art === 'bild') return b.bild ? `<p ${kopf(`bs-bild ${b.g || 'voll'}`)}><img src="${esc(b.bild)}" alt="${esc(b.alt || '')}" loading="lazy"></p>` : entwurf ? `<p ${kopf('bs-leer')}>Foto wählen</p>` : '';
    if (b.art === 'bilder') return b.bilder.length ? `<div ${kopf('bs-bilder')}>${b.bilder.map(y => `<img src="${esc(y.bild)}" alt="${esc(y.alt || '')}" loading="lazy">`).join('')}</div>` : entwurf ? `<p ${kopf('bs-leer')}>Fotos wählen</p>` : '';
    if (b.art === 'linie') return `<div ${kopf(`bs-linie ${b.stil || 'linie'}`)} role="presentation">${{ punkte: '• • •', stern: '✦' }[b.stil] || ''}</div>`;
    if (b.art === 'abstand') return `<div ${kopf(`bs-abstand ${b.g || 'normal'}`)}></div>`;
    if (b.art === 'zaehler') {
      if (!b.bis) return entwurf ? `<p ${kopf('bs-leer')}>Datum für den Countdown wählen</p>` : '';
      const bis = `${Number(b.bis.slice(0, 4)) + jahre}${b.bis.slice(4)}`;
      return `<div ${kopf('bs-zaehler', ` data-bis="${bis}" data-ende="${esc(wort(`b.${b.id}.ende`, 'ende'))}"`)}>${x ? `<p${t}>${esc(x)}</p>` : ''}<div class="bs-uhr">${UHR[sprache].map(n => `<span><b>–</b><small>${n}</small></span>`).join('')}</div></div>`;
    }
    return '';
  };
  // Aufeinander folgende Bausteine mit „links“ und „rechts“ bilden zwei Spalten.
  let html = '', links = '', rechts = '';
  const zeileEnde = () => { if (links || rechts) html += `<div class="bs-zwei"><div>${links}</div><div>${rechts}</div></div>`; links = rechts = ''; };
  for (const b of liste || []) {
    if (b.sp === 'links') { if (rechts) zeileEnde(); links += einer(b); } else if (b.sp === 'rechts') rechts += einer(b);
    else { zeileEnde(); html += einer(b); }
  }
  zeileEnde();
  return `<div class="bs">${html}</div>`;
}

// Countdowns unter „wurzel“ laufen lassen; gibt das Anhalten zurueck.
export function zaehlerStarten(wurzel) {
  const alle = [...wurzel.querySelectorAll('.bs-zaehler[data-bis]')];
  if (!alle.length) return () => {};
  const takt = () => {
    for (const el of alle) {
      const s = Math.floor((new Date(el.dataset.bis) - Date.now()) / 1000), uhr = el.querySelector('.bs-uhr');
      if (s <= 0) { if (!el.classList.contains('um')) { el.classList.add('um'); el.textContent = el.dataset.ende; } continue; }
      [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((n, i) => { const b = uhr.children[i].firstChild, w = i ? String(n).padStart(2, '0') : String(n); if (b.textContent !== w) b.textContent = w; });
    }
  };
  takt();
  const z = setInterval(takt, 1000);
  return () => clearInterval(z);
}

// ─── CSS ─────────────────────────────────────────────────────────────
// Farben und Ecken kommen aus den Variablen der Seite.
export const BAUSTEIN_CSS = `
.bs,.bs-zwei>div{display:flex;flex-direction:column;gap:18px;min-width:0}
.bs>*,.bs-zwei>div>*{margin:0;max-width:100%}
.bs-titel{font-family:var(--font-display);font-weight:600;letter-spacing:-.02em;line-height:1.12;color:var(--fg);text-wrap:balance;white-space:pre-line}
.bs-titel.normal{font-size:clamp(1.6rem,3.2vw,2.25rem)}.bs-titel.gross{font-size:clamp(2.1rem,5vw,3.2rem)}.bs-titel.klein{font-size:1.2rem}
.bs-titel.zeile{font-family:var(--font-body);font-size:.78rem;letter-spacing:.12em;text-transform:uppercase;color:var(--accent)}
.bs-text{white-space:pre-line;line-height:1.65;color:var(--fg-muted);overflow-wrap:break-word}.bs-text.gross{font-size:1.14rem}.bs-text.klein{font-size:.88rem}.bs-text.fett{font-weight:700}.bs-text.kursiv{font-style:italic}
.bs-text strong{color:var(--fg);font-weight:600}
.bs-text a,.bs-liste a,.bs-titel a{color:var(--accent);text-decoration:underline;text-underline-offset:3px}
.bs-liste{list-style:none;padding:0;display:grid;gap:10px;color:var(--fg-muted);line-height:1.55;counter-reset:bs}
.bs-liste li{position:relative;padding-left:28px;counter-increment:bs}
.bs-liste li::before{position:absolute;left:0;top:0;color:var(--accent);font-weight:700;content:"✓"}
.bs-liste.punkte li::before{content:"";left:3px;top:.55em;width:8px;height:8px;border-radius:3px;background:var(--accent)}.bs-liste.zahlen li::before{content:counter(bs) "."}
.bs-knopf{display:inline-flex;align-items:center;justify-content:center;padding:12px 22px;border-radius:var(--radius);background:var(--accent-2);border:1px solid var(--accent-2);color:#fff;font-weight:600;text-decoration:none;line-height:1.3;transition:filter .2s}
.bs-knopf:hover{filter:brightness(1.12)}.bs-knopf.rand{background:transparent;border-color:color-mix(in srgb,var(--fg) 35%,transparent);color:var(--fg)}
.bs-bild img,.bs-bilder img{display:inline-block;width:100%;height:auto;border-radius:var(--radius)}.bs-bild.klein img{width:40%}.bs-bild.mittel img{width:70%}
.bs-bilder{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}.bs-bilder img{aspect-ratio:4/3;object-fit:cover}
.bs-linie{color:var(--accent);text-align:center;line-height:1}.bs-linie.linie{height:1px;background:color-mix(in srgb,var(--fg) 18%,transparent)}
.bs-abstand.klein{height:4px}.bs-abstand.normal{height:22px}.bs-abstand.gross{height:58px}
.bs-zwei{display:grid;grid-template-columns:1fr 1fr;gap:18px clamp(20px,4vw,52px);align-items:center}
.bs-zaehler{color:var(--fg)}.bs-zaehler p{margin:0 0 8px;color:var(--fg-muted);font-size:.92rem}
.bs-uhr{display:inline-grid;grid-template-columns:repeat(4,minmax(54px,auto));gap:8px}
.bs-uhr span{display:grid;gap:2px;padding:9px 8px;border-radius:calc(var(--radius)*.7);background:color-mix(in srgb,var(--fg) 8%,transparent);text-align:center}
.bs-uhr b{font-size:1.45rem;line-height:1.1;font-variant-numeric:tabular-nums}.bs-uhr small{font-size:.68rem;color:var(--fg-muted)}
.bs-leer{padding:26px;border:1.5px dashed color-mix(in srgb,var(--fg) 30%,transparent);border-radius:var(--radius);text-align:center;color:var(--fg-subtle);font-size:.9rem}
.eigener{padding:clamp(3.2rem,7vw,5rem) 0}.eigener-innen{width:calc(min(1280px,100%) - 48px);margin:auto}.eigener-innen.schmal{width:min(720px,100% - 48px)}.eigener-innen.breit{width:min(1560px,100% - 48px)}
.eigener .bs>.bs-text,.eigener .bs>.bs-liste{max-width:74ch}.eigener .bs>[style*="text-align:center"]{margin-inline:auto}.eigener .bs>[style*="text-align:right"]{margin-left:auto}
@media(min-width:1024px){.eigener-innen.normal{width:calc(min(1280px,100%) - 64px)}}
@media(max-width:640px){.bs-zwei{grid-template-columns:1fr}.bs-bild.klein img{width:60%}.bs-bild.mittel img{width:85%}.bs-uhr{grid-template-columns:repeat(4,1fr);width:100%}}`;

// Ein eigener Abschnitt der Startseite. Server und React bauen ihn aus
// denselben Teilen, damit beim Laden nichts springt.
export const eigenerKlasse = 'eigener surface-base';
export const eigenerInnen = (e, o) => `<div class="eigener-innen ${e.breite || 'normal'}">${bausteineHtml(e.bausteine, o)}</div>`;

// Kurzschrift des Assistenten → Bausteine:
//   „# Titel“, „## Kleiner Titel“, „~ kleine Zeile“, „- Punkt“, „---“,
//   „[[Knopf|Ziel]]“, „![Beschreibung](Bildpfad)“, „@ 2027-01-01T00:00 | davor | danach“,
//   alles andere ist Text; Leerzeilen darin bleiben.
// „saat“ macht die Kennungen eindeutig und bei jedem Lauf gleich.
export function inhaltLesen(roh, saat, grund = {}) {
  const aus = [], neu = b => aus.push({ id: hash(`${saat}.${aus.length}.${b.art}`), ...grund, ...b });
  let offen = null;
  for (const roheZeile of String(roh || '').split('\n')) {
    const z = roheZeile.trim(), m = z.match(/^(#{1,2}|~|-|•|@)\s+(.+)$/), k = z.match(/^\[\[(.+?)\|(.+?)\]\]$/), f = z.match(/^!\[(.*?)\]\((\S+)\)$/);
    if (m && /[-•]/.test(m[1])) { if (offen?.art === 'liste') offen.x += '\n' + m[2]; else { neu({ art: 'liste', x: m[2] }); offen = aus[aus.length - 1]; } continue; }
    if (offen?.art === 'liste') offen = null;
    if (m && m[1] === '@') { const [bis, x = '', ende = ''] = m[2].split('|').map(t => t.trim()); neu({ art: 'zaehler', bis, x, ende }); offen = null; continue; }
    if (m) { neu({ art: 'titel', x: m[2], ...({ '##': { g: 'klein' }, '~': { g: 'zeile' } }[m[1]] || {}) }); offen = null; continue; }
    if (k) { neu({ art: 'knopf', x: k[1].trim(), ziel: k[2].trim() }); offen = null; continue; }
    if (f) { neu({ art: 'bild', bild: f[2], alt: f[1] }); offen = null; continue; }
    if (/^-{3,}$/.test(z)) { neu({ art: 'linie' }); offen = null; continue; }
    if (offen) offen.x += '\n' + z; else if (z) { neu({ art: 'text', x: z }); offen = aus[aus.length - 1]; }
  }
  for (const b of aus) if (b.art === 'text') b.x = b.x.trimEnd();
  return aus;
}
