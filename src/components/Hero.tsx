"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { GeoAnsicht, geoDauer } from "./Geo";
import { LeistungZeile, ANZAHL_ANSICHTEN } from "./Leistungen";
import Wellen from "./Wellen";
import { useSprache } from "@/lib/sprache";

// Der Einstieg als Slider ueber vier Kapitel: die drei Leistungen und zum
// Schluss GEO, jeweils mit Bild. Smart Websites steht vorn, weil es das
// Kerngeschaeft ist; GEO ist der Ausblick. Alle Folien liegen uebereinander in derselben
// Rasterzelle – so bestimmt die hoechste die Hoehe und nichts springt beim
// Wechsel. Bei GEO laufen mehrere KI-Antworten nacheinander (jede so lange,
// wie sie zum Tippen braucht); bei den Leistungen wechselt alle 6 Sekunden
// die Ansicht. Nach dem letzten Schritt folgt das naechste Kapitel. Haelt beim
// Drueberfahren ueber das Bild an und laeuft danach mit der Restzeit weiter.
// Pfeile oben mittig, die Kapitelreiter unten mittig.

const ANSICHT_DAUER = 6000;   // im Gestalter unter „Startbereich“ einstellbar
const TEMPO: Record<string, number> = { still: 0, ruhig: 0.5, normal: 1, lebhaft: 1.9 };

export default function Hero() {
  const { t, sprache, stand, halten } = useSprache();
  const w = stand.werte || {};
  const [aktiv, setAktiv] = useState(0);
  const [bild, setBild] = useState(0);
  const [pause, setPause] = useState(false);

  const titel = [
    ...t.leistungen.eintraege.map(l => l.eyebrow),
    "GEO",
  ];
  const anzahl = titel.length;
  const GEO = anzahl - 1;   // GEO ist das letzte Kapitel
  // Anzahl Schritte je Kapitel: Leistungen je Ansicht einer, GEO je Beispiel einer.
  const SCHRITTE = [...ANZAHL_ANSICHTEN, t.geo.beispiele.length];
  const schritte = SCHRITTE[aktiv];
  const steht = halten || w["start.wechsel"] === "aus";
  const dauer = aktiv === GEO ? geoDauer(t.geo.beispiele[bild % t.geo.beispiele.length]) : Number(w["start.wechsel"]) * 1000 || ANSICHT_DAUER;

  // Restzeit des laufenden Schritts: beim Anhalten gemerkt, beim neuen Schritt verworfen.
  const rest = useRef<number | null>(null);
  useEffect(() => { rest.current = null; }, [aktiv, bild, sprache]);

  useEffect(() => {
    if (pause || steht) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const laenge = rest.current ?? dauer;
    const start = Date.now();
    const z = setTimeout(() => {
      if (bild + 1 < schritte) setBild(bild + 1);
      else { setAktiv((aktiv + 1) % anzahl); setBild(0); }
    }, laenge);
    return () => { clearTimeout(z); rest.current = Math.max(0, laenge - (Date.now() - start)); };
  }, [aktiv, bild, pause, steht, anzahl, dauer, schritte, sprache]);

  const geheZu = (k: number) => { setAktiv((k + anzahl) % anzahl); setBild(0); };
  // Fortschrittsbalken fuellt pro Schritt den passenden Teil des Kapitels.
  const von = bild / SCHRITTE[aktiv], bis = (bild + 1) / SCHRITTE[aktiv];

  const folien = [
    ...t.leistungen.eintraege.map((l, i) => <LeistungZeile key={i} i={i} bild={aktiv === i ? bild : 0} onBild={setBild} />),
    <div key="geo" className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
      <div className="lg:col-span-5">
        <div className="flex items-center gap-3 mb-4">
          <span className="icon-tile w-10 h-10"><Sparkles size={18} /></span>
          <span className="eyebrow" data-t="geo.eyebrow">{t.geo.eyebrow}</span>
        </div>
        <h1 className="display-h slider-titel text-[var(--fg)] mb-4" data-t="geo.titel">{t.geo.titel}</h1>
        <p className="text-[var(--fg-muted)] leading-relaxed" data-t="hero.unter">{t.hero.unter}</p>
      </div>
      <div className="lg:col-span-7"><GeoAnsicht beispiel={aktiv === GEO ? bild : 0} aktiv={aktiv === GEO} /></div>
    </div>,
  ];

  return (
    <section
      id="leistungen"
      className="hero-bg surface-alt relative min-h-screen flex flex-col justify-center overflow-hidden pt-28 pb-12"
    >
      <div className="hero-photo" aria-hidden="true"><Wellen tempo={TEMPO[w["start.tempo"] ?? "normal"] ?? 1} aus={(w["start.hintergrund"] ?? "wellen") !== "wellen"} /></div>
      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 w-full">
        <div className="flex items-center justify-center gap-3 mb-8">
          <button type="button" className="slider-pfeil" aria-label="Zurück"
                  onClick={() => geheZu(aktiv - 1)}><ChevronLeft size={18} /></button>
          <button type="button" className="slider-pfeil" aria-label="Weiter"
                  onClick={() => geheZu(aktiv + 1)}><ChevronRight size={18} /></button>
        </div>

        {/* Folien uebereinander */}
        <div className="slider-buehne" onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)}>
          {folien.map((f, i) => (
            <div key={i} className={`slider-folie ${aktiv === i ? "aktiv" : ""}`} aria-hidden={aktiv !== i}>
              {f}
            </div>
          ))}
        </div>

        {/* Kapitelreiter unten, mittig */}
        <div className="slider-reiter" role="tablist" aria-label={t.leistungen.titel}>
          {titel.map((name, i) => (
            <button key={i} type="button" role="tab" aria-selected={aktiv === i} data-kapitel={i}
                    className={aktiv === i ? "aktiv" : ""} onClick={() => geheZu(i)}>
              {name}
              <span className="slider-reiter-balken" aria-hidden="true">
                {aktiv === i && <i key={`${aktiv}-${bild}-${sprache}`} style={{ animationDuration: `${dauer}ms`, animationPlayState: pause || steht ? "paused" : "running", ["--von" as string]: von, ["--bis" as string]: bis }} />}
              </span>
            </button>
          ))}
        </div>

      </div>
    </section>
  );
}
