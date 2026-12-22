"use client";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { useSprache } from "@/lib/sprache";

// GEO als eigener Abschnitt: Text links, die KI-Antwort rechts. Der
// Hintergrund ist ruhig (Raster, das zum Horizont verlaeuft, zwei langsam
// treibende Lichtflaechen). Die Bewegung steckt in der Antwort selbst: sie
// schreibt sich Zeichen fuer Zeichen, wie bei ChatGPT.

function bewegungReduziert() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Schreibt einen Text Zeichen fuer Zeichen und bleibt am Ende stehen.
// Bei "weniger Bewegung" steht er sofort.
const TEMPO_FRAGE = 30, TEMPO_ANTWORT = 14, START = 400, HALTEN = 3500;
const extra = (z: string) => (z === "." ? 260 : z === "," ? 120 : 0);

function useTippen(voll: string, aktiv: boolean, tempo: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!aktiv) { setN(0); return; }
    if (bewegungReduziert()) { setN(voll.length); return; }
    let i = 0; let t: ReturnType<typeof setTimeout>;
    const schritt = () => {
      i++; setN(i);
      if (i < voll.length) t = setTimeout(schritt, tempo + extra(voll[i - 1]));
    };
    t = setTimeout(schritt, START);
    return () => clearTimeout(t);
  }, [voll, aktiv, tempo]);
  return { text: voll.slice(0, n), fertig: n >= voll.length };
}

type Beispiel = { frage: string; name: string; antwort: string; quellen: string[] };

const tippDauer = (text: string, tempo: number) =>
  START + [...text].reduce((summe, z) => summe + tempo + extra(z), 0);

// Wie lange ein Beispiel steht: Frage tippen, Antwort tippen, kurz stehen lassen.
export function geoDauer(b: Beispiel) {
  return tippDauer(b.frage, TEMPO_FRAGE) + tippDauer(b.name + b.antwort, TEMPO_ANTWORT) + HALTEN;
}

// Die KI-Antwort: mehrere Beispiele aus verschiedenen Branchen. Welches gerade
// laeuft, steuert der Slider (Hero.tsx) ueber "beispiel".
export function GeoAnsicht({ beispiel = 0, aktiv = true }: { beispiel?: number; aktiv?: boolean }) {
  const { t, sprache } = useSprache();
  const g = t.geo;
  const b = g.beispiele[beispiel % g.beispiele.length];
  return (
    <div className="mock-karte" aria-label={g.aria}>
      <div className="mock-kopf">
        <Sparkles size={14} /> <span data-t="geo.kopf">{g.kopf}</span>
        <span className="mock-zaehler" aria-hidden="true">
          {g.beispiele.map((_, n) => <i key={n} className={n === beispiel ? "aktiv" : ""} />)}
        </span>
      </div>
      {/* Alle Beispiele unsichtbar uebereinander: die Karte ist so hoch wie das
          laengste, damit beim Wechsel nichts springt. */}
      <div className="geo-stapel">
        {g.beispiele.map((x, n) => (
          <div key={n} className="geo-platzhalter" aria-hidden="true">
            <p className="mock-suche">{x.frage}</p>
            <div className="mock-geo"><p><b>{x.name}</b>{x.antwort}</p>
              <div className="mock-quellen sichtbar">{x.quellen.map(q => <span key={q}>{q}</span>)}</div>
            </div>
          </div>
        ))}
        <div><GeoBeispiel key={`${sprache}-${beispiel}-${aktiv}`} b={b} n={beispiel % g.beispiele.length} aktiv={aktiv} /></div>
      </div>
    </div>
  );
}

function GeoBeispiel({ b, n, aktiv }: { b: Beispiel; n: number; aktiv: boolean }) {
  // Die Frage erst, die Antwort danach.
  const frage = useTippen(b.frage, aktiv, TEMPO_FRAGE);
  const antwort = useTippen(b.name + b.antwort, aktiv && frage.fertig, TEMPO_ANTWORT);
  return (
    <>
      {/* data-g: getippter Text – im Gestalter waehlbar, bearbeitet wird rechts */}
      <p className="mock-suche" data-g={`geo.beispiele.${n}.frage`}>
        {frage.text}{!frage.fertig && <span className="mock-cursor" aria-hidden="true" />}
      </p>
      <div className="mock-geo" style={{ minHeight: "5.5rem" }}>
        <p aria-live="off" data-g={`geo.beispiele.${n}.antwort`}>
          {antwort.text.length <= b.name.length
            ? <b>{antwort.text}</b>
            : <><b>{b.name}</b>{antwort.text.slice(b.name.length)}</>}
          {frage.fertig && !antwort.fertig && <span className="mock-cursor" aria-hidden="true" />}
        </p>
        <div className={`mock-quellen ${antwort.fertig ? "sichtbar" : ""}`}>
          {b.quellen.map((q, i) => <span key={i} data-t={`geo.beispiele.${n}.quellen.${i}`}>{q}</span>)}
        </div>
      </div>
    </>
  );
}
