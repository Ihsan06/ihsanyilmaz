// Weinfest ueber der ganzen Seite: Ranken, Weinlaub, Trauben, fliegende Flaschen.
//
//   import { start } from '@/effekte/weinfest';
//   const stop = start({ staerke: 1, dauer: 0, ebene: 60 });
//
//   1. Weinranken an den oberen Ecken, dazu Trauben, die an Reben vom oberen
//      Rand haengen und pendeln. Ab und zu loest sich eine Beere, faellt und
//      huepft; wer eine Traube antippt, pflueckt sie.
//   2. Weinlaub und kleine Trauben trudeln auf der Leinwand.
//   3. Bocksbeutel fliegen in Boegen durchs Bild. Ein Klick laesst den Korken
//      knallen – Wein spritzt, „Prost!“.
//
// Nur solange man oben auf der Seite ist: weggescrollt blenden Ranken und Laub
// aus, fliegende Flaschen fliegen zu Ende, danach steht alles still. staerke
// 0,5–2 (Menge, Groesse der Flaschen), dauer in Sekunden (0 = endlos, danach
// raeumt sich alles selbst weg), ebene = z-index. Nur die Flaschen fangen
// Klicks ab. Die Trauben haengen dauernd im Bild, darum hoert fuer sie das
// Dokument mit – ein Klick geht immer auch an die Seite dahinter. Wer
// „Bewegung reduzieren“ eingestellt hat, sieht nichts davon.

const SCHRIFT = "'Comic Sans MS', 'Chalkboard SE', 'Comic Neue', cursive";

// Alle Regeln haengen an .effekt-weinfest, alle @keyframes heissen ef-wein-*.
const CSS = `
.effekt-weinfest { position: fixed; inset: 0; overflow: hidden; pointer-events: none; }
.effekt-weinfest, .effekt-weinfest * { box-sizing: border-box; }
.effekt-weinfest svg { max-width: none; }
.effekt-weinfest .ef-bild { position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; display: block; }
.effekt-weinfest .ef-schmuck { position: absolute; inset: 0; transition: opacity 1.2s ease; }
.effekt-weinfest.ef-ruht .ef-schmuck { opacity: 0; visibility: hidden; transition: opacity 1.2s ease, visibility 0s 1.2s; }

/* Ranken an den oberen Ecken, ihre Trauben pendeln. --kopf = Hoehe einer
   festen Kopfzeile der Seite (setzt das Skript), damit das Menue lesbar bleibt. */
.effekt-weinfest .ef-ranke { position: absolute; top: var(--kopf, 0px); width: clamp(150px, 20vw, 290px); filter: drop-shadow(0 6px 8px rgba(0, 0, 0, .35)); }
.effekt-weinfest .ef-ranke svg { width: 100%; height: auto; display: block; overflow: visible; }
.effekt-weinfest .ef-links { left: -10px; }
.effekt-weinfest .ef-rechts { right: -10px; transform: scaleX(-1); }
.effekt-weinfest .ef-traube { transform-box: fill-box; transform-origin: 50% 0; animation: ef-wein-traube 2.8s ease-in-out infinite alternate; }
.effekt-weinfest .ef-t2 { animation-delay: -1.1s; }
.effekt-weinfest .ef-t3 { animation-delay: -2s; }
@media (max-width: 680px) { .effekt-weinfest .ef-ranke { width: 140px; } }
@keyframes ef-wein-traube { from { transform: rotate(-9deg); } to { transform: rotate(9deg); } }

/* Trauben von der Decke: Rebe vom oberen Rand, Traube daran, pendeln
   versetzt; antippen pflueckt (kurzes Wippen). */
.effekt-weinfest .ef-schnur { position: absolute; top: 0; width: 3px; height: calc(var(--l, 130px) + var(--kopf, 0px) * .7); transform-origin: top center; animation: ef-wein-schnur 3.6s ease-in-out infinite alternate; }
.effekt-weinfest .ef-schnur i { position: absolute; left: 0; top: 0; width: 3px; height: 100%; border-radius: 2px; background: linear-gradient(#7d5a36, #a07a4c); box-shadow: 0 0 4px rgba(0, 0, 0, .3); }
.effekt-weinfest .ef-schnur b { position: absolute; left: 50%; top: calc(100% - 4px); width: clamp(42px, 4.6vw, 64px); transform: translateX(-50%); transform-origin: 50% 0; filter: drop-shadow(0 6px 8px rgba(0, 0, 0, .35)); }
.effekt-weinfest .ef-schnur b svg { width: 100%; height: auto; display: block; }
.effekt-weinfest .ef-gepflueckt b { animation: ef-wein-wippen .6s ease-out 1; }
@keyframes ef-wein-schnur { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }
@keyframes ef-wein-wippen { 0% { transform: translateX(-50%) scale(1); } 30% { transform: translateX(-50%) scale(1.12, .9); } 60% { transform: translateX(-50%) scale(.95, 1.06); } 100% { transform: translateX(-50%) scale(1); } }

/* Die Flaschen: Ort und Drehung setzt das Skript in jedem Bild. */
.effekt-weinfest .ef-flug { position: absolute; inset: 0; }
.effekt-weinfest .ef-flasche { position: absolute; left: 0; top: 0; margin: 0; padding: 0; border: 0; background: none; cursor: pointer; pointer-events: auto; touch-action: manipulation; -webkit-tap-highlight-color: transparent; will-change: transform; filter: drop-shadow(0 8px 10px rgba(0, 0, 0, .35)); }
.effekt-weinfest .ef-flasche svg { width: 100%; height: auto; display: block; overflow: visible; }
.effekt-weinfest .ef-offen { pointer-events: none; }
.effekt-weinfest .ef-offen .ef-korken { opacity: 0; }
.effekt-weinfest .ef-korken-flug { position: absolute; width: 10px; height: 9px; margin: -5px 0 0 -5px; border-radius: 2px; background: #c9a24a; box-shadow: 0 0 0 1px #a07c2a inset; animation: ef-wein-korken 1.2s cubic-bezier(.2, .8, .3, 1) forwards; }
@keyframes ef-wein-korken { 0% { transform: translate(0, 0) rotate(0); opacity: 1; } 60% { opacity: 1; } 100% { transform: translate(var(--dx, 40px), -160px) rotate(540deg); opacity: 0; } }
.effekt-weinfest .ef-prost { position: absolute; transform: translateX(-50%); padding: 4px 12px; border-radius: 12px 12px 12px 2px; background: #fff; color: #7a1f3d; font: 700 18px/1.4 ${SCHRIFT}; letter-spacing: normal; text-transform: none; white-space: nowrap; box-shadow: 0 4px 12px rgba(0, 0, 0, .3); animation: ef-wein-prost 2.1s ease-out forwards; }
@keyframes ef-wein-prost { 0% { opacity: 0; transform: translate(-50%, 8px) scale(.5); } 15% { opacity: 1; transform: translate(-50%, 0) scale(1.12); } 25% { transform: translate(-50%, 0) scale(1); } 80% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -14px); } }
`;

const RANKE = `
<svg viewBox="0 0 260 150" xmlns="http://www.w3.org/2000/svg">
  <path d="M0 8 C40 22 70 4 110 18 C150 32 180 12 220 24 C238 30 250 26 260 22" fill="none" stroke="#94704a" stroke-width="4" stroke-linecap="round"/>
  <path d="M30 14 c4 10 -4 16 2 24 M150 26 c-6 8 4 14 -2 22 M210 22 c6 8 -2 14 4 20" fill="none" stroke="#94704a" stroke-width="1.6" stroke-linecap="round"/>
  <g fill="#4f8a3a"><path d="M52 10 c-14 -8 -26 4 -18 16 c-10 4 -4 18 8 12 c4 10 18 6 14 -6 c10 -4 6 -18 -4 -22z"/><path d="M128 22 c-12 -10 -26 0 -20 12 c-10 6 -2 18 8 12 c6 10 18 4 14 -8 c10 -6 4 -18 -2 -16z"/><path d="M238 20 c-12 -8 -24 4 -16 14 c-8 6 0 16 8 10 c6 8 16 2 12 -8 c8 -6 2 -16 -4 -16z"/></g>
  <g fill="#4a8236" opacity=".7"><path d="M90 16 c-8 -4 -16 4 -10 10 c-4 6 4 12 10 6 c6 4 12 -4 6 -10z"/><path d="M190 18 c-8 -4 -16 4 -10 10 c-4 6 4 12 10 6 c6 4 12 -4 6 -10z"/></g>
  <g class="ef-traube ef-t1"><path d="M70 20 v8" stroke="#94704a" stroke-width="2"/><g fill="#93407c"><circle cx="64" cy="34" r="6"/><circle cx="76" cy="34" r="6"/><circle cx="70" cy="44" r="6"/><circle cx="58" cy="44" r="5.5"/><circle cx="82" cy="44" r="5.5"/><circle cx="64" cy="54" r="5.5"/><circle cx="76" cy="54" r="5.5"/><circle cx="70" cy="63" r="5"/><circle cx="70" cy="72" r="4.5"/></g><g fill="#fff" opacity=".35"><circle cx="62" cy="32" r="1.8"/><circle cx="68" cy="42" r="1.8"/><circle cx="74" cy="52" r="1.6"/></g></g>
  <g class="ef-traube ef-t2"><path d="M170 28 v8" stroke="#94704a" stroke-width="2"/><g fill="#9bbf4a"><circle cx="164" cy="42" r="5.5"/><circle cx="176" cy="42" r="5.5"/><circle cx="170" cy="51" r="5.5"/><circle cx="159" cy="51" r="5"/><circle cx="181" cy="51" r="5"/><circle cx="164" cy="60" r="5"/><circle cx="176" cy="60" r="5"/><circle cx="170" cy="68" r="4.5"/></g><g fill="#fff" opacity=".4"><circle cx="162" cy="40" r="1.6"/><circle cx="168" cy="49" r="1.6"/></g></g>
  <g class="ef-traube ef-t3"><path d="M118 26 v14" stroke="#94704a" stroke-width="2"/><g fill="#7d3069"><circle cx="112" cy="46" r="5"/><circle cx="124" cy="46" r="5"/><circle cx="118" cy="55" r="5"/><circle cx="112" cy="64" r="4.5"/><circle cx="124" cy="64" r="4.5"/><circle cx="118" cy="72" r="4"/></g></g>
</svg>
`;

// Farben etwas heller als Weinrot und Flaschengruen in echt, damit sie auf
// dunklem Grund stehen.
const LAUB_FARBEN = ['#4f8a3a', '#6aa04a', '#c9a227', '#b5652a'];
const FLASCHEN_FARBEN = [['#3d7a45', '#2b5831'], ['#4d8439', '#386229'], ['#7d6629', '#5c4a1f']];
const TRAUBEN_FARBEN = [['#93407c', '#7a3267'], ['#9bbf4a', '#7fa338'], ['#a04486', '#843670']];

const zufall = liste => liste[Math.floor(Math.random() * liste.length)];

// Ein Bocksbeutel von vorn: runder, flacher Bauch, kurzer Hals, Etikett mit
// Traube. Der Korken ist eine eigene Gruppe – er fliegt beim Klick.
function flascheSvg(f1, f2) {
  return `<svg viewBox="0 0 60 86" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g class="ef-korken"><rect x="25" y="1" width="10" height="9" rx="2" fill="#c9a24a"/><rect x="25" y="7" width="10" height="2" fill="#a07c2a"/></g>
    <path d="M24.5 10 h11 v14 c0 4 6 6 10 9 c10 7 14 15 14 25 c0 15 -13 26 -29.5 26 S0.5 73 0.5 58 c0 -10 4 -18 14 -25 c4 -3 10 -5 10 -9 Z" fill="${f1}" stroke="rgba(255,255,255,.28)" stroke-width="1"/>
    <path d="M8 46 c-6 10 -4 24 6 30 c-8 -8 -10 -20 -6 -30z" fill="${f2}" opacity=".7"/>
    <path d="M14 38 c-6 5 -9 11 -9 17" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="3.2" stroke-linecap="round"/>
    <ellipse cx="30" cy="59" rx="16" ry="12.5" fill="#f4ead2"/>
    <ellipse cx="30" cy="59" rx="16" ry="12.5" fill="none" stroke="#c9a24a" stroke-width="1.2"/>
    <g fill="#6d2a5a"><circle cx="27" cy="54" r="2.3"/><circle cx="32" cy="54" r="2.3"/><circle cx="29.5" cy="58" r="2.3"/><circle cx="25" cy="58" r="2"/><circle cx="34" cy="58" r="2"/><circle cx="29.5" cy="62" r="2"/></g>
    <path d="M29.5 50 v3" stroke="#4f8a3a" stroke-width="1.4"/>
    <path d="M22 66.5 h15" stroke="#c9a24a" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`;
}

function traubeSvg(f1, f2) {
  const kreise = [[-1, 0], [1, 0], [0, 1], [-2, 1], [2, 1], [-1, 2], [1, 2], [0, 3], [-1, 3.9], [1, 3.9], [0, 4.8]]
    .map(([i, j], k) => `<circle cx="${30 + i * 7}" cy="${22 + j * 8}" r="${7.4 - j * .35}" fill="${k % 3 ? f1 : f2}"/>`).join('');
  return `<svg viewBox="0 0 60 70" xmlns="http://www.w3.org/2000/svg"><path d="M30 0 v12" stroke="#94704a" stroke-width="2.4"/>
    <path d="M30 9 c8 -9 20 -6 22 2 c-9 3 -16 2 -22 -2z" fill="#4f8a3a"/><path d="M30 10 c-6 -7 -15 -5 -16 1 c7 2 12 1 16 -1z" fill="#6aa04a"/>
    ${kreise}<g fill="#fff" opacity=".35"><circle cx="21" cy="20" r="2.2"/><circle cx="28" cy="28" r="2"/><circle cx="35" cy="37" r="1.8"/></g></svg>`;
}

// Zeichnet ein Weinblatt oder eine kleine Traube um (0,0) in Groesse g.
function blattZeichnen(ctx, b) {
  const g = b.g, h = g / 2;
  if (b.traube) {
    ctx.strokeStyle = '#94704a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(0, -h * .55); ctx.stroke();
    ctx.fillStyle = b.farbe;
    const r = g * .14;
    [[-1, 0], [1, 0], [0, 1], [-2, 1], [2, 1], [-1, 2], [1, 2], [0, 3]].forEach(([i, j]) => {
      ctx.beginPath(); ctx.arc(i * r, -h * .45 + j * r * 1.6, r * 1.05, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.arc(-r * 1.3, -h * .5, r * .35, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // Weinblatt: herzfoermiger Ansatz, fuenf runde Lappen mit Spitzen,
  // dazwischen Buchten; Rippen und Stiel.
  const P = [[0, .42], [-.95, .12], [-.5, .02], [-.78, -.62], [-.28, -.42], [0, -1], [.28, -.42], [.78, -.62], [.5, .02], [.95, .12], [0, .42]];
  ctx.fillStyle = b.farbe;
  ctx.beginPath();
  ctx.moveTo(P[0][0] * h, P[0][1] * h);
  for (let k = 1; k < P.length; k++) {
    const [x0, y0] = P[k - 1], [x1, y1] = P[k];
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const raus = k % 2 ? 1.28 : 1.08;   // zur Spitze hin bauchig, in die Bucht flach
    ctx.quadraticCurveTo(mx * raus * h, my * raus * h, x1 * h, y1 * h);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1;
  ctx.beginPath();
  [[-.95, .12], [-.78, -.62], [0, -1], [.78, -.62], [.95, .12]].forEach(([x, y]) => { ctx.moveTo(0, .3 * h); ctx.lineTo(x * .8 * h, y * .8 * h); });
  ctx.stroke();
  ctx.strokeStyle = '#94704a'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, .38 * h); ctx.quadraticCurveTo(h * .1, .7 * h, h * .05, h); ctx.stroke();
}

let laufend = null;          // stop() des laufenden Effekts – ein zweites start() ersetzt den ersten

export function start({ staerke = 1, dauer = 0, ebene = 60 } = {}) {
  if (typeof window === 'undefined') return () => {};
  if (laufend) laufend();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const F = Math.min(2, Math.max(.5, Number(staerke) || 1));
  const sekunden = Math.max(0, Number(dauer) || 0);

  // ─── Geruest ───
  // Die Wurzel selbst traegt kein aria-hidden, weil die Flaschen Knoepfe sind;
  // alles rein Dekorative ist einzeln ausgeblendet.
  const stil = document.createElement('style');
  stil.dataset.effekt = 'weinfest';
  stil.textContent = CSS;
  document.head.appendChild(stil);
  const wurzel = document.createElement('div');
  wurzel.className = 'effekt effekt-weinfest ef-ruht';
  wurzel.style.zIndex = String(ebene);
  wurzel.innerHTML = `<canvas class="ef-bild" aria-hidden="true"></canvas>
    <div class="ef-schmuck" aria-hidden="true">
      <div class="ef-ranke ef-links">${RANKE}</div><div class="ef-ranke ef-rechts">${RANKE}</div>
      <div class="ef-schnuere"></div>
    </div>
    <div class="ef-flug"></div>`;
  document.body.appendChild(wurzel);
  const leinwand = wurzel.querySelector('.ef-bild');
  const ctx = leinwand.getContext('2d');
  const schnuere = wurzel.querySelector('.ef-schnuere');
  const flug = wurzel.querySelector('.ef-flug');

  // Alle Lauscher und Uhren an einer Stelle, damit stop() nichts vergisst.
  const abbruch = new AbortController();
  const hoeren = (ziel, art, fn, passiv = true) => ziel.addEventListener(art, fn, { passive: passiv, signal: abbruch.signal });
  const uhren = new Set();
  function spaeter(fn, ms) {
    const id = setTimeout(() => { uhren.delete(id); fn(); }, ms);
    uhren.add(id);
    return id;
  }

  let beendet = false, ende = false;           // ende = Dauer vorbei: nichts Neues mehr
  let bildId = 0, zuletzt = 0;
  let sichtbar = false, sicht = 0;             // Soll und Ist der Deckkraft des Laubs
  let breite = 1, hoehe = 1, schmal = null;
  let blaetter = [], spritzer = [], flaschen = [], beeren = [];

  function stop() {
    if (beendet) return;
    beendet = true;
    if (laufend === stop) laufend = null;
    abbruch.abort();
    uhren.forEach(clearTimeout);
    uhren.clear();
    cancelAnimationFrame(bildId);
    blaetter = []; spritzer = []; flaschen = []; beeren = [];
    wurzel.remove();
    stil.remove();
  }
  laufend = stop;

  const oben = () => window.scrollY < window.innerHeight * .75;
  const darf = () => !ende && !document.hidden && oben();

  function groesse() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    breite = Math.max(1, wurzel.clientWidth);
    hoehe = Math.max(1, wurzel.clientHeight);
    leinwand.width = Math.round(breite * dpr);
    leinwand.height = Math.round(hoehe * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (ende) return;
    const n = Math.round(Math.min(40, Math.max(breite < 640 ? 10 : 14, breite / 40)) * F);
    while (blaetter.length < n) blaetter.push(blatt(true));
    blaetter.length = n;
    trauben();
    wurzel.style.setProperty('--kopf', kopfzeile() + 'px');
  }
  // Unterkante einer festen Kopfzeile, 0 ohne. Die Ranken haengen darunter.
  function kopfzeile() {
    let unten = 0;
    for (const x of [breite * .1, breite * .5, breite * .9]) for (let el of document.elementsFromPoint(x, 8)) {
      if (wurzel.contains(el)) continue;
      for (; el && el !== document.body; el = el.parentElement) {
        const r = el.getBoundingClientRect();
        if (r.top < 8 && r.height < hoehe * .3 && /fixed|sticky/.test(getComputedStyle(el).position)) unten = Math.max(unten, Math.round(r.bottom));
      }
    }
    return unten;
  }
  // Weinblatt oder Traube, die langsam trudelnd sinken.
  function blatt(irgendwo) {
    const traube = Math.random() < .35;
    return {
      traube, x: Math.random() * breite, y: irgendwo ? Math.random() * hoehe : -30,
      g: traube ? 26 + Math.random() * 14 : 34 + Math.random() * 22,
      v: 14 + Math.random() * 16, w: Math.random() * Math.PI * 2, dreh: Math.random() * Math.PI * 2, drehV: (Math.random() - .5) * 1.4,
      farbe: traube ? (Math.random() < .6 ? '#93407c' : '#9bbf4a') : zufall(LAUB_FARBEN),
      a: .75 + Math.random() * .25,
    };
  }

  // ─── Trauben von der Decke ───
  // Sechs, am Handy vier. Neu gebaut nur, wenn die Breite die Grenze wechselt.
  function trauben() {
    if (schmal === breite < 700) return;
    schmal = breite < 700;
    const stellen = schmal ? [[6, 96], [24, 72], [74, 80], [92, 104]] : [[4, 150], [12, 110], [21, 180], [72, 120], [82, 170], [93, 135]];
    schnuere.innerHTML = stellen.map(([links, laenge], k) => {
      const [f1, f2] = TRAUBEN_FARBEN[k % TRAUBEN_FARBEN.length];
      return `<span class="ef-schnur" data-farbe="${f1}" style="left:${links}%;--l:${laenge}px;animation-delay:${(-k * .7).toFixed(1)}s"><i></i><b>${traubeSvg(f1, f2)}</b></span>`;
    }).join('');
  }
  function beereAus(schnur, anzahl) {
    const t = schnur.querySelector('b').getBoundingClientRect(), w = wurzel.getBoundingClientRect();
    for (let i = 0; i < anzahl; i++) {
      beeren.push({
        x: t.left - w.left + t.width * (.3 + Math.random() * .4), y: t.top - w.top + t.height * (.5 + Math.random() * .4),
        vx: (Math.random() - .5) * 120, vy: -Math.random() * 120, r: 5 + Math.random() * 2.5, dreh: 0, sprung: 0, leben: 1.6,
        farbe: Math.random() < .8 ? schnur.dataset.farbe : '#9bbf4a',
      });
    }
    starten();
  }
  // Pfluecken: Der Klick wird nur mitgehoert, die Seite bekommt ihn trotzdem.
  hoeren(document, 'click', e => {
    if (!sichtbar || wurzel.contains(e.target)) return;
    for (const schnur of schnuere.children) {
      const t = schnur.querySelector('b').getBoundingClientRect();
      if (e.clientX < t.left || e.clientX > t.right || e.clientY < t.top || e.clientY > t.bottom) continue;
      beereAus(schnur, 6);
      schnur.classList.remove('ef-gepflueckt'); void schnur.offsetWidth; schnur.classList.add('ef-gepflueckt');
      return;
    }
  });
  // Immer wieder loest sich eine Beere von selbst.
  function beerenTakt() {
    if (ende) return;
    if (darf()) beereAus(zufall([...schnuere.children]), 1);
    spaeter(beerenTakt, (1400 + Math.random() * 1800) / F);
  }

  // ─── Die Flaschen ───
  function flascheWerfen() {
    if (!darf() || flaschen.length >= Math.max(2, Math.round((breite < 640 ? 2.5 : 4) * F))) return;
    const vonLinks = Math.random() < .5;
    const g = Math.round((54 + Math.random() * 30) * Math.min(1.3, F));
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'ef-flasche';
    el.tabIndex = -1;                          // fliegt nach Sekunden davon – kein Halt fuer die Tabulatortaste
    el.setAttribute('aria-label', 'Weinflasche: Korken knallen lassen');
    el.style.width = g + 'px';
    const [f1, f2] = zufall(FLASCHEN_FARBEN);
    el.innerHTML = flascheSvg(f1, f2);
    const f = {
      el, offen: false, g,
      x: vonLinks ? -g : breite + g,
      y: hoehe * (.55 + Math.random() * .3),
      vx: (vonLinks ? 1 : -1) * (breite / (5 + Math.random() * 3)),
      vy: -(hoehe * (.32 + Math.random() * .18)),
      dreh: Math.random() * 360, drehV: (Math.random() < .5 ? -1 : 1) * (60 + Math.random() * 120),
    };
    stellenFlasche(f);
    flug.appendChild(el);
    hoeren(el, 'mousedown', e => e.preventDefault(), false);   // der Fokus bleibt, wo er war
    hoeren(el, 'click', () => knallen(f));
    flaschen.push(f);
    starten();
  }
  function stellenFlasche(f) {
    f.el.style.transform = `translate(${(f.x - f.g / 2).toFixed(1)}px, ${(f.y - f.g * .72).toFixed(1)}px) rotate(${f.dreh.toFixed(1)}deg)`;
  }
  // Korken knallt: Korken fliegt, Wein spritzt aus dem Hals, „Prost!“.
  function knallen(f) {
    if (f.offen) return;
    f.offen = true;
    f.el.classList.add('ef-offen');
    const a = f.dreh * Math.PI / 180;
    const hx = f.x + Math.sin(a) * f.g * .55, hy = f.y - Math.cos(a) * f.g * .55;
    const korken = document.createElement('span');
    korken.className = 'ef-korken-flug';
    korken.style.left = Math.round(hx) + 'px';
    korken.style.top = Math.round(hy) + 'px';
    korken.style.setProperty('--dx', Math.round(Math.sin(a) * 90 + (Math.random() - .5) * 60) + 'px');
    flug.appendChild(korken);
    spaeter(() => korken.remove(), 1300);
    for (let i = 0; i < 46; i++) {
      const w = a - Math.PI / 2 + (Math.random() - .5) * 1.1, v = 140 + Math.random() * 260;
      spritzer.push({ x: hx, y: hy, vx: Math.cos(w) * v, vy: Math.sin(w) * v, r: 2 + Math.random() * 3.5, leben: 1.2 + Math.random() * .8, farbe: Math.random() < .7 ? '#b02e58' : '#d8577f' });
    }
    const gruss = document.createElement('span');
    gruss.className = 'ef-prost';
    gruss.textContent = Math.random() < .5 ? 'Prost!' : 'Zum Wohl!';
    gruss.style.left = Math.round(Math.min(breite - 60, Math.max(60, hx))) + 'px';
    gruss.style.top = Math.round(Math.min(hoehe - 50, Math.max(70, hy - 40))) + 'px';
    flug.appendChild(gruss);
    spaeter(() => gruss.remove(), 2200);
    starten();
  }
  // Die erste Flasche kurz nach dem Start, danach alle 2–4 s eine.
  function nachschub() {
    if (ende) return;
    flascheWerfen();
    spaeter(nachschub, (2000 + Math.random() * 2000) / F);
  }

  // ─── Zeichnen ───
  function malen(zeit) {
    bildId = 0;
    const dt = Math.min(.05, Math.max(0, (zeit - zuletzt) / 1000));
    zuletzt = zeit;
    // Weich ein- und ausblenden: 1,2 s beim Scrollen, 2,5 s am Ende der Dauer.
    sicht = sichtbar ? Math.min(1, sicht + dt / 1.2) : Math.max(0, sicht - dt / (ende ? 2.5 : 1.2));
    ctx.clearRect(0, 0, breite, hoehe);
    if (sicht > 0) laubMalen(zeit, dt);
    for (let i = spritzer.length - 1; i >= 0; i--) {
      const t = spritzer[i];
      t.leben -= dt;
      if (t.leben <= 0) { spritzer.splice(i, 1); continue; }
      t.vy += 520 * dt; t.x += t.vx * dt; t.y += t.vy * dt;
      ctx.globalAlpha = Math.min(1, t.leben * 1.5);
      ctx.fillStyle = t.farbe;
      ctx.beginPath(); ctx.ellipse(t.x, t.y, t.r, t.r * 1.3, Math.atan2(t.vy, t.vx), 0, Math.PI * 2); ctx.fill();
    }
    // Beeren aus den haengenden Trauben: fallen, huepfen zwei-, dreimal am
    // unteren Rand, rollen aus und verblassen.
    const boden = hoehe - 8;
    for (let i = beeren.length - 1; i >= 0; i--) {
      const b = beeren[i];
      b.vy += 1100 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.dreh += b.vx * dt / b.r;
      if (b.y > boden - b.r) {
        b.y = boden - b.r;
        if (b.sprung < 3 && Math.abs(b.vy) > 60) { b.vy = -b.vy * .45; b.vx *= .8; b.sprung++; } else { b.vy = 0; b.vx *= Math.pow(.25, dt); }
        if (b.sprung >= 3 || Math.abs(b.vx) < 4) b.leben -= dt * 1.4;
      }
      if (b.leben <= 0 || b.x < -20 || b.x > breite + 20) { beeren.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, b.leben);
      ctx.fillStyle = b.farbe;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.4)';
      ctx.beginPath(); ctx.arc(b.x - b.r * .35 + Math.cos(b.dreh) * b.r * .1, b.y - b.r * .35, b.r * .3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Flaschen: Wurfbahn mit leichter Schwerkraft, drehen sich, verschwinden am Rand.
    const schwer = hoehe * .5;
    for (let i = flaschen.length - 1; i >= 0; i--) {
      const f = flaschen[i];
      f.vy += schwer * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.dreh += f.drehV * dt;
      if (f.x < -f.g * 2 || f.x > breite + f.g * 2 || f.y > hoehe + f.g) { f.el.remove(); flaschen.splice(i, 1); continue; }
      stellenFlasche(f);
    }
    if (etwasDa()) bildId = requestAnimationFrame(malen);
  }
  function laubMalen(zeit, dt) {
    const wind = Math.sin(zeit / 3300) * 16 + Math.sin(zeit / 1200) * 5;
    for (let i = 0; i < blaetter.length; i++) {
      const b = blaetter[i];
      b.w += dt * 1.1; b.dreh += b.drehV * dt;
      b.x += (wind + Math.sin(b.w) * 18) * dt;
      b.y += b.v * dt;
      if (b.y > hoehe + 30) { if (ende) blaetter.splice(i--, 1); else blaetter[i] = blatt(false); continue; }
      if (b.x < -30) b.x = breite + 20; else if (b.x > breite + 30) b.x = -20;
      ctx.save(); ctx.globalAlpha = b.a * sicht; ctx.translate(b.x, b.y); ctx.rotate(Math.sin(b.dreh) * .9);
      blattZeichnen(ctx, b); ctx.restore();
    }
  }
  // Die Bilderschleife laeuft nur, solange es etwas zu zeichnen gibt.
  const etwasDa = () => sichtbar || sicht > 0 || spritzer.length || beeren.length || flaschen.length;
  function starten() {
    if (beendet || bildId || document.hidden || !etwasDa()) return;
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

  // ─── Los ───
  groesse();
  hoeren(window, 'resize', () => { groesse(); pruefen(); });
  hoeren(window, 'scroll', pruefen);
  hoeren(document, 'visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(bildId); bildId = 0; } else starten();
  });
  void wurzel.offsetWidth;                     // einmal rechnen, damit die Ranken weich einblenden
  pruefen();
  spaeter(nachschub, 1200);
  spaeter(beerenTakt, 1800);
  if (sekunden) spaeter(() => {
    ende = true;
    pruefen();
    // Alles ausgelaufen? Dann ganz wegraeumen.
    const nachsehen = () => {
      if (!etwasDa() && flug.childElementCount === 0) stop();
      else spaeter(nachsehen, 1000);
    };
    spaeter(nachsehen, 1500);
  }, sekunden * 1000);

  return stop;
}
