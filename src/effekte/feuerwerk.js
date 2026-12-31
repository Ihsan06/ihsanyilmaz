// Silvester-Feuerwerk ueber der ganzen Seite.
//
//   import { start } from '@/effekte/feuerwerk';
//   const stop = start({ staerke: 1, dauer: 0, ebene: 60 });
//
// Kurz nach dem Start steigt eine Salve vom unteren Rand auf, die Raketen
// ziehen einen Funkenschweif und zerplatzen im oberen Drittel. Danach folgen
// alle paar Sekunden ein bis zwei, jedes vierte Mal drei – links und rechts,
// die Mitte (dort steht oft ein Fenster) bleibt frei. Nur solange man oben
// auf der Seite ist; weggescrollt verglueht, was fliegt, und es wird nichts
// mehr gezeichnet.
//
// staerke 0,5–2 (Zahl und Takt der Raketen), dauer in Sekunden (0 = endlos,
// danach raeumt sich alles selbst weg), ebene = z-index. Die Leinwand faengt
// keine Maus. Alles ist zeitbasiert (dt), damit es auf jedem Bildschirm
// gleich schnell laeuft. Wer im System „Bewegung reduzieren“ eingestellt hat,
// bekommt kein Feuerwerk.

const CSS = `
.effekt-feuerwerk { position: fixed; inset: 0; overflow: hidden; pointer-events: none; }
.effekt-feuerwerk .ef-bild { position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; display: block; pointer-events: none; }
`;

// Farben je Rakete [Hauptfarbe, helle Farbe fuer Schein und Schweif]: Gold,
// Creme und Orange, hell genug fuer dunklen Grund.
// dick = Strichstaerke, schein = Staerke des Lichtscheins um jeden Funken,
// blitz = Farbe des kurzen Lichtblitzes beim Zerplatzen (ohne Alpha).
const PALETTE = {
  farben: [['#ffd36b', '#fff6d8'], ['#ffb15c', '#ffe9c4'], ['#ff9f7a', '#ffe0d0'], ['#fff0b8', '#ffffff']],
  kern: '#ffffff', dick: 1.35, schein: .42, blitz: '255, 240, 200',
};
const G = 520;               // Schwerkraft in Pixel/s²
const SPUR = .035;           // Laenge der Lichtspur in Sekunden Flug

let laufend = null;          // stop() des laufenden Effekts – ein zweites start() ersetzt den ersten

export function start({ staerke = 1, dauer = 0, ebene = 60 } = {}) {
  if (typeof window === 'undefined') return () => {};
  if (laufend) laufend();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  // 100 % entsprechen 80 % der urspruenglichen Menge (insgesamt etwas ruhiger).
  const F = Math.min(2, Math.max(.5, Number(staerke) || 1)) * .8;
  const sekunden = Math.max(0, Number(dauer) || 0);

  // ─── Geruest ───
  const stil = document.createElement('style');
  stil.dataset.effekt = 'feuerwerk';
  stil.textContent = CSS;
  document.head.appendChild(stil);
  const wurzel = document.createElement('div');
  wurzel.className = 'effekt effekt-feuerwerk';
  wurzel.setAttribute('aria-hidden', 'true');
  wurzel.style.zIndex = String(ebene);
  const leinwand = document.createElement('canvas');
  leinwand.className = 'ef-bild';
  wurzel.appendChild(leinwand);
  document.body.appendChild(wurzel);
  const ctx = leinwand.getContext('2d');

  // Alle Lauscher und Uhren an einer Stelle, damit stop() nichts vergisst.
  const abbruch = new AbortController();
  const hoeren = (ziel, art, fn) => ziel.addEventListener(art, fn, { passive: true, signal: abbruch.signal });
  const uhren = new Set();
  function spaeter(fn, ms) {
    const id = setTimeout(() => { uhren.delete(id); fn(); }, ms);
    uhren.add(id);
    return id;
  }

  let beendet = false, ende = false;           // ende = Dauer vorbei: nichts Neues mehr
  let bildId = 0, zuletzt = 0;
  let breite = 1, hoehe = 1, eng = false;
  let raketen = [], funken = [], blitze = [];

  function stop() {
    if (beendet) return;
    beendet = true;
    if (laufend === stop) laufend = null;
    abbruch.abort();
    uhren.forEach(clearTimeout);
    uhren.clear();
    cancelAnimationFrame(bildId);
    raketen = []; funken = []; blitze = [];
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
    eng = breite < 640;
    leinwand.width = Math.round(breite * dpr);
    leinwand.height = Math.round(hoehe * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // Obergrenze fuer alle Funken zusammen; am Handy weniger und kleinere Kraenze.
  const maxFunken = () => (eng ? 800 : 1400);

  // Weicher Lichtschein je Farbe, einmal gemalt und dann nur noch gestempelt.
  const scheine = new Map();
  function scheinBild(farbe) {
    let b = scheine.get(farbe);
    if (!b) {
      b = document.createElement('canvas');
      b.width = b.height = 48;
      const c = b.getContext('2d'), v = c.createRadialGradient(24, 24, 0, 24, 24, 24);
      v.addColorStop(0, farbe + 'ff'); v.addColorStop(.3, farbe + '8c'); v.addColorStop(.6, farbe + '2e'); v.addColorStop(1, farbe + '00');
      c.fillStyle = v; c.fillRect(0, 0, 48, 48);
      scheine.set(farbe, b);
    }
    return b;
  }

  // Startgeschwindigkeit so, dass der Scheitel genau bei zielY liegt.
  function rakete(x, zielY, farben) {
    const weg = hoehe + 12 - zielY;
    raketen.push({
      x, y: hoehe + 12, vx: (Math.random() - .5) * 30, vy: -Math.sqrt(2 * G * weg),
      farben, wobbel: Math.random() * Math.PI * 2,
    });
  }

  // alter < 0 heisst: der Funke wartet noch (zweiter Kranz kommt verzoegert).
  function funke(x, y, vx, vy, leben, farbe, dicke, glitzer, schweif, schein, warte) {
    if (funken.length >= maxFunken()) return;
    funken.push({ x, y, vx, vy, leben, alter: -(warte || 0), farbe, dicke, glitzer, schweif, schein: schein || 0 });
  }

  // Zerplatzen: ein kurzer Lichtblitz, ein grosser Kranz aus 110–150 Funken,
  // ein kleiner heller Kern – und 0,3 s spaeter ein zweiter, engerer Kranz in
  // der hellen Farbe, als wuerde es nachknistern.
  function explosion(x, y, farben) {
    const p = PALETTE, weit = eng ? .7 : 1;
    blitze.push({ x, y, r: (70 + Math.random() * 40) * weit, alter: 0, leben: .38, farbe: p.blitz });
    // Jede Explosion bleibt ein ganzer Kranz: Ist die Obergrenze fast erreicht,
    // werden alle Teile gleichmaessig duenner statt mittendrin abgeschnitten.
    const platz = Math.max(0, maxFunken() - funken.length);
    const anteil = Math.min(1, platz / 200) * (eng ? .7 : 1);
    if (anteil < .25) return;                // zu voll: lieber nur der Blitz
    const n = Math.round((110 + Math.floor(Math.random() * 40)) * anteil);
    for (let i = 0; i < n; i++) {
      const w = (i / n) * Math.PI * 2 + Math.random() * .1;
      const v = (160 + Math.random() * 180) * weit;
      funke(x, y, Math.cos(w) * v, Math.sin(w) * v, 1.5 + Math.random() * 1,
        Math.random() < .25 ? farben[1] : farben[0], (2.6 + Math.random() * 2) * p.dick * (eng ? .85 : 1), Math.random() < .35, false, p.schein);
    }
    for (let i = 0, k = Math.round(30 * anteil); i < k; i++) {
      const w = Math.random() * Math.PI * 2, v = (40 + Math.random() * 80) * weit;
      funke(x, y, Math.cos(w) * v, Math.sin(w) * v, 1 + Math.random() * .6, p.kern, 2 * p.dick, true, false, p.schein);
    }
    const m = Math.round((45 + Math.floor(Math.random() * 20)) * anteil);
    for (let i = 0; i < m; i++) {
      const w = (i / m) * Math.PI * 2 + Math.random() * .2;
      const v = (90 + Math.random() * 110) * weit;
      funke(x, y, Math.cos(w) * v, Math.sin(w) * v, 1.1 + Math.random() * .7,
        Math.random() < .5 ? farben[1] : p.kern, (2 + Math.random() * 1.4) * p.dick, true, false, p.schein, .3);
    }
  }

  function schritt(zeit) {
    bildId = 0;
    const dt = Math.min(.05, Math.max(0, (zeit - zuletzt) / 1000));
    zuletzt = zeit;
    ctx.clearRect(0, 0, breite, hoehe);

    // Raketen: steigen mit leichtem Wackeln, lassen Funken zurueck,
    // zerplatzen kurz vor dem Scheitel.
    raketen = raketen.filter(r => {
      r.vy += G * dt;
      r.x += (r.vx + Math.sin(zeit / 90 + r.wobbel) * 35) * dt;
      r.y += r.vy * dt;
      for (let i = 0; i < 3 && funken.length < maxFunken() - 220; i++) {   // Platz fuer den Kranz frei halten
        funke(r.x, r.y, (Math.random() - .5) * 50, 60 + Math.random() * 70, .4 + Math.random() * .3,
          Math.random() < .5 ? r.farben[0] : r.farben[1], 2 * PALETTE.dick, false, true, PALETTE.schein * .6);
      }
      ctx.save();
      ctx.beginPath();
      ctx.fillStyle = r.farben[1];
      ctx.shadowColor = r.farben[0];
      ctx.shadowBlur = 18;
      ctx.arc(r.x, r.y, 3.4 * PALETTE.dick, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (r.vy > -60) { explosion(r.x, r.y, r.farben); return false; }
      return true;
    });

    // Lichtblitze: ein weicher Kreis, der in 0,4 s verglimmt.
    blitze = blitze.filter(b => {
      b.alter += dt;
      if (b.alter >= b.leben) return false;
      const a = 1 - b.alter / b.leben;
      const rad = b.r * (.6 + .4 * (1 - a));
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, rad);
      g.addColorStop(0, `rgba(${b.farbe}, ${(.9 * a).toFixed(3)})`);
      g.addColorStop(.35, `rgba(${b.farbe}, ${(.35 * a).toFixed(3)})`);
      g.addColorStop(1, `rgba(${b.farbe}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
      ctx.fill();
      return true;
    });

    // Funken: bremsen, sinken, verglimmen – als kurze Striche entgegen der
    // Flugrichtung, das wirkt wie Lichtspuren. Die Laenge haengt an der
    // Geschwindigkeit, nicht am Bildtakt (sonst waeren es bei 120 Hz Punkte).
    const bremse = Math.pow(.42, dt);     // je Sekunde auf 42 % der Geschwindigkeit
    ctx.lineCap = 'round';
    funken = funken.filter(f => {
      f.alter += dt;
      if (f.alter < 0) return true;          // wartet noch auf seinen Einsatz
      if (f.alter >= f.leben) return false;
      if (!f.schweif) { f.vx *= bremse; f.vy = f.vy * bremse + G * .35 * dt; }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      let a = 1 - f.alter / f.leben;
      if (f.glitzer) a *= .55 + .45 * Math.sin(f.alter * 28 + f.x);
      a = Math.max(0, Math.min(1, a));
      // Erst der weiche Schein (fertiges Bildchen), dann der Kern – so leuchtet
      // es ohne teuren Weichzeichner.
      if (f.schein) {
        const rad = f.dicke * 3;
        ctx.globalAlpha = Math.min(1, a * f.schein * 1.6);
        ctx.drawImage(scheinBild(f.farbe), f.x - rad, f.y - rad, rad * 2, rad * 2);
      }
      ctx.globalAlpha = a;
      ctx.strokeStyle = f.farbe;
      ctx.lineWidth = f.dicke * .8;
      ctx.beginPath();
      ctx.moveTo(f.x - f.vx * SPUR, f.y - f.vy * SPUR);
      ctx.lineTo(f.x, f.y);
      ctx.stroke();
      return true;
    });
    ctx.globalAlpha = 1;

    if (raketen.length || funken.length || blitze.length) bildId = requestAnimationFrame(schritt);
    else if (ende) stop();                   // Dauer vorbei und alles verglueht
  }

  // Die Bilderschleife laeuft nur, solange etwas fliegt oder glueht.
  function starten() {
    if (beendet || bildId || document.hidden || !(raketen.length || funken.length || blitze.length)) return;
    zuletzt = performance.now();
    bildId = requestAnimationFrame(schritt);
  }

  // Eine Salve: Start am unteren Rand, Scheitel im oberen Drittel. Die Raketen
  // steigen abwechselnd links und rechts auf; ab und zu eine weiter innen.
  function zuenden(anzahl) {
    if (raketen.length > 8 * F) return;
    const scheitel = Math.min(Math.max(70, hoehe * .3), hoehe * .55);
    const n = Math.max(1, Math.min(10, anzahl));
    const abstand = 550 / Math.max(1, n / 6);   // grosse Salven etwas dichter, damit sie nicht ewig dauern
    const seite = Math.random() < .5 ? 0 : 1;
    const xVon = i => {
      const aussen = Math.random() < .85 ? .06 + Math.random() * .24 : .3 + Math.random() * .1;   // Anteil der Breite vom Rand
      const x = (i + seite) % 2 ? breite * (1 - aussen) : breite * aussen;
      return Math.max(24, Math.min(breite - 24, x));
    };
    for (let i = 0; i < n; i++) {
      spaeter(() => {
        if (!darf()) return;
        rakete(xVon(i), scheitel - 20 + Math.random() * 60, PALETTE.farben[Math.floor(Math.random() * PALETTE.farben.length)]);
        starten();
      }, i * (abstand + Math.random() * 250));
    }
  }

  // Erst eine Salve, dann geht es weiter: alle 2,5–4,4 s ein bis zwei Raketen
  // (bei 100 %), jedes vierte Mal drei. Die Staerke regelt nur den Takt, sonst
  // wirkte sie doppelt.
  let letzteSalve = 0, schlag = 0, warOben = oben(), pruefUhr = 0;
  function salve() { letzteSalve = Date.now(); zuenden(Math.round(6 * F)); }
  function weiter() {
    if (ende) return;
    spaeter(() => {
      if (darf() && Date.now() - letzteSalve > 2000) {
        schlag++;
        zuenden(schlag % 4 === 0 ? 3 : 1 + Math.round(Math.random()));
      }
      weiter();
    }, (2000 + Math.random() * 1500) / F);
  }

  groesse();
  hoeren(window, 'resize', groesse);
  hoeren(document, 'visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(bildId); bildId = 0; } else starten();
  });
  // Zurueck oben: eine neue Salve, fruehestens 6 s nach der letzten.
  hoeren(window, 'scroll', () => {
    clearTimeout(pruefUhr);
    uhren.delete(pruefUhr);
    pruefUhr = spaeter(() => {
      const jetzt = oben();
      if (jetzt && !warOben && darf() && Date.now() - letzteSalve > 6000) salve();
      warOben = jetzt;
    }, 120);
  });
  spaeter(() => { if (darf()) salve(); }, 900);
  spaeter(weiter, 1500);
  if (sekunden) spaeter(() => {
    ende = true;
    if (!raketen.length && !funken.length && !blitze.length) stop();
  }, sekunden * 1000);

  return stop;
}
