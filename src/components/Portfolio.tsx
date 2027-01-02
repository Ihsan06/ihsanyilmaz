"use client";
import { useRef } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useLink, useSichtbar, useSprache } from "@/lib/sprache";
import Satz from "./Satz";
import Wellen, { TEMPO } from "./Wellen";

// Projekte als eine Zeile zum Wischen/Scrollen: Kacheln rasten ein, die
// Pfeile schieben um eine Kachel weiter. Tag und Status je Projekt stehen
// hier, die Texte in lib/texte.ts (gleiche Reihenfolge).
const META: { tag: "web" | "automatisierung"; status: "online" | "inArbeit" }[] = [
  { tag: "web", status: "online" },            // Autohaus
  { tag: "web", status: "inArbeit" },          // Café
  { tag: "web", status: "inArbeit" },          // Planungsbuero
  { tag: "automatisierung", status: "online" },// Instagram
  { tag: "web", status: "inArbeit" },          // Mietwagen
];

export default function Portfolio() {
  const { t, stand } = useSprache();
  const p = t.projekte;
  const sichtbar = useSichtbar(), link = useLink();
  const leiste = useRef<HTMLDivElement>(null);

  const schieben = (richtung: 1 | -1) => {
    const el = leiste.current; if (!el) return;
    const kachel = el.querySelector<HTMLElement>(".projekt-kachel");
    el.scrollBy({ left: richtung * ((kachel?.offsetWidth ?? 300) + 16), behavior: "smooth" });
  };

  if (!sichtbar("projekte")) return null;

  return (
    <section id="projekte" className="relative overflow-hidden surface-tief py-16">
      <div className="abschnitt-wellen" aria-hidden="true"><Wellen abschnitt tempo={(TEMPO[stand.werte?.["start.tempo"] ?? "normal"] ?? 1) * 0.7} /></div>
      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8">
        <h2 className="display-h text-3xl md:text-4xl text-[var(--fg)] mb-8" data-t="projekte.titel">{p.titel}</h2>

        <div ref={leiste} className="projekt-leiste">
          {p.eintraege.map((e, i) => (
            <div key={i} className="projekt-kachel card group flex flex-col overflow-hidden" data-t={`projekte.eintraege.${i}`}>
              <div className="h-1" style={{ background: "linear-gradient(90deg, var(--accent), var(--accent-2))" }} />
              <div className="flex flex-col flex-1 p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="chip px-2 py-0.5 text-[0.7rem] font-medium" style={{ color: "var(--accent)", background: "var(--accent-soft)" }} data-t={`projekte.tags.${META[i]?.tag ?? "web"}`}>{p.tags[META[i]?.tag ?? "web"]}</span>
                  <span className="chip px-2 py-0.5 text-[0.7rem] font-medium" data-t={`projekte.status.${META[i]?.status ?? "inArbeit"}`}>{p.status[META[i]?.status ?? "inArbeit"]}</span>
                </div>
                <h3 className="display-h text-base font-semibold text-[var(--fg)] mb-2" data-t={`projekte.eintraege.${i}.titel`}>{e.titel}</h3>
                <Satz className="text-[var(--fg-muted)] text-[0.82rem] leading-relaxed flex-1 mb-3" k={`projekte.eintraege.${i}.text`} text={e.text} />
                <div className="flex flex-wrap gap-1">
                  {e.tech.slice(0, 3).map((x, n) => <span key={n} data-t={`projekte.eintraege.${i}.tech.${n}`} className="chip px-2 py-0.5 text-[0.68rem] font-medium">{x}</span>)}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Unten: Anfrage-Link links, Pfeile in derselben Zeile mittig */}
        <div className="relative mt-6 flex items-center justify-between gap-4">
          <a {...link("projekte.anfragen")} className="inline-flex items-center gap-2 font-medium transition-colors hover:opacity-80" style={{ color: "var(--accent)" }}>
            <span data-t="projekte.anfragen">{p.anfragen}</span> <ArrowRight size={16} />
          </a>
          <div className="flex gap-2 md:absolute md:left-1/2 md:-translate-x-1/2 md:top-1/2 md:-translate-y-1/2">
            <button type="button" className="slider-pfeil" aria-label="Zurück" onClick={() => schieben(-1)}><ChevronLeft size={18} /></button>
            <button type="button" className="slider-pfeil" aria-label="Weiter" onClick={() => schieben(1)}><ChevronRight size={18} /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
