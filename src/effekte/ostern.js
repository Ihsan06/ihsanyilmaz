// Ostern ueber der ganzen Seite: Bluetenregen, Osterhase und Eiersuche.
//
//   import { start } from '@/effekte/ostern';
//   const stop = start({ staerke: 1, dauer: 0, ebene: 60 });
//
//   1. Bluetenregen auf der Leinwand, dazwischen ein paar Schmetterlinge.
//   2. Der Osterhase (SVG) hoppelt am unteren Rand durchs Bild. Beim ersten
//      Mal versteckt er fuenf Eier; wer eines anklickt, laesst ein Kueken
//      schluepfen. Sind alle gefunden, regnet es Konfetti. Danach schaut der
//      Hase ab und zu wieder vorbei oder lugt nur am Rand herein.
//
// Nur solange man oben auf der Seite ist: weggescrollt blenden Blueten und
// Eier aus, der Hase hoppelt seinen Lauf zu Ende, danach steht alles still.
// staerke 0,5–2 (Menge, Groesse von Hase und Eiern), dauer in Sekunden (0 =
// endlos, danach raeumt sich alles selbst weg), ebene = z-index. Nur die Eier
// sind anklickbar, sonst faengt nichts die Maus. Wer „Bewegung reduzieren“
// eingestellt hat, sieht nichts davon.

const SCHRIFT = "'Comic Sans MS', 'Chalkboard SE', 'Comic Neue', cursive";

// Alle Regeln haengen an .effekt-ostern, alle @keyframes heissen ef-ostern-*.
const CSS = `
.effekt-ostern { position: fixed; inset: 0; overflow: hidden; pointer-events: none; }
.effekt-ostern, .effekt-ostern * { box-sizing: border-box; }
.effekt-ostern svg { max-width: none; }
.effekt-ostern .ef-bild { position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; display: block; }

/* Hase und Eier stehen auf einer Linie, --boden ueber dem unteren Rand (setzt das Skript). */
.effekt-ostern .ef-hase { position: absolute; left: 0; bottom: var(--boden, 14px); width: calc(clamp(84px, 8.5vw, 118px) * var(--staerke, 1)); display: none; will-change: transform; filter: drop-shadow(0 6px 8px rgba(0, 0, 0, .35)); }
.effekt-ostern .ef-hase[class*="ef-lauf-"], .effekt-ostern .ef-hase[class*="ef-lugen-"] { display: block; }
.effekt-ostern .ef-hase svg { width: 100%; height: auto; display: block; overflow: visible; }
.effekt-ostern .ef-hase-koerper { transform-origin: 50% 100%; animation: ef-ostern-hoppeln .62s ease-in-out infinite; }
.effekt-ostern .ef-lauf-rechts { animation: ef-ostern-rechts var(--laufzeit, 9s) linear forwards; }
.effekt-ostern .ef-lauf-links { animation: ef-ostern-links var(--laufzeit, 9s) linear forwards; }
.effekt-ostern .ef-lauf-links svg, .effekt-ostern .ef-lugen-rechts svg { transform: scaleX(-1); }
/* Hereinlugen: vom Rand her kommt nur der Kopf ins Bild, Ohren wackeln, weg. */
.effekt-ostern .ef-lugen-links { animation: ef-ostern-lugen-links 4.4s ease-in-out forwards; }
.effekt-ostern .ef-lugen-rechts { left: auto; right: 0; animation: ef-ostern-lugen-rechts 4.4s ease-in-out forwards; }
.effekt-ostern .ef-lugen-links .ef-hase-koerper, .effekt-ostern .ef-lugen-rechts .ef-hase-koerper { animation: none; }
.effekt-ostern .ef-ohr { transform-box: fill-box; transform-origin: 50% 100%; animation: ef-ostern-ohr .62s ease-in-out infinite; }
.effekt-ostern .ef-ohr2 { animation-delay: -.31s; }
@keyframes ef-ostern-hoppeln { 0%, 100% { transform: translateY(0) scale(1.06, .94); } 40% { transform: translateY(-28px) scale(.96, 1.06); } 70% { transform: translateY(-10px) scale(1, 1); } }
@keyframes ef-ostern-ohr { 0%, 100% { transform: rotate(-7deg); } 50% { transform: rotate(8deg); } }
@keyframes ef-ostern-rechts { from { transform: translateX(-120%); } to { transform: translateX(100vw); } }
@keyframes ef-ostern-links { from { transform: translateX(100vw); } to { transform: translateX(-120%); } }
@keyframes ef-ostern-lugen-links { 0% { transform: translateX(-112%); } 28% { transform: translateX(-30%); } 72% { transform: translateX(-30%); } 100% { transform: translateX(-112%); } }
@keyframes ef-ostern-lugen-rechts { 0% { transform: translateX(112%); } 28% { transform: translateX(30%); } 72% { transform: translateX(30%); } 100% { transform: translateX(112%); } }

/* Die Eier: anklickbar, zweiteilig (oben/unten) fuer das Schluepfen. Die untere
   Haelfte reicht etwas unter die obere, sonst blitzt auf Dunkel die Naht durch. */
.effekt-ostern .ef-eier { position: absolute; inset: 0; transition: opacity 1.2s ease; }
.effekt-ostern.ef-ruht .ef-eier { opacity: 0; visibility: hidden; transition: opacity 1.2s ease, visibility 0s 1.2s; }
.effekt-ostern.ef-ruht .ef-ei { pointer-events: none; }
.effekt-ostern .ef-ei { position: absolute; bottom: var(--boden, 14px); width: calc(38px * var(--staerke, 1)); height: calc(47px * var(--staerke, 1)); margin: 0 0 0 calc(-19px * var(--staerke, 1)); padding: 0; border: 0; background: none; cursor: pointer; pointer-events: auto; touch-action: manipulation; -webkit-tap-highlight-color: transparent; filter: drop-shadow(0 3px 3px rgba(0, 0, 0, .35)); transition: transform .2s; }
.effekt-ostern .ef-ei:hover, .effekt-ostern .ef-ei:focus-visible { transform: scale(1.12); }
.effekt-ostern .ef-ei:focus { outline: none; }
.effekt-ostern .ef-ei:focus-visible { outline: 2px solid #ffd93d; outline-offset: 4px; border-radius: 50%; }
.effekt-ostern .ef-ei-teil { position: absolute; inset: 0; animation: ef-ostern-plumps .6s cubic-bezier(.3, 1.5, .5, 1) both; }
.effekt-ostern .ef-ei-teil svg { width: 100%; height: 100%; display: block; }
.effekt-ostern .ef-ei-oben { clip-path: polygon(0 0, 100% 0, 100% 50%, 82% 57%, 66% 49%, 50% 58%, 34% 49%, 18% 57%, 0 50%); }
.effekt-ostern .ef-ei-unten { clip-path: polygon(0 47%, 18% 54%, 34% 46%, 50% 55%, 66% 46%, 82% 54%, 100% 47%, 100% 100%, 0 100%); }
.effekt-ostern .ef-gefunden { cursor: default; pointer-events: none; transform: none; }
.effekt-ostern .ef-gefunden .ef-ei-oben { animation: ef-ostern-schale .9s ease-out forwards; }
@keyframes ef-ostern-plumps { 0% { transform: translateY(-40px) scale(.6); opacity: 0; } 60% { opacity: 1; } 100% { transform: translateY(0) scale(1); opacity: 1; } }
@keyframes ef-ostern-schale { to { transform: translate(-12px, -40px) rotate(-35deg); opacity: 0; } }
.effekt-ostern .ef-kueken { position: absolute; left: 50%; bottom: 12px; width: 64px; height: 64px; margin-left: -32px; transform-origin: 50% 100%; animation: ef-ostern-kueken 3s ease-out forwards; }
.effekt-ostern .ef-kueken svg { width: 100%; height: 100%; display: block; }
.effekt-ostern .ef-kueken i { position: absolute; left: 50px; top: -16px; padding: 3px 10px; border-radius: 12px 12px 12px 2px; background: #fff; color: #c9573b; font: 700 16px/1.4 ${SCHRIFT}; letter-spacing: normal; text-transform: none; white-space: nowrap; box-shadow: 0 2px 6px rgba(0, 0, 0, .25); }
.effekt-ostern .ef-kueken.ef-am-rand i { left: auto; right: 50px; border-radius: 12px 12px 2px 12px; }
@keyframes ef-ostern-kueken { 0% { transform: translateY(16px) scale(.3); opacity: 0; } 15% { transform: translateY(-8px) scale(1.1); opacity: 1; } 25% { transform: translateY(0) scale(1); } 82% { opacity: 1; transform: translateY(0); } 100% { opacity: 0; transform: translateY(-14px); } }
`;

// Der Hase: Ohren (wackeln), Schwanz, Koerper, Pfoten, Gesicht, Korb mit Eiern.
const HASE = `
<svg viewBox="0 0 150 120" xmlns="http://www.w3.org/2000/svg">
  <path class="ef-ohr ef-ohr2" d="M70 44 C56 24 52 4 64 5 C76 8 80 30 78 44 Z" fill="#efe1d2"/>
  <path class="ef-ohr ef-ohr2" d="M72 42 C62 28 60 12 66 11 C73 14 76 30 76 42 Z" fill="#f5b7c4"/>
  <path class="ef-ohr ef-ohr1" d="M80 42 C74 14 86 -4 96 6 C104 16 96 36 88 44 Z" fill="#f7ede2"/>
  <path class="ef-ohr ef-ohr1" d="M82 40 C78 20 86 6 92 10 C97 18 92 32 87 40 Z" fill="#f5b7c4"/>
  <circle cx="26" cy="88" r="9" fill="#fff"/>
  <ellipse cx="60" cy="84" rx="34" ry="24" fill="#f7ede2"/>
  <ellipse cx="62" cy="90" rx="20" ry="13" fill="#fffaf4"/>
  <ellipse cx="40" cy="98" rx="15" ry="9" fill="#ecdccb"/>
  <ellipse cx="50" cy="108" rx="17" ry="6" fill="#f7ede2"/>
  <circle cx="82" cy="58" r="21" fill="#f7ede2"/>
  <circle cx="92" cy="62" r="4" fill="#f5b7c4" opacity=".75"/>
  <circle cx="90" cy="53" r="3.2" fill="#2b2420"/><circle cx="91" cy="52" r="1" fill="#fff"/>
  <ellipse cx="101" cy="60" rx="3.2" ry="2.3" fill="#e88ca0"/>
  <path d="M98 63 q3 3 6 0" fill="none" stroke="#b07a6a" stroke-width="1.4" stroke-linecap="round"/>
  <rect x="99" y="64" width="4" height="4.5" rx="1" fill="#fff"/>
  <path d="M103 60 l13 -4 M103 63 l13 2" stroke="#c9b9a9" stroke-width="1.2" stroke-linecap="round"/>
  <circle cx="72" cy="42" r="3.4" fill="#f94144"/><circle cx="72" cy="42" r="1.3" fill="#ffd93d"/>
  <ellipse cx="96" cy="88" rx="8" ry="5.5" fill="#f7ede2"/>
  <path d="M104 84 C108 64 132 64 136 84" fill="none" stroke="#a66d33" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="111" cy="81" rx="6" ry="7.5" fill="#f9c74f"/><ellipse cx="122" cy="79" rx="6" ry="7.5" fill="#90be6d"/><ellipse cx="132" cy="81" rx="6" ry="7.5" fill="#bfa2db"/>
  <circle cx="110" cy="80" r="1.4" fill="#fff"/><circle cx="123" cy="78" r="1.4" fill="#fff"/><circle cx="131" cy="80" r="1.4" fill="#fff"/>
  <path d="M101 84 L140 84 L134 110 L107 110 Z" fill="#c98b4a"/>
  <path d="M104 92 h33 M106 100 h29" stroke="#a66d33" stroke-width="2"/>
  <path d="M99 83 h43" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/>
</svg>
`;

const KUEKEN = '<svg viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="22" cy="27" r="14" fill="#ffd93d"/><circle cx="22" cy="14" r="10" fill="#ffd93d"/><path d="M30 14 l7 2.5 -7 2.5z" fill="#f3722c"/><circle cx="25.5" cy="12.5" r="1.8" fill="#2b2420"/><circle cx="26" cy="12" r=".6" fill="#fff"/><path d="M9 27 q-7 -4 -3 -10" stroke="#f9c74f" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M17 40 l-2 4 M27 40 l2 4 M15 44 h5 M24 44 h5" stroke="#f3722c" stroke-width="2" stroke-linecap="round"/><path d="M18 5 q4 -6 8 0" stroke="#f9c74f" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="18" cy="16" r="2.2" fill="#f8a5c2" opacity=".7"/></svg>';

const EIER = 5;
const EI_FARBEN = [['#f9c74f', '#f3722c'], ['#bfa2db', '#8e6cc1'], ['#90be6d', '#2f7a4d'], ['#f8a5c2', '#e07a5f'], ['#8ecae6', '#3d7ea6'], ['#ffd93d', '#f94144']];
const EI_PFAD = 'M20 2 C31 2 38 18 38 30 C38 41 30 48 20 48 C10 48 2 41 2 30 C2 18 9 2 20 2Z';
const BLUETEN_FARBEN = ['#f8b4c8', '#fcd5e0', '#ffffff', '#fde68a', '#f9c9d6'];
const FALTER_FARBEN = ['#f8a5c2', '#ffd93d', '#bfa2db', '#8ecae6'];
const KONFETTI_FARBEN = ['#f9c74f', '#f3722c', '#f8a5c2', '#bfa2db', '#90be6d', '#8ecae6', '#fff'];
// Worauf auf der Seite kein Ei liegen soll.
const ANKLICKBAR = 'a, button, input, select, textarea, label, summary, [role="button"]';

const zufall = liste => liste[Math.floor(Math.random() * liste.length)];

// Ein Ei mit Streifen, Punkten oder Zacken; teil (u/o) macht die Kennung eindeutig.
function eiSvg(nr, teil, f1, f2, muster) {
  const id = `ef-ei-${nr}-${teil}`;
  let deko;
  if (muster === 0) deko = `<rect y="15" width="40" height="5" fill="${f2}"/><rect y="27" width="40" height="3" fill="${f2}"/><circle cx="12" cy="38" r="2.2" fill="${f2}"/><circle cx="26" cy="39" r="2.2" fill="${f2}"/>`;
  else if (muster === 1) deko = `<circle cx="12" cy="16" r="3" fill="${f2}"/><circle cx="26" cy="22" r="3.4" fill="${f2}"/><circle cx="14" cy="32" r="3.6" fill="${f2}"/><circle cx="28" cy="38" r="2.6" fill="${f2}"/><circle cx="22" cy="9" r="2" fill="${f2}"/>`;
  else deko = `<path d="M0 18 l5 -4 5 4 5 -4 5 4 5 -4 5 4 5 -4 5 4" fill="none" stroke="${f2}" stroke-width="2.4"/><path d="M0 32 l5 -4 5 4 5 -4 5 4 5 -4 5 4 5 -4 5 4" fill="none" stroke="${f2}" stroke-width="2.4"/>`;
  return `<svg viewBox="0 0 40 50" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><clipPath id="${id}"><path d="${EI_PFAD}"/></clipPath></defs>
    <path d="${EI_PFAD}" fill="${f1}"/><g clip-path="url(#${id})">${deko}</g>
    <ellipse cx="14" cy="15" rx="4" ry="7" fill="rgba(255,255,255,.4)" transform="rotate(-18 14 15)"/></svg>`;
}

let laufend = null;          // stop() des laufenden Effekts – ein zweites start() ersetzt den ersten

export function start({ staerke = 1, dauer = 0, ebene = 60 } = {}) {
  if (typeof window === 'undefined') return () => {};
  if (laufend) laufend();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const F = Math.min(2, Math.max(.5, Number(staerke) || 1));
  const sekunden = Math.max(0, Number(dauer) || 0);

  // ─── Geruest ───
  // Die Wurzel selbst traegt kein aria-hidden, weil die Eier Knoepfe sind;
  // alles rein Dekorative ist einzeln ausgeblendet.
  const stil = document.createElement('style');
  stil.dataset.effekt = 'ostern';
  stil.textContent = CSS;
  document.head.appendChild(stil);
  const wurzel = document.createElement('div');
  wurzel.className = 'effekt effekt-ostern';
  wurzel.style.zIndex = String(ebene);
  wurzel.style.setProperty('--staerke', String(F));
  wurzel.innerHTML = `<canvas class="ef-bild" aria-hidden="true"></canvas>
    <div class="ef-hase" aria-hidden="true"><div class="ef-hase-koerper">${HASE}</div></div>
    <div class="ef-eier"></div>`;
  document.body.appendChild(wurzel);
  const leinwand = wurzel.querySelector('.ef-bild');
  const ctx = leinwand.getContext('2d');
  const hase = wurzel.querySelector('.ef-hase');
  const nest = wurzel.querySelector('.ef-eier');

  // Alle Lauscher und Uhren an einer Stelle, damit stop() nichts vergisst.
  const abbruch = new AbortController();
  const hoeren = (ziel, art, fn, passiv = true) => ziel.addEventListener(art, fn, { passive: passiv, signal: abbruch.signal });
  const uhren = new Set();
  function spaeter(fn, ms) {
    const id = setTimeout(() => { uhren.delete(id); fn(); }, ms);
    uhren.add(id);
    return id;
  }
  function vergessen(id) { clearTimeout(id); uhren.delete(id); }

  let beendet = false, ende = false;           // ende = Dauer vorbei: nichts Neues mehr
  let bildId = 0, zuletzt = 0;
  let sichtbar = false, sicht = 0;             // Soll und Ist der Deckkraft der Blueten
  let breite = 1, hoehe = 1;
  let blueten = [], falter = [], konfetti = [];

  function stop() {
    if (beendet) return;
    beendet = true;
    if (laufend === stop) laufend = null;
    abbruch.abort();
    uhren.forEach(clearTimeout);
    uhren.clear();
    cancelAnimationFrame(bildId);
    blueten = []; falter = []; konfetti = [];
    wurzel.remove();
    stil.remove();
  }
  laufend = stop;

  const oben = () => window.scrollY < window.innerHeight * .75;
  const darf = () => !ende && !document.hidden && oben();

  // ─── Bluetenregen ───
  function groesse() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    breite = Math.max(1, wurzel.clientWidth);
    hoehe = Math.max(1, wurzel.clientHeight);
    leinwand.width = Math.round(breite * dpr);
    leinwand.height = Math.round(hoehe * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (ende) return;
    const n = Math.round(Math.min(90, breite / 13) * F);
    while (blueten.length < n) blueten.push(bluete(true));
    blueten.length = n;
    const m = Math.round((breite < 700 ? 2 : 4) * F);
    while (falter.length < m) falter.push(schmetterling());
    falter.length = m;
  }
  function bluete(irgendwo) {
    return {
      x: Math.random() * breite, y: irgendwo ? Math.random() * hoehe : -14, g: 4 + Math.random() * 6,
      v: 16 + Math.random() * 22, w: Math.random() * Math.PI * 2, dreh: Math.random() * Math.PI * 2, drehV: (Math.random() - .5) * 2.4,
      a: .55 + Math.random() * .4, farbe: zufall(BLUETEN_FARBEN),
    };
  }
  function schmetterling() {
    return {
      x: Math.random() * breite, y: hoehe * (.15 + Math.random() * .55), g: 9 + Math.random() * 7,
      vx: (Math.random() < .5 ? -1 : 1) * (18 + Math.random() * 16), w: Math.random() * Math.PI * 2, schlag: Math.random() * Math.PI * 2,
      farbe: zufall(FALTER_FARBEN),
    };
  }
  function konfettiRegen() {
    for (let i = 0; i < (breite < 640 ? 140 : 220); i++) {
      const w = Math.random() * Math.PI * 2, v = 160 + Math.random() * 360;
      konfetti.push({
        x: breite / 2, y: hoehe * .45, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 180,
        g: 4 + Math.random() * 6, dreh: Math.random() * Math.PI, drehV: (Math.random() - .5) * 12,
        farbe: zufall(KONFETTI_FARBEN), leben: 2.6 + Math.random() * 1.4,
      });
    }
    starten();
  }

  function malen(zeit) {
    bildId = 0;
    const dt = Math.min(.05, Math.max(0, (zeit - zuletzt) / 1000));
    zuletzt = zeit;
    // Weich ein- und ausblenden: 1,2 s beim Scrollen, 2,5 s am Ende der Dauer.
    sicht = sichtbar ? Math.min(1, sicht + dt / 1.2) : Math.max(0, sicht - dt / (ende ? 2.5 : 1.2));
    ctx.clearRect(0, 0, breite, hoehe);
    if (sicht > 0) { bluetenMalen(zeit, dt); falterMalen(dt); }
    // Konfetti (nach der Eiersuche): fliegt auseinander, trudelt, faellt.
    for (let i = konfetti.length - 1; i >= 0; i--) {
      const k = konfetti[i];
      k.leben -= dt;
      if (k.leben <= 0 || k.y > hoehe + 20) { konfetti.splice(i, 1); continue; }
      k.vy += 420 * dt; k.vx *= (1 - 1.6 * dt);
      k.x += k.vx * dt; k.y += k.vy * dt; k.dreh += k.drehV * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, k.leben);
      ctx.translate(k.x, k.y); ctx.rotate(k.dreh);
      ctx.fillStyle = k.farbe; ctx.fillRect(-k.g / 2, -k.g / 4, k.g, k.g / 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (sichtbar || sicht > 0 || konfetti.length) bildId = requestAnimationFrame(malen);
  }
  // Blueten: kleine Blaetter, die trudelnd sinken.
  function bluetenMalen(zeit, dt) {
    const wind = Math.sin(zeit / 3100) * 18 + Math.sin(zeit / 1100) * 6;
    for (let i = 0; i < blueten.length; i++) {
      const b = blueten[i];
      b.w += dt * 1.3; b.dreh += b.drehV * dt;
      b.x += (wind + Math.sin(b.w) * 14) * dt;
      b.y += b.v * dt;
      if (b.y > hoehe + 12) { if (ende) blueten.splice(i--, 1); else blueten[i] = bluete(false); continue; }
      if (b.x < -12) b.x = breite + 10; else if (b.x > breite + 12) b.x = -10;
      ctx.save();
      ctx.globalAlpha = b.a * sicht;
      ctx.translate(b.x, b.y);
      ctx.rotate(b.dreh);
      ctx.fillStyle = b.farbe;
      ctx.beginPath(); ctx.ellipse(0, 0, b.g, b.g * .55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  // Schmetterlinge: flattern in Wellen quer durchs Bild.
  function falterMalen(dt) {
    for (let j = falter.length - 1; j >= 0; j--) {
      const f = falter[j];
      f.w += dt * 2.2; f.schlag += dt * 18;
      f.x += f.vx * dt;
      f.y += Math.sin(f.w) * 22 * dt;
      if (f.x < -30 || f.x > breite + 30) {
        if (ende) { falter.splice(j, 1); continue; }   // Dauer vorbei: fliegt hinaus
        f.x = f.x < -30 ? breite + 20 : -20; f.y = hoehe * (.15 + Math.random() * .55);
      }
      const auf = .3 + Math.abs(Math.sin(f.schlag)) * .7;
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.vx < 0) ctx.scale(-1, 1);
      ctx.fillStyle = f.farbe; ctx.globalAlpha = .9 * sicht;
      ctx.beginPath(); ctx.ellipse(-f.g * .55 * auf, -f.g * .25, f.g * .6 * auf, f.g * .5, -.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(f.g * .55 * auf, -f.g * .25, f.g * .6 * auf, f.g * .5, .4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-f.g * .4 * auf, f.g * .3, f.g * .4 * auf, f.g * .35, .3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(f.g * .4 * auf, f.g * .3, f.g * .4 * auf, f.g * .35, -.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7d5aa6'; ctx.beginPath(); ctx.ellipse(0, 0, f.g * .12, f.g * .5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  // Die Bilderschleife laeuft nur, solange es etwas zu zeichnen gibt.
  function starten() {
    if (beendet || bildId || document.hidden || !(sichtbar || sicht > 0 || konfetti.length)) return;
    zuletzt = performance.now();
    bildId = requestAnimationFrame(malen);
  }
  // Oben auf der Seite: alles an. Weggescrollt oder Dauer vorbei: ausblenden.
  function pruefen() {
    const jetzt = !ende && oben();
    if (jetzt === sichtbar) return;
    sichtbar = jetzt;
    wurzel.classList.toggle('ef-ruht', !jetzt);
    starten();
  }

  // ─── Die Linie, auf der Hase und Eier stehen ───
  // Knapp ueber dem unteren Rand. Liegt dort etwas Anklickbares der Seite
  // (Leiste, Knoepfe), rueckt die Linie so weit nach oben, bis sie frei ist.
  const belegt = (x, y) => document.elementsFromPoint(x, y).some(el => !wurzel.contains(el) && el.closest(ANKLICKBAR));
  function linieSetzen() {
    const frei = boden => {
      for (let i = 0; i <= 12; i++) {
        const x = breite * (.05 + .9 * i / 12);
        if (belegt(x, hoehe - boden - 6 * F) || belegt(x, hoehe - boden - 40 * F)) return false;
      }
      return true;
    };
    let linie = 14;
    for (let boden = 14; boden < hoehe * .45; boden += 28) if (frei(boden)) { linie = boden; break; }
    wurzel.style.setProperty('--boden', linie + 'px');
    return linie;
  }

  // ─── Die Eiersuche ───
  // Fuenf Stellen auf der Linie, mit Abstand, etwas Luft an beiden Raendern
  // und moeglichst nicht ueber einem Knopf der Seite.
  function stellen(boden) {
    const links = breite * .07, rechts = breite * .93, liste = [];
    const abstand = (rechts - links) / EIER;
    for (let i = 0; i < EIER; i++) {
      let x = 0;
      for (let versuch = 0; versuch < 8; versuch++) {
        x = links + abstand * (i + .5) + (Math.random() - .5) * abstand * .5;
        if (!belegt(x, hoehe - boden - 23 * F)) break;
      }
      liste.push(x);
    }
    return liste;
  }
  let gefunden = 0;
  const farben = [...EI_FARBEN].sort(() => Math.random() - .5);   // jedes Ei eine andere
  function eiFinden(ei) {
    if (ei.classList.contains('ef-gefunden')) return;
    ei.classList.add('ef-gefunden');
    ei.tabIndex = -1;
    ei.setAttribute('aria-label', 'Osterei, schon gefunden');
    gefunden++;
    const k = document.createElement('span');
    k.className = 'ef-kueken' + (ei.offsetLeft > breite - 120 ? ' ef-am-rand' : '');
    k.innerHTML = KUEKEN + '<i>Piep!</i>';
    ei.appendChild(k);
    spaeter(() => k.remove(), 3200);
    if (gefunden >= EIER) spaeter(konfettiRegen, 350);
  }
  function eiLegen(nr, x) {
    const [f1, f2] = farben[nr % farben.length], muster = Math.floor(Math.random() * 3);
    const ei = document.createElement('button');
    ei.type = 'button';
    ei.className = 'ef-ei';
    ei.style.left = (x / breite * 100).toFixed(2) + '%';     // in Prozent, damit es beim Drehen im Bild bleibt
    ei.setAttribute('aria-label', 'Osterei öffnen');
    ei.innerHTML = `<span class="ef-ei-teil ef-ei-unten">${eiSvg(nr, 'u', f1, f2, muster)}</span><span class="ef-ei-teil ef-ei-oben">${eiSvg(nr, 'o', f1, f2, muster)}</span>`;
    hoeren(ei, 'mousedown', e => e.preventDefault(), false);   // der Fokus bleibt, wo er war
    hoeren(ei, 'click', () => eiFinden(ei));
    nest.appendChild(ei);
  }

  // ─── Der Hase ───
  let runde = 0, letzter = '', rennt = false;
  function hoppeln() {
    if (ende) return;
    if (!darf()) { spaeter(hoppeln, 2000); return; }
    runde++;
    const art = runde === 1 ? 'lauf-rechts'
      : zufall(['lauf-rechts', 'lauf-links', 'lugen-links', 'lugen-rechts'].filter(a => a !== letzter));
    letzter = art;
    hase.style.setProperty('--laufzeit', (8 + Math.random() * 3.5).toFixed(1) + 's');
    // Beim ersten Lauf versteckt er die Eier: jedes faellt, wenn er daran vorbei ist.
    if (runde === 1) {
      const offen = stellen(linieSetzen());
      let nr = 0;
      const legen = () => {
        const r = hase.getBoundingClientRect();
        while (offen.length && (!rennt || r.left + r.width * .25 > offen[0])) eiLegen(nr++, offen.shift());
        if (offen.length) spaeter(legen, 80);
      };
      spaeter(legen, 80);
    }
    hase.className = 'ef-hase ef-' + art;
    rennt = true;
  }
  // Nur das Ende des Laufs zaehlt – nicht das Hoppeln oder die Ohren darin.
  hoeren(hase, 'animationend', e => {
    if (e.target !== hase || !rennt) return;
    hase.className = 'ef-hase';
    rennt = false;
    spaeter(hoppeln, (9000 + Math.random() * 12000) / F);
  });

  // ─── Los ───
  let linieUhr = 0;
  groesse();
  hoeren(window, 'resize', () => {
    groesse();
    pruefen();
    vergessen(linieUhr);
    linieUhr = spaeter(linieSetzen, 250);
  });
  hoeren(window, 'scroll', pruefen);
  hoeren(document, 'visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(bildId); bildId = 0; } else starten();
  });
  pruefen();
  spaeter(hoppeln, 400);
  if (sekunden) spaeter(() => {
    ende = true;
    pruefen();
    // Alles ausgelaufen? Dann ganz wegraeumen.
    const nachsehen = () => {
      if (sicht <= 0 && !rennt && !konfetti.length) stop();
      else spaeter(nachsehen, 1000);
    };
    spaeter(nachsehen, 1500);
  }, sekunden * 1000);

  return stop;
}
