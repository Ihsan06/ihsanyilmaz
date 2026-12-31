// Schneetreiben mit dem Weihnachtsmann im Rentierschlitten, ueber der ganzen Seite.
//
//   import { start } from '@/effekte/schnee';
//   const stop = start({ staerke: 1, dauer: 0, ebene: 60 });
//
//   1. Schnee auf der Leinwand, dazwischen Sterne, Kugeln, Lebkuchen und
//      Geschenke; an den oberen Ecken haengen Kugeln an goldenen Schnueren.
//   2. Der Schlitten (SVG) fliegt alle paar Sekunden vorbei: durch, im Bogen,
//      steil nach oben – oder er lugt nur kurz herein. Unterwegs wirft der
//      Weihnachtsmann Geschenke am Fallschirm ab; ein Klick darauf laesst
//      Konfetti platzen.
//
// Nur solange man oben auf der Seite ist: weggescrollt blenden Schnee und
// Kugeln aus, der Schlitten fliegt seine Bahn zu Ende, danach steht alles
// still. staerke 0,5–2 (Menge, Groesse des Schlittens), dauer in Sekunden
// (0 = endlos, danach raeumt sich alles selbst weg), ebene = z-index. Nur die
// Geschenke sind anklickbar, sonst faengt nichts die Maus. Wer „Bewegung
// reduzieren“ eingestellt hat, sieht nichts davon.

const SCHRIFT = "'Comic Sans MS', 'Chalkboard SE', 'Comic Neue', cursive";

// Alle Regeln haengen an .effekt-schnee, alle @keyframes heissen ef-schnee-*.
const CSS = `
.effekt-schnee { position: fixed; inset: 0; overflow: hidden; pointer-events: none; }
.effekt-schnee, .effekt-schnee *, .effekt-schnee *::before, .effekt-schnee *::after { box-sizing: border-box; }
.effekt-schnee svg { max-width: none; }
.effekt-schnee .ef-bild { position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; display: block; }

/* Haengende Kugeln: goldene Schnur vom oberen Rand, Kugel mit Glanz und
   Kappe, pendeln versetzt. Drei links, drei rechts; am Handy bleiben die
   beiden grossen weg. */
.effekt-schnee .ef-kugelschnuere { position: absolute; inset: 0; transition: opacity 1.2s ease; }
.effekt-schnee.ef-ruht .ef-kugelschnuere { opacity: 0; visibility: hidden; transition: opacity 1.2s ease, visibility 0s 1.2s; }
.effekt-schnee .ef-kugelschnur { position: absolute; top: 0; width: 2px; height: var(--l, 120px); transform-origin: top center; animation: ef-schnee-kugel 3.8s ease-in-out infinite alternate; }
.effekt-schnee .ef-k1 { left: 4%; --l: 118px; }
.effekt-schnee .ef-k2 { left: 10%; --l: 168px; animation-delay: -1.2s; }
.effekt-schnee .ef-k3 { left: 16%; --l: 96px; animation-delay: -2.4s; }
.effekt-schnee .ef-k4 { right: 16%; --l: 104px; animation-delay: -.6s; }
.effekt-schnee .ef-k5 { right: 10%; --l: 160px; animation-delay: -1.8s; }
.effekt-schnee .ef-k6 { right: 4%; --l: 124px; animation-delay: -3s; }
.effekt-schnee .ef-kugelschnur i { position: absolute; left: 0; top: 0; width: 2px; height: 100%; background: linear-gradient(#ffd36b, #c9a24a); box-shadow: 0 0 4px rgba(0, 0, 0, .3); }
.effekt-schnee .ef-kugelschnur b { position: absolute; left: 50%; top: 100%; width: 30px; height: 30px; margin-left: -15px; border-radius: 50%; box-shadow: inset -6px -6px 10px rgba(0, 0, 0, .35), inset 4px 4px 8px rgba(255, 255, 255, .35), 0 6px 14px rgba(0, 0, 0, .35); }
.effekt-schnee .ef-kugelschnur b::before { content: ""; position: absolute; left: 50%; top: -6px; width: 10px; height: 8px; margin-left: -5px; border-radius: 2px 2px 0 0; background: #e0b083; }
.effekt-schnee .ef-kugelschnur b::after { content: ""; position: absolute; left: 20%; top: 18%; width: 8px; height: 5px; border-radius: 50%; background: rgba(255, 255, 255, .7); transform: rotate(-30deg); }
.effekt-schnee .ef-kugelschnur .ef-rot { background: radial-gradient(circle at 35% 30%, #ff6b6b, #c62828 60%, #7f1212); }
.effekt-schnee .ef-kugelschnur .ef-gold { background: radial-gradient(circle at 35% 30%, #ffe9a8, #e0a030 60%, #9a6a12); }
.effekt-schnee .ef-kugelschnur .ef-gruen { background: radial-gradient(circle at 35% 30%, #7fd49a, #2e7d4f 60%, #1b4d30); }
.effekt-schnee .ef-k2 b, .effekt-schnee .ef-k5 b { width: 38px; height: 38px; margin-left: -19px; }
.effekt-schnee .ef-k3 b, .effekt-schnee .ef-k4 b { width: 24px; height: 24px; margin-left: -12px; }
@media (max-width: 640px) {
  .effekt-schnee .ef-k2, .effekt-schnee .ef-k5 { display: none; }
  .effekt-schnee .ef-k3 { left: 15%; }
  .effekt-schnee .ef-k4 { right: 7%; }
  .effekt-schnee .ef-k6 { right: 20%; --l: 140px; }
}
@keyframes ef-schnee-kugel { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }

/* Der Schlitten: Hoehe (--hoehe) und Dauer (--flugzeit) wuerfelt das Skript je Flug. */
.effekt-schnee .ef-schlitten { position: absolute; top: var(--hoehe, 34%); left: 0; width: calc(clamp(230px, 32vw, 440px) * var(--staerke, 1)); transform: translateX(-200%); filter: drop-shadow(0 10px 14px rgba(0, 0, 0, .38)); will-change: transform; }
.effekt-schnee .ef-schlitten:not([class*="ef-flug-"]) { visibility: hidden; }
.effekt-schnee .ef-schlitten svg { width: 100%; height: auto; display: block; overflow: visible; }  /* Sprechblase und Kufen duerfen beim Wiegen ueber den Rand */
.effekt-schnee .ef-wagen { transform-origin: 50% 60%; }
.effekt-schnee .ef-flug-lugen-rechts svg { transform: scaleX(-1); }
.effekt-schnee .ef-schlitten[class*="ef-flug-"] { animation-duration: var(--flugzeit, 14s); animation-timing-function: linear; animation-fill-mode: forwards; }
.effekt-schnee .ef-schlitten.ef-flug-lugen-rechts { animation-name: ef-schnee-lugen-rechts; animation-timing-function: ease-in-out; }
.effekt-schnee .ef-schlitten.ef-flug-rechts { animation-name: ef-schnee-flug-rechts; }
.effekt-schnee .ef-schlitten.ef-flug-rechts-hoch { animation-name: ef-schnee-flug-rechts-hoch; }
.effekt-schnee .ef-schlitten.ef-flug-bogen-rechts { animation-name: ef-schnee-bogen-rechts; }
.effekt-schnee .ef-schlitten.ef-flug-steig-rechts { animation-name: ef-schnee-steig-rechts; }
.effekt-schnee .ef-schlitten.ef-flug-steig-steil { animation-name: ef-schnee-steig-steil; }
/* Kurvig: Wellen aus 17 Stuetzpunkten (linear dazwischen), der Schlitten
   neigt sich in die Kurve – Nase hoch beim Steigen, runter beim Sinken. */
@keyframes ef-schnee-flug-rechts {
  0% { transform: translate(-60.0vw, 0px) rotate(-10.1deg); }
  6.2% { transform: translate(-48.4vw, 91px) rotate(-5.6deg); }
  12.5% { transform: translate(-36.9vw, 102px) rotate(3.9deg); }
  18.8% { transform: translate(-25.3vw, 21px) rotate(9.9deg); }
  25% { transform: translate(-13.8vw, -78px) rotate(7.1deg); }
  31.2% { transform: translate(-2.2vw, -108px) rotate(-2.0deg); }
  37.5% { transform: translate(9.4vw, -42px) rotate(-9.3deg); }
  43.8% { transform: translate(20.9vw, 61px) rotate(-8.4deg); }
  50% { transform: translate(32.5vw, 110px) rotate(-0.0deg); }
  56.2% { transform: translate(44.1vw, 61px) rotate(8.4deg); }
  62.5% { transform: translate(55.6vw, -42px) rotate(9.3deg); }
  68.8% { transform: translate(67.2vw, -108px) rotate(2.0deg); }
  75% { transform: translate(78.8vw, -78px) rotate(-7.1deg); }
  81.2% { transform: translate(90.3vw, 21px) rotate(-9.9deg); }
  87.5% { transform: translate(101.9vw, 102px) rotate(-3.9deg); }
  93.8% { transform: translate(113.4vw, 91px) rotate(5.6deg); }
  100% { transform: translate(125.0vw, 0px) rotate(10.1deg); }
}
@keyframes ef-schnee-flug-rechts-hoch {
  0% { transform: translate(-60.0vw, 150px) rotate(-3.4deg); }
  6.2% { transform: translate(-48.4vw, 181px) rotate(-1.8deg); }
  12.5% { transform: translate(-36.9vw, 182px) rotate(2.1deg); }
  18.8% { transform: translate(-25.3vw, 143px) rotate(5.9deg); }
  25% { transform: translate(-13.8vw, 75px) rotate(7.5deg); }
  31.2% { transform: translate(-2.2vw, 7px) rotate(5.9deg); }
  37.5% { transform: translate(9.4vw, -32px) rotate(2.1deg); }
  43.8% { transform: translate(20.9vw, -31px) rotate(-1.8deg); }
  50% { transform: translate(32.5vw, -0px) rotate(-3.4deg); }
  56.2% { transform: translate(44.1vw, 31px) rotate(-1.8deg); }
  62.5% { transform: translate(55.6vw, 32px) rotate(2.1deg); }
  68.8% { transform: translate(67.2vw, -7px) rotate(5.9deg); }
  75% { transform: translate(78.8vw, -75px) rotate(7.5deg); }
  81.2% { transform: translate(90.3vw, -143px) rotate(5.9deg); }
  87.5% { transform: translate(101.9vw, -182px) rotate(2.1deg); }
  93.8% { transform: translate(113.4vw, -181px) rotate(-1.8deg); }
  100% { transform: translate(125.0vw, -150px) rotate(-3.4deg); }
}
@keyframes ef-schnee-bogen-rechts {
  0% { transform: translate(-60.0vw, 170px) rotate(3.0deg); }
  6.2% { transform: translate(-48.4vw, 143px) rotate(5.4deg); }
  12.5% { transform: translate(-36.9vw, 72px) rotate(9.4deg); }
  18.8% { transform: translate(-25.3vw, -29px) rotate(9.6deg); }
  25% { transform: translate(-13.8vw, -103px) rotate(5.0deg); }
  31.2% { transform: translate(-2.2vw, -120px) rotate(0.2deg); }
  37.5% { transform: translate(9.4vw, -107px) rotate(-0.2deg); }
  43.8% { transform: translate(20.9vw, -117px) rotate(2.9deg); }
  50% { transform: translate(32.5vw, -160px) rotate(4.1deg); }
  56.2% { transform: translate(44.1vw, -191px) rotate(0.2deg); }
  62.5% { transform: translate(55.6vw, -163px) rotate(-5.6deg); }
  68.8% { transform: translate(67.2vw, -89px) rotate(-7.7deg); }
  75% { transform: translate(78.8vw, -23px) rotate(-5.0deg); }
  81.2% { transform: translate(90.3vw, 2px) rotate(-2.1deg); }
  87.5% { transform: translate(101.9vw, 15px) rotate(-3.7deg); }
  93.8% { transform: translate(113.4vw, 69px) rotate(-8.5deg); }
  100% { transform: translate(125.0vw, 170px) rotate(-11.1deg); }
}
@keyframes ef-schnee-steig-rechts {
  0% { transform: translate(-40.0vw, 96.0vh) rotate(-9.0deg); }
  6.2% { transform: translate(-30.0vw, 90.1vh) rotate(-9.8deg); }
  12.5% { transform: translate(-20.0vw, 83.4vh) rotate(-12.1deg); }
  18.8% { transform: translate(-10.0vw, 75.5vh) rotate(-15.0deg); }
  25% { transform: translate(0.0vw, 66.3vh) rotate(-17.5deg); }
  31.2% { transform: translate(10.0vw, 56.2vh) rotate(-18.9deg); }
  37.5% { transform: translate(20.0vw, 45.7vh) rotate(-18.6deg); }
  43.8% { transform: translate(30.0vw, 35.8vh) rotate(-16.8deg); }
  50% { transform: translate(40.0vw, 27.0vh) rotate(-14.0deg); }
  56.2% { transform: translate(50.0vw, 19.5vh) rotate(-11.2deg); }
  62.5% { transform: translate(60.0vw, 13.2vh) rotate(-9.4deg); }
  68.8% { transform: translate(70.0vw, 7.4vh) rotate(-9.1deg); }
  75% { transform: translate(80.0vw, 1.3vh) rotate(-10.5deg); }
  81.2% { transform: translate(90.0vw, -5.7vh) rotate(-13.0deg); }
  87.5% { transform: translate(100.0vw, -14.1vh) rotate(-15.9deg); }
  93.8% { transform: translate(110.0vw, -23.7vh) rotate(-18.2deg); }
  100% { transform: translate(120.0vw, -34.0vh) rotate(-19.0deg); }
}
@keyframes ef-schnee-steig-steil {
  0% { transform: translate(10.0vw, 102.0vh) rotate(-19.0deg); }
  6.2% { transform: translate(15.6vw, 94.5vh) rotate(-19.5deg); }
  12.5% { transform: translate(21.2vw, 86.7vh) rotate(-21.1deg); }
  18.8% { transform: translate(26.9vw, 78.3vh) rotate(-23.2deg); }
  25% { transform: translate(32.5vw, 69.4vh) rotate(-25.5deg); }
  31.2% { transform: translate(38.1vw, 59.7vh) rotate(-27.5deg); }
  37.5% { transform: translate(43.8vw, 49.7vh) rotate(-28.8deg); }
  43.8% { transform: translate(49.4vw, 39.4vh) rotate(-28.9deg); }
  50% { transform: translate(55.0vw, 29.2vh) rotate(-28.0deg); }
  56.2% { transform: translate(60.6vw, 19.5vh) rotate(-26.3deg); }
  62.5% { transform: translate(66.2vw, 10.2vh) rotate(-24.0deg); }
  68.8% { transform: translate(71.9vw, 1.7vh) rotate(-21.7deg); }
  75% { transform: translate(77.5vw, -6.3vh) rotate(-20.0deg); }
  81.2% { transform: translate(83.1vw, -13.8vh) rotate(-19.1deg); }
  87.5% { transform: translate(88.8vw, -21.3vh) rotate(-19.2deg); }
  93.8% { transform: translate(94.4vw, -29.0vh) rotate(-20.5deg); }
  100% { transform: translate(100.0vw, -37.1vh) rotate(-22.5deg); }
}
@keyframes ef-schnee-lugen-rechts {
  0% { transform: translate(112vw, 0) rotate(0deg); }
  30% { transform: translate(78vw, -30px) rotate(6deg); }
  45% { transform: translate(72vw, 10px) rotate(-4deg); }
  60% { transform: translate(74vw, -22px) rotate(5deg); }
  75% { transform: translate(80vw, 6px) rotate(-3deg); }
  100% { transform: translate(114vw, -10px) rotate(0deg); }
}

/* Leben im Schlitten: Rudolphs Nase blinkt, der Weihnachtsmann wippt und
   winkt, die Bommel pendelt, ab und zu faellt ein Paeckchen, dahinter funkelt
   es. Auf .ef-r0–.ef-r4 darf kein transform stehen – das setzt das Skript. */
.effekt-schnee .ef-rudolph-nase { transform-box: fill-box; transform-origin: center; animation: ef-schnee-leuchten .7s ease-in-out infinite alternate; }
@keyframes ef-schnee-leuchten { from { transform: scale(1); filter: drop-shadow(0 0 0 rgba(230, 57, 70, 0)); } to { transform: scale(1.5); filter: drop-shadow(0 0 7px rgba(230, 57, 70, .95)); } }
.effekt-schnee .ef-santa { transform-box: fill-box; transform-origin: 50% 100%; animation: ef-schnee-wippen .6s ease-in-out infinite alternate; }
@keyframes ef-schnee-wippen { from { transform: translateY(0) rotate(-2.5deg); } to { transform: translateY(-4px) rotate(2.5deg); } }
.effekt-schnee .ef-bommel { transform-box: fill-box; transform-origin: 0% 100%; animation: ef-schnee-pendeln 1.1s ease-in-out infinite alternate; }
@keyframes ef-schnee-pendeln { from { transform: rotate(-30deg); } to { transform: rotate(25deg); } }
.effekt-schnee .ef-fallgeschenk { transform-box: fill-box; transform-origin: center; opacity: 0; animation: ef-schnee-fallen 7.5s ease-in infinite; }
@keyframes ef-schnee-fallen { 0%, 62% { opacity: 0; transform: translate(0, 0) rotate(0); } 64% { opacity: 1; transform: translate(-4px, -8px) rotate(-20deg); } 100% { opacity: 0; transform: translate(-50px, 200px) rotate(320deg); } }
.effekt-schnee .ef-hoho { transform-box: fill-box; transform-origin: 20% 100%; transform: scale(0); opacity: 0; animation: ef-schnee-hoho 9s ease-in-out infinite; }
@keyframes ef-schnee-hoho { 0%, 70% { transform: scale(0); opacity: 0; } 74% { transform: scale(1.12); opacity: 1; } 78% { transform: scale(1); } 92% { transform: scale(1); opacity: 1; } 97%, 100% { transform: scale(0); opacity: 0; } }
/* Gespiegelt soll die Sprechblase lesbar bleiben. */
.effekt-schnee .ef-flug-lugen-rechts .ef-hoho text { transform-box: fill-box; transform-origin: center; transform: scaleX(-1); }
.effekt-schnee .ef-funkeln circle { transform-box: fill-box; transform-origin: center; animation: ef-schnee-funkeln 1.2s ease-in-out infinite alternate; }
.effekt-schnee .ef-funkeln .ef-f2 { animation-delay: .3s; }
.effekt-schnee .ef-funkeln .ef-f3 { animation-delay: .6s; }
.effekt-schnee .ef-funkeln .ef-f4 { animation-delay: .9s; }
@keyframes ef-schnee-funkeln { from { opacity: .15; transform: scale(.5); } to { opacity: 1; transform: scale(1.4); } }
.effekt-schnee .ef-huf { transform-origin: 50% 0; animation: ef-schnee-galopp .5s ease-in-out infinite alternate; }
.effekt-schnee .ef-huf2 { animation-delay: .25s; }
@keyframes ef-schnee-galopp { from { transform: rotate(-12deg); } to { transform: rotate(12deg); } }
.effekt-schnee .ef-arm { transform-origin: 112px 64px; animation: ef-schnee-winken 1.1s ease-in-out infinite alternate; }
@keyframes ef-schnee-winken { from { transform: rotate(-18deg); } to { transform: rotate(14deg); } }
/* Rudolph niest (1,6 s): die Nase blitzt gross auf, „Hatschi!“, der Wagen ruckelt. */
.effekt-schnee .ef-hatschi { transform-box: fill-box; transform-origin: 30% 100%; transform: scale(0); opacity: 0; }
.effekt-schnee .ef-niest .ef-hatschi { animation: ef-schnee-hatschi 1.6s ease-out 1; }
@keyframes ef-schnee-hatschi { 0% { transform: scale(0); opacity: 0; } 15% { transform: scale(1.15); opacity: 1; } 25% { transform: scale(1); } 80% { transform: scale(1); opacity: 1; } 100% { transform: scale(0); opacity: 0; } }
.effekt-schnee .ef-niest .ef-rudolph-nase { animation: ef-schnee-niesen 1.6s ease-out 1; }
@keyframes ef-schnee-niesen { 0%, 8% { transform: scale(1); } 14% { transform: scale(3.2); filter: drop-shadow(0 0 14px rgba(230, 57, 70, 1)); } 30% { transform: scale(1.4); } 100% { transform: scale(1); } }
.effekt-schnee .ef-niest .ef-wagen { animation: ef-schnee-ruckeln .45s ease-in-out 3; }
@keyframes ef-schnee-ruckeln { 0%, 100% { transform: rotate(0); } 25% { transform: rotate(-3deg) translateY(2px); } 75% { transform: rotate(3deg) translateY(-2px); } }
/* Der Weihnachtsmann wirft (0,8 s): grosser Schwung mit dem Arm. */
.effekt-schnee .ef-wirft .ef-arm { animation: ef-schnee-wurf .8s ease-out 1; }
@keyframes ef-schnee-wurf { 0% { transform: rotate(-18deg); } 40% { transform: rotate(-70deg); } 70% { transform: rotate(30deg); } 100% { transform: rotate(-18deg); } }

/* Geschenke am Fallschirm: sinken langsam, pendeln, landen unten; die Haube
   klappt zusammen, das Paeckchen bleibt kurz liegen (Klick: Konfetti). */
.effekt-schnee .ef-geschenke { position: absolute; inset: 0; }
.effekt-schnee .ef-fallschirm { position: absolute; width: 54px; height: 70px; margin-left: -27px; animation: ef-schnee-fall var(--fall-dauer, 6s) linear forwards; filter: drop-shadow(0 4px 4px rgba(0, 0, 0, .3)); }
.effekt-schnee .ef-pendel { display: block; position: relative; width: 100%; height: 100%; transform-origin: 50% 0; animation: ef-schnee-pendel 1.9s ease-in-out infinite alternate; }
.effekt-schnee .ef-fallschirm svg { width: 100%; height: 100%; display: block; }
.effekt-schnee .ef-haube { transform-box: fill-box; transform-origin: 50% 100%; transition: transform .5s ease-in, opacity .5s; }
.effekt-schnee .ef-paket { position: absolute; left: 5px; bottom: 0; width: 44px; height: 36px; margin: 0; padding: 0; border: 0; background: none; cursor: pointer; pointer-events: auto; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.effekt-schnee .ef-paket[disabled] { pointer-events: none; }
.effekt-schnee .ef-gelandet { animation: none; transform: translateY(var(--fall)); transition: opacity .8s; }
.effekt-schnee .ef-gelandet .ef-pendel { animation: none; }
.effekt-schnee .ef-gelandet .ef-haube { transform: scaleY(0); opacity: 0; }
.effekt-schnee .ef-weg { opacity: 0; }
.effekt-schnee .ef-gruss { position: absolute; left: 50%; top: 14px; transform: translateX(-50%); padding: 3px 9px; border-radius: 10px 10px 10px 2px; background: #fff; color: #c62828; font: 700 14px/1.4 ${SCHRIFT}; letter-spacing: normal; text-transform: none; white-space: nowrap; box-shadow: 0 2px 6px rgba(0, 0, 0, .25); animation: ef-schnee-gruss 2.2s ease-out forwards; }
.effekt-schnee .ef-gruss.ef-am-rand-links { left: 0; margin-left: 74px; }
.effekt-schnee .ef-gruss.ef-am-rand-rechts { left: auto; right: 0; margin-right: -74px; }
@keyframes ef-schnee-gruss { 0% { opacity: 0; transform: translate(-50%, 6px) scale(.6); } 15% { opacity: 1; transform: translate(-50%, 0) scale(1.05); } 25% { transform: translate(-50%, 0) scale(1); } 80% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -10px); } }
@keyframes ef-schnee-fall { from { transform: translateY(0); } to { transform: translateY(var(--fall)); } }
@keyframes ef-schnee-pendel { from { transform: rotate(-11deg); } to { transform: rotate(11deg); } }
`;

const KUGELN = [['k1', 'rot'], ['k2', 'gold'], ['k3', 'gruen'], ['k4', 'gold'], ['k5', 'rot'], ['k6', 'gruen']]
  .map(([k, farbe]) => `<span class="ef-kugelschnur ef-${k}"><i></i><b class="ef-${farbe}"></b></span>`).join('');

// Der Schlitten mit vier Rentieren, das vorderste (r4) mit roter Nase. Die
// Zuegel (ein Pfad hinter den Tieren) zieht das Skript in jedem Bild neu
// durch die Anschlagpunkte, so bleiben sie beim Wiegen verbunden.
const SCHLITTEN = `
<svg viewBox="0 0 470 150" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <symbol id="ef-rentier" viewBox="0 0 96 84" overflow="visible">
      <g fill="none" stroke="#b58552" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M68 16 c-3 -9 2 -15 7 -19 M71 8 l-6 -3 M72 4 l6 -3"/>
        <path d="M76 16 c3 -9 10 -13 15 -14 M83 8 l-1 -6 M86 6 l6 1"/>
      </g>
      <g class="ef-huf" stroke="#8a5a2b" stroke-width="4.5" stroke-linecap="round" fill="none"><path d="M26 58 l-5 18 l4 1"/><path d="M34 58 l-1 19 l4 1"/></g>
      <g class="ef-huf ef-huf2" stroke="#8a5a2b" stroke-width="4.5" stroke-linecap="round" fill="none"><path d="M54 58 l4 18 l4 0"/><path d="M62 57 l7 17 l4 0"/></g>
      <ellipse cx="42" cy="46" rx="26" ry="14" fill="#a0703d"/>
      <ellipse cx="42" cy="52" rx="17" ry="7" fill="#c9a06a"/>
      <circle cx="15" cy="42" r="4" fill="#f3e5d2"/>
      <path d="M56 38 L70 20 L80 26 L66 44 Z" fill="#a0703d"/>
      <ellipse cx="74" cy="22" rx="12" ry="9.5" fill="#a0703d"/>
      <ellipse cx="66" cy="15" rx="4.5" ry="2.6" fill="#a0703d" transform="rotate(-30 66 15)"/>
      <ellipse cx="83" cy="27" rx="7" ry="5" fill="#c9a06a"/>
      <circle class="ef-nase" cx="89" cy="26" r="3.2" fill="#2b1a12"/>
      <circle cx="76" cy="19" r="2" fill="#2b1a12"/>
      <circle cx="76.8" cy="18.3" r=".7" fill="#fff"/>
      <path d="M24 40 Q42 28 60 40" fill="none" stroke="#c62828" stroke-width="2.6"/>
      <circle cx="42" cy="33" r="2.6" fill="#ffd36b" stroke="#b8860b" stroke-width=".6"/>
      <path d="M62 30 Q70 28 76 32" fill="none" stroke="#c62828" stroke-width="2.2"/>
    </symbol>
  </defs>
  <g stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"><path d="M4 70h26"/><path d="M0 84h20"/><path d="M8 98h18"/></g>
  <path class="ef-zuegel" d="M129 72 Q156.5 75 184 72 M212 66 Q239 69 266 66 M294 60 Q321 69 348 72 M376 66 Q403 68 430 64" fill="none" stroke="#c4915a" stroke-width="2.2" stroke-linecap="round"/>
  <g class="ef-r ef-r1"><use href="#ef-rentier" x="140" y="42" width="96" height="84"/></g>
  <g class="ef-r ef-r2"><use href="#ef-rentier" x="222" y="36" width="96" height="84"/></g>
  <g class="ef-r ef-r3"><use href="#ef-rentier" x="304" y="42" width="96" height="84"/></g>
  <g class="ef-r ef-r4"><use href="#ef-rentier" x="386" y="34" width="96" height="84"/><g class="ef-rudolph-nase"><circle cx="475" cy="60" r="4.4" fill="#e63946"/><circle cx="473.5" cy="58.6" r="1.3" fill="#fff" opacity=".85"/></g><g class="ef-hatschi"><path d="M412 2 h54 a6 6 0 0 1 6 6 v14 a6 6 0 0 1 -6 6 h-18 l-6 7 l-1 -7 h-29 a6 6 0 0 1 -6 -6 v-14 a6 6 0 0 1 6 -6 z" fill="#fff" stroke="#e0b083" stroke-width="1.4"/><text x="439" y="18" text-anchor="middle" font-family="${SCHRIFT}" font-size="12" font-weight="700" fill="#c62828">Hatschi!</text></g></g>
  <g class="ef-r ef-r0">
  <path d="M26 112 C28 124 40 128 54 128 L118 128 C130 128 138 122 140 112 M26 112 c-8 -2 -12 -8 -8 -14" fill="none" stroke="#e0b083" stroke-width="4" stroke-linecap="round"/>
  <path d="M34 72 L120 76 C130 76 132 90 124 102 L44 110 C30 112 22 104 24 92 C25 82 28 73 34 72 Z" fill="#c62828"/>
  <path d="M34 72 C26 64 14 64 12 72 C10 80 16 84 24 82" fill="none" stroke="#c62828" stroke-width="7" stroke-linecap="round"/>
  <path d="M40 80 L118 84" stroke="#ffd36b" stroke-width="3" stroke-linecap="round"/>
  <path d="M44 100 L112 96" stroke="#ffd36b" stroke-width="2" stroke-linecap="round" opacity=".7"/>
  <path d="M44 72 C40 50 70 44 80 54 C86 62 84 70 84 72 Z" fill="#2e7d4f"/>
  <path d="M52 56 l8 -8 l8 6" fill="none" stroke="#ffd36b" stroke-width="2.6" stroke-linecap="round"/>
  <rect x="60" y="44" width="10" height="9" fill="#e53935"/><path d="M65 44v9M60 48.5h10" stroke="#ffd36b" stroke-width="1.6"/>
  <rect x="72" y="50" width="8" height="7" fill="#ffd36b"/><path d="M76 50v7M72 53.5h8" stroke="#c62828" stroke-width="1.4"/>
  <g class="ef-fallgeschenk"><rect x="84" y="60" width="11" height="10" rx="1" fill="#e53935"/><path d="M89.5 60v10M84 65h11" stroke="#ffd36b" stroke-width="1.8"/></g>
  <g class="ef-santa">
  <ellipse cx="98" cy="74" rx="19" ry="16" fill="#e53935"/>
  <path d="M80 78 h36" stroke="#2b1a12" stroke-width="5"/>
  <rect x="94" y="74" width="8" height="8" rx="1.5" fill="#ffd36b"/>
  <path d="M80 70 h36" stroke="#fff" stroke-width="3" opacity=".9"/>
  <circle cx="104" cy="52" r="11" fill="#f6c9a0"/>
  <ellipse cx="104" cy="60" rx="11" ry="8" fill="#fff"/>
  <ellipse cx="104" cy="56" rx="3" ry="2" fill="#f0a08a"/>
  <circle cx="108.5" cy="50" r="1.8" fill="#2b1a12"/><circle cx="100.5" cy="50" r="1.8" fill="#2b1a12"/>
  <path d="M101 58 q3 3 7 0" fill="none" stroke="#c62828" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M92 48 Q102 24 120 36 L118 44 Z" fill="#e53935"/>
  <circle class="ef-bommel" cx="121" cy="34" r="4.5" fill="#fff"/>
  <path d="M92 48 h26" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>
  <circle cx="97" cy="56" r="2.2" fill="#f28b82" opacity=".8"/><circle cx="111" cy="56" r="2.2" fill="#f28b82" opacity=".8"/>
  <path d="M112 72 L128 72" stroke="#e53935" stroke-width="6" stroke-linecap="round"/><circle cx="129" cy="72" r="4" fill="#fff"/>
  <path class="ef-arm" d="M112 64 L126 48" stroke="#e53935" stroke-width="6" stroke-linecap="round"/>
  <circle class="ef-arm" cx="127" cy="46" r="4.5" fill="#fff"/>
  <path d="M108 90 l6 10 l8 0" fill="none" stroke="#2b1a12" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g class="ef-hoho">
    <path d="M126 6 h66 a8 8 0 0 1 8 8 v18 a8 8 0 0 1 -8 8 h-38 l-9 9 l-1 -9 h-18 a8 8 0 0 1 -8 -8 v-18 a8 8 0 0 1 8 -8 z" fill="#fff" stroke="#e0b083" stroke-width="1.5"/>
    <text x="159" y="28" text-anchor="middle" font-family="${SCHRIFT}" font-size="16" font-weight="700" fill="#c62828">Ho ho ho!</text>
  </g>
  </g>
  <g class="ef-funkeln" fill="#ffd36b"><circle class="ef-f1" cx="16" cy="62" r="2.4"/><circle class="ef-f2" cx="6" cy="78" r="2"/><circle class="ef-f3" cx="20" cy="94" r="2.6"/><circle class="ef-f4" cx="4" cy="106" r="1.8"/><circle class="ef-f2" cx="26" cy="54" r="1.6"/></g>
</svg>
`;

// Schwebende Weihnachtszeichen zwischen den Flocken; mehrfach = haeufiger.
const ARTEN = ['stern', 'kugel', 'geschenk', 'tanne', 'flocke', 'zuckerstange', 'lebkuchen', 'plaetzchen', 'kugel', 'stern', 'lebkuchen', 'flocke'];
// Lange Sprueche stehen etwas kleiner in der Sprechblase.
const SPRUECHE = ['Ho ho ho!', 'Platz da!', 'Kekse?', 'Rudolph, los!', 'Festhalten!', 'Yippie!', 'Frohes Fest!', 'Hooo!', 'Nicht so schnell!', 'Juhuu!'];
const PAKET_FARBEN = [['#e53935', '#ffd36b'], ['#2f8f58', '#ffd36b'], ['#42a5f5', '#fff'], ['#ffd36b', '#c62828'], ['#8e6cc1', '#fff']];
const KONFETTI_FARBEN = ['#e53935', '#ffd36b', '#2f8f58', '#fff', '#42a5f5', '#ff9f93'];
// Bahnen mit Grunddauer in Sekunden. Nur Fluege nach rechts – Rueckfluege nach
// links wirkten wie rueckwaerts; die beiden Steigfluege kommen von unten.
const FLUEGE = [['rechts', 14], ['lugen-rechts', 6], ['rechts-hoch', 13], ['bogen-rechts', 15], ['steig-rechts', 12], ['steig-steil', 10]];

const zufall = liste => liste[Math.floor(Math.random() * liste.length)];

// Zeichnet ein Weihnachtszeichen um (0,0) in Groesse g.
function symbolZeichnen(ctx, sy) {
  const g = sy.g, h = g / 2;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  switch (sy.art) {
    case 'stern': {
      ctx.fillStyle = '#ffd36b'; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? h * .45 : h; const w = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(w) * r, Math.sin(w) * r); }
      ctx.closePath(); ctx.fill(); break;
    }
    case 'kugel': {
      ctx.fillStyle = sy.farbe === '#fff' ? '#e53935' : sy.farbe; ctx.beginPath(); ctx.arc(0, h * .15, h * .85, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(-h * .3, -h * .15, h * .25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd36b'; ctx.fillRect(-h * .22, -h * .95, h * .44, h * .3); break;
    }
    case 'geschenk': {
      ctx.fillStyle = sy.farbe === '#fff' || sy.farbe === '#ffd36b' ? '#2f8f58' : sy.farbe; ctx.fillRect(-h, -h * .7, g, g * .85);
      ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = Math.max(1.5, g * .12);
      ctx.beginPath(); ctx.moveTo(0, -h * .7); ctx.lineTo(0, h * 1.0); ctx.moveTo(-h, h * .2); ctx.lineTo(h, h * .2); ctx.stroke();
      ctx.beginPath(); ctx.arc(-h * .3, -h * .85, h * .25, 0, Math.PI * 2); ctx.moveTo(h * .55, -h * .85); ctx.arc(h * .3, -h * .85, h * .25, 0, Math.PI * 2); ctx.stroke(); break;
    }
    case 'tanne': {
      ctx.fillStyle = '#2f8f58'; ctx.beginPath();
      ctx.moveTo(0, -h); ctx.lineTo(h * .7, -h * .2); ctx.lineTo(h * .3, -h * .2); ctx.lineTo(h, h * .5); ctx.lineTo(-h, h * .5); ctx.lineTo(-h * .3, -h * .2); ctx.lineTo(-h * .7, -h * .2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9a683a'; ctx.fillRect(-h * .18, h * .5, h * .36, h * .4);
      ctx.fillStyle = '#ffd36b'; ctx.beginPath(); ctx.arc(0, -h, h * .18, 0, Math.PI * 2); ctx.fill(); break;
    }
    case 'lebkuchen': {
      // Lebkuchenmann: Kopf, Rumpf, Arme, Beine, Zuckerguss, Knoepfe, Laecheln
      ctx.strokeStyle = '#b5742f'; ctx.fillStyle = '#b5742f'; ctx.lineWidth = Math.max(4, g * .3);
      ctx.beginPath(); ctx.arc(0, -h * .6, h * .34, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -h * .3); ctx.lineTo(0, h * .35); ctx.moveTo(-h * .6, -h * .1); ctx.lineTo(h * .6, -h * .1);
      ctx.moveTo(0, h * .3); ctx.lineTo(-h * .45, h); ctx.moveTo(0, h * .3); ctx.lineTo(h * .45, h); ctx.stroke();
      ctx.fillStyle = '#fff'; [[-h * .12, -h * .66], [h * .12, -h * .66], [0, -h * .05], [0, h * .18]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, Math.max(1, g * .05), 0, Math.PI * 2); ctx.fill(); });
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, g * .05); ctx.beginPath(); ctx.arc(0, -h * .58, h * .14, .2, Math.PI - .2); ctx.stroke(); break;
    }
    case 'plaetzchen': {
      // Plaetzchen: goldbraune Scheibe mit Schokostueckchen
      ctx.fillStyle = '#d9a865'; ctx.beginPath(); ctx.arc(0, 0, h * .8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a3a1a'; [[-h * .3, -h * .2], [h * .25, -h * .3], [h * .1, h * .3], [-h * .35, h * .3]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, Math.max(1.2, g * .07), 0, Math.PI * 2); ctx.fill(); });
      break;
    }
    case 'zuckerstange': {
      ctx.lineWidth = Math.max(3, g * .22);
      const bogen = () => { ctx.beginPath(); ctx.moveTo(-h * .2, h); ctx.lineTo(-h * .2, -h * .3); ctx.arc(h * .15, -h * .3, h * .35, Math.PI, 0); };
      ctx.strokeStyle = '#fff'; bogen(); ctx.stroke();
      ctx.lineCap = 'butt'; ctx.strokeStyle = '#e53935'; ctx.setLineDash([g * .18, g * .18]); bogen(); ctx.stroke(); ctx.setLineDash([]); break;
    }
    default: {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.2, g * .09); ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const w = i * Math.PI / 3; const cx = Math.cos(w), cy = Math.sin(w);
        ctx.moveTo(0, 0); ctx.lineTo(cx * h, cy * h);
        ctx.moveTo(cx * h * .55, cy * h * .55); ctx.lineTo(Math.cos(w + .5) * h * .8, Math.sin(w + .5) * h * .8);
        ctx.moveTo(cx * h * .55, cy * h * .55); ctx.lineTo(Math.cos(w - .5) * h * .8, Math.sin(w - .5) * h * .8);
      }
      ctx.stroke();
    }
  }
}

let laufend = null;          // stop() des laufenden Effekts – ein zweites start() ersetzt den ersten

export function start({ staerke = 1, dauer = 0, ebene = 60 } = {}) {
  if (typeof window === 'undefined') return () => {};
  if (laufend) laufend();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const F = Math.min(2, Math.max(.5, Number(staerke) || 1));
  const sekunden = Math.max(0, Number(dauer) || 0);

  // ─── Geruest ───
  // Die Wurzel selbst traegt kein aria-hidden, weil die Geschenke Knoepfe
  // sind; alles rein Dekorative ist einzeln ausgeblendet.
  const stil = document.createElement('style');
  stil.dataset.effekt = 'schnee';
  stil.textContent = CSS;
  document.head.appendChild(stil);
  const wurzel = document.createElement('div');
  wurzel.className = 'effekt effekt-schnee ef-ruht';
  wurzel.style.zIndex = String(ebene);
  wurzel.style.setProperty('--staerke', String(F));
  wurzel.innerHTML = `<canvas class="ef-bild" aria-hidden="true"></canvas>
    <div class="ef-kugelschnuere" aria-hidden="true">${KUGELN}</div>
    <div class="ef-geschenke"></div>
    <div class="ef-schlitten" aria-hidden="true"><div class="ef-wagen">${SCHLITTEN}</div></div>`;
  document.body.appendChild(wurzel);
  const leinwand = wurzel.querySelector('.ef-bild');
  const ctx = leinwand.getContext('2d');
  const geschenke = wurzel.querySelector('.ef-geschenke');
  const schlitten = wurzel.querySelector('.ef-schlitten');
  const svg = schlitten.querySelector('svg');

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
  let sichtbar = false, sicht = 0;             // Soll und Ist der Deckkraft des Schnees
  let breite = 1, hoehe = 1;
  let flocken = [], symbole = [], konfetti = [];
  let fliegt = false;

  function stop() {
    if (beendet) return;
    beendet = true;
    if (laufend === stop) laufend = null;
    abbruch.abort();
    uhren.forEach(clearTimeout);
    uhren.clear();
    cancelAnimationFrame(bildId);
    flocken = []; symbole = []; konfetti = [];
    wurzel.remove();
    stil.remove();
  }
  laufend = stop;

  const oben = () => window.scrollY < window.innerHeight * .75;
  const darf = () => !ende && !document.hidden && oben();

  // ─── Schnee ───
  function groesse() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    breite = Math.max(1, wurzel.clientWidth);
    hoehe = Math.max(1, wurzel.clientHeight);
    leinwand.width = Math.round(breite * dpr);
    leinwand.height = Math.round(hoehe * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (ende) return;
    const n = Math.round(Math.min(260, breite / 5) * F);
    while (flocken.length < n) flocken.push(flocke(true));
    flocken.length = n;
    // Dazwischen Weihnachtszeichen, groesser und langsamer – ruhig kitschig.
    const m = Math.round(Math.min(22, Math.max(breite < 640 ? 6 : 8, breite / 60)) * F);
    while (symbole.length < m) symbole.push(symbol(true));
    symbole.length = m;
  }
  function flocke(irgendwo) {
    const r = .9 + Math.random() * 3;
    return { x: Math.random() * breite, y: irgendwo ? Math.random() * hoehe : -10, r, v: 18 + r * 15, w: Math.random() * Math.PI * 2, a: .4 + Math.random() * .5 };
  }
  function symbol(irgendwo) {
    return {
      art: zufall(ARTEN), x: Math.random() * breite, y: irgendwo ? Math.random() * hoehe : -30,
      g: 18 + Math.random() * 18, v: 14 + Math.random() * 14, w: Math.random() * Math.PI * 2, dreh: Math.random() * Math.PI * 2, drehV: (Math.random() - .5) * .9,
      a: .72 + Math.random() * .28, farbe: zufall(['#e53935', '#ffd36b', '#2f8f58', '#fff']),
    };
  }
  // Konfetti nach einem Klick auf ein Geschenk: platzt an der Stelle auf.
  function konfettiRegen(x, y) {
    for (let i = 0; i < 90; i++) {
      const w = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
      konfetti.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 160, g: 4 + Math.random() * 5, dreh: Math.random() * Math.PI, drehV: (Math.random() - .5) * 12, farbe: zufall(KONFETTI_FARBEN), leben: 2 + Math.random() * 1.2 });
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
    if (sicht > 0) schneien(zeit, dt);
    for (let i = konfetti.length - 1; i >= 0; i--) {
      const k = konfetti[i];
      k.leben -= dt;
      if (k.leben <= 0 || k.y > hoehe + 20) { konfetti.splice(i, 1); continue; }
      k.vy += 420 * dt; k.vx *= (1 - 1.6 * dt);
      k.x += k.vx * dt; k.y += k.vy * dt; k.dreh += k.drehV * dt;
      ctx.save(); ctx.globalAlpha = Math.min(1, k.leben); ctx.translate(k.x, k.y); ctx.rotate(k.dreh);
      ctx.fillStyle = k.farbe; ctx.fillRect(-k.g / 2, -k.g / 4, k.g, k.g / 2); ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (fliegt) wiegen(zeit);
    if (sichtbar || sicht > 0 || konfetti.length || fliegt) bildId = requestAnimationFrame(malen);
  }
  function schneien(zeit, dt) {
    const wind = Math.sin(zeit / 2600) * 26 + Math.sin(zeit / 900) * 8;   // Boeen
    ctx.fillStyle = '#fff';
    for (let i = 0; i < flocken.length; i++) {
      const f = flocken[i];
      f.w += dt * 1.6;
      f.x += (wind + Math.sin(f.w) * 12) * dt;
      f.y += f.v * dt;
      if (f.y > hoehe + 6) { if (ende) flocken.splice(i--, 1); else flocken[i] = flocke(false); continue; }
      if (f.x < -10) f.x = breite + 8; else if (f.x > breite + 10) f.x = -8;
      ctx.globalAlpha = f.a * sicht;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Die Weihnachtszeichen: sinken langsam, drehen sich, pendeln im Wind.
    for (let i = 0; i < symbole.length; i++) {
      const sy = symbole[i];
      sy.w += dt * .9; sy.dreh += sy.drehV * dt;
      sy.x += (wind * .5 + Math.sin(sy.w) * 16) * dt;
      sy.y += sy.v * dt;
      if (sy.y > hoehe + 30) { if (ende) symbole.splice(i--, 1); else symbole[i] = symbol(false); continue; }
      if (sy.x < -30) sy.x = breite + 20; else if (sy.x > breite + 30) sy.x = -20;
      ctx.save();
      ctx.globalAlpha = sy.a * sicht;
      ctx.translate(sy.x, sy.y);
      ctx.rotate(Math.sin(sy.dreh) * .6);
      symbolZeichnen(ctx, sy);
      ctx.restore();
    }
  }
  // Die Bilderschleife laeuft nur, solange es etwas zu zeichnen gibt.
  function starten() {
    if (beendet || bildId || document.hidden || !(sichtbar || sicht > 0 || konfetti.length || fliegt)) return;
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

  // ─── Das Gespann wiegt sich wie eine Schlange ───
  // Rudolph (r4) gibt die Spur vor: sein Auf und Ab ist die Summe zweier
  // Wellen. Jedes Glied dahinter folgt dieser Spur – es ist genau dort, wo
  // Rudolph vor (Abstand / Tempo) Sekunden war – und neigt sich in die
  // Richtung, in die die Spur gerade geht. Die Zuegel werden in jedem Bild
  // neu durch die echten Anschlagpunkte gezogen, so bleiben sie verbunden.
  const zuegel = svg.querySelector('.ef-zuegel');
  const glieder = [4, 3, 2, 1, 0].map(n => svg.querySelector('.ef-r' + n));
  // Je Glied: Drehpunkt, Abstand hinter Rudolph (SVG-Einheiten), Anschlag-
  // punkte der Zuegel (Ruecken und Hals; beim Schlitten die Hand) und wie
  // stark es die Spur mitmacht (der Schlitten etwas traeger).
  const GLIEDER = [[386, 34], [304, 42], [222, 36], [140, 42]].map(([x, y]) => ({
    dreh: [x + 42, y + 46], abstand: 386 - x, ruecken: [x + 44, y + 30], hals: [x + 72, y + 24], mass: 1,
  }));
  GLIEDER.push({ dreh: [80, 92], abstand: 320, hand: [129, 72], mass: .85 });
  const TEMPO = 210;              // Einheiten je Sekunde – bestimmt, wie weit die Welle versetzt ist
  const A1 = 20 * Math.min(1.4, F), W1 = 2.95, A2 = 9 * Math.min(1.4, F), W2 = 4.7, P2 = 1.1;
  const NEIGUNG = 250;            // Tempo nur fuer die Neigung – etwas hoeher, damit die Tiere bei grossem Ausschlag nicht kippen
  const spur = t => A1 * Math.sin(t * W1) + A2 * Math.sin(t * W2 + P2);
  const neigung = t => Math.atan2(A1 * W1 * Math.cos(t * W1) + A2 * W2 * Math.cos(t * W2 + P2), NEIGUNG) * 180 / Math.PI;
  function gedreht(p, m, grad, dy) {
    const a = grad * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), x = p[0] - m[0], y = p[1] - m[1];
    return [m[0] + x * c - y * s, m[1] + x * s + y * c + dy];
  }
  const f1 = n => n.toFixed(1);
  function wiegen(ms) {
    const t = ms / 1000;
    const punkte = GLIEDER.map((g, i) => {
      const tg = t - g.abstand / TEMPO;
      const dy = spur(tg) * g.mass, grad = neigung(tg) * g.mass;
      glieder[i].setAttribute('transform', `translate(0 ${dy.toFixed(2)}) rotate(${grad.toFixed(2)} ${g.dreh[0]} ${g.dreh[1]})`);
      return g.hand
        ? { hand: gedreht(g.hand, g.dreh, grad, dy) }
        : { ruecken: gedreht(g.ruecken, g.dreh, grad, dy), hals: gedreht(g.hals, g.dreh, grad, dy) };
    });
    // Hand → Ruecken r1, Hals r1 → Ruecken r2, … → Ruecken Rudolph; jedes Stueck haengt leicht durch.
    let d = '', von = punkte[4].hand;
    for (let i = 3; i >= 0; i--) {
      const bis = punkte[i].ruecken;
      d += `M${f1(von[0])} ${f1(von[1])} Q${f1((von[0] + bis[0]) / 2)} ${f1((von[1] + bis[1]) / 2 + 3)} ${f1(bis[0])} ${f1(bis[1])}`;
      von = punkte[i].hals;
    }
    zuegel.setAttribute('d', d);
  }

  // ─── Der Schlitten ───
  // Hoehe und Tempo werden je Flug gewuerfelt, die naechste Bahn ist nie
  // dieselbe wie die letzte.
  let letzter = -1, flugUhren = [];
  function fliegen() {
    if (ende) return;
    if (!darf()) { spaeter(fliegen, 2000); return; }
    let i;
    do { i = Math.floor(Math.random() * FLUEGE.length); } while (i === letzter);
    letzter = i;
    const [flug, grund] = FLUEGE[i];
    const zeit = grund * (.8 + Math.random() * .45);
    // Steigfluege rechnen in vh vom oberen Rand, die anderen von einer gewuerfelten Hoehe aus.
    schlitten.style.setProperty('--hoehe', flug.startsWith('steig') ? '0%' : Math.round(16 + Math.random() * 40) + '%');
    schlitten.style.setProperty('--flugzeit', zeit.toFixed(1) + 's');
    schlitten.className = 'ef-schlitten ef-flug-' + flug;
    spruchWaehlen();
    fliegt = true;
    starten();
    flugUhren = [];
    if (!flug.startsWith('lugen')) {
      // Rudolph niest einmal irgendwo in der Mitte des Flugs (jeden zweiten Flug).
      if (Math.random() < .5) flugUhren.push(spaeter(() => kurz('ef-niest', 1600), zeit * 1000 * (.3 + Math.random() * .35)));
      // Ein bis drei Geschenke am Fallschirm, zwischen 15 und 80 % der Strecke.
      const n = Math.max(1, Math.round((1 + Math.random() * 2) * F));
      for (let k = 0; k < n; k++) flugUhren.push(spaeter(abwerfen, zeit * 1000 * (.15 + Math.random() * .65)));
    }
  }
  // Nur das Ende der Bahn zaehlt – nicht Niesen, Wurf oder Blasen darin.
  hoeren(schlitten, 'animationend', e => {
    if (e.target !== schlitten || !fliegt) return;
    flugUhren.forEach(vergessen);
    schlitten.className = 'ef-schlitten';
    fliegt = false;
    spaeter(fliegen, (3000 + Math.random() * 4000) / F);
  });
  function kurz(klasse, ms) {
    schlitten.classList.add(klasse);
    spaeter(() => schlitten.classList.remove(klasse), ms);
  }
  // Die Sprechblase sagt jeden Flug etwas anderes.
  function spruchWaehlen() {
    const t = svg.querySelector('.ef-hoho text'), w = zufall(SPRUECHE);
    t.textContent = w;
    t.setAttribute('font-size', w.length <= 9 ? '16' : w.length <= 13 ? '13' : '11');
  }

  // ─── Geschenke ───
  // Ein Geschenk faellt aus dem Schlitten (Armschwung) und sinkt am Fallschirm
  // zu Boden; dort bleibt es kurz liegen – ein Klick laesst Konfetti platzen.
  function abwerfen() {
    if (!darf()) return;
    const r = schlitten.getBoundingClientRect(), w = wurzel.getBoundingClientRect();
    const x = r.left - w.left + r.width * .18, y = r.top - w.top + r.height * .45;
    if (!r.width || x < 30 || x > breite - 30 || y < 0 || y > hoehe - 120) return;      // noch oder schon ausserhalb
    kurz('ef-wirft', 800);
    const [farbe, band] = zufall(PAKET_FARBEN);
    const el = document.createElement('span');
    el.className = 'ef-fallschirm';
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
    const fall = Math.max(40, hoehe - 72 - y);
    el.style.setProperty('--fall', Math.round(fall) + 'px');
    el.style.setProperty('--fall-dauer', (fall / 75 + 1.5).toFixed(1) + 's');   // ~75 px/s, gemaechlich
    el.innerHTML = `<span class="ef-pendel"><svg viewBox="0 0 54 70" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g class="ef-haube"><path d="M3 30 C3 8 51 8 51 30 Z" fill="#e53935"/><path d="M13 30 C13 12 41 12 41 30 Z" fill="#fff" opacity=".85"/><path d="M22 30 C22 14 32 14 32 30 Z" fill="#e53935"/>
      <path d="M3 30 L22 50 M51 30 L32 50 M27 29 L27 50" stroke="#d8c3a4" stroke-width="1.2" fill="none"/></g>
      <g><rect x="17" y="49" width="20" height="18" rx="2" fill="${farbe}"/><path d="M27 49v18M17 58h20" stroke="${band}" stroke-width="3"/><path d="M22 49 q5 -8 5 0 q0 -8 5 0" fill="none" stroke="${band}" stroke-width="2"/></g>
    </svg><button type="button" class="ef-paket" tabindex="-1" aria-label="Geschenk öffnen"></button></span>`;
    geschenke.appendChild(el);
    const knopf = el.querySelector('.ef-paket');
    hoeren(el, 'animationend', e => {
      if (e.target !== el) return;
      el.classList.add('ef-gelandet');
      const liegen = () => { el.classList.add('ef-weg'); knopf.disabled = true; spaeter(() => el.remove(), 900); };
      spaeter(liegen, ende || !oben() ? 1500 : 9000);
    });
    hoeren(knopf, 'mousedown', e => e.preventDefault(), false);   // der Fokus bleibt, wo er war
    hoeren(knopf, 'click', () => {
      if (knopf.disabled) return;
      knopf.disabled = true;
      const p = el.getBoundingClientRect(), mitte = p.left - w.left + p.width / 2;
      konfettiRegen(mitte, p.top - w.top + p.height * .8);
      const g = document.createElement('i');
      g.className = 'ef-gruss' + (mitte < 90 ? ' ef-am-rand-links' : mitte > breite - 90 ? ' ef-am-rand-rechts' : '');
      g.textContent = 'Frohe Weihnachten!';
      el.appendChild(g);
    });
  }

  // ─── Los ───
  groesse();
  hoeren(window, 'resize', () => { groesse(); pruefen(); });
  hoeren(window, 'scroll', pruefen);
  hoeren(document, 'visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(bildId); bildId = 0; } else starten();
  });
  void wurzel.offsetWidth;                     // einmal rechnen, damit die Kugeln weich einblenden
  pruefen();
  spaeter(fliegen, 250);
  if (sekunden) spaeter(() => {
    ende = true;
    pruefen();
    // Alles ausgelaufen? Dann ganz wegraeumen.
    const nachsehen = () => {
      if (sicht <= 0 && !fliegt && !konfetti.length && !geschenke.childElementCount) stop();
      else spaeter(nachsehen, 1000);
    };
    spaeter(nachsehen, 1500);
  }, sekunden * 1000);

  return stop;
}
