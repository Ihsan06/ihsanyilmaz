"use client";
import { useEffect, useRef, useState } from "react";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { fokusVon, type Geraet, type Grund, type Punkt } from "@/lib/gestaltung";
import { Zurueck } from "./bausteine";

// Welcher Teil eines Hintergrundfotos zu sehen ist – je Geraet. Gezeigt wird
// das ganze Foto: der Punkt ist die Stelle, die immer im Bild bleibt, der helle
// Rahmen das, was die Vorschau gerade zeigt. Ohne eigenen Wert gilt das
// naechstgroessere Geraet.

export const GERAETE = { rechner: { name: "Rechner", b: 1280, icon: Monitor }, tablet: { name: "Tablet", b: 820, icon: Tablet }, handy: { name: "Handy", b: 390, icon: Smartphone } };
const FELD = { rechner: "fokus", tablet: "fokusTablet", handy: "fokusHandy" } as const;
const ALLE = Object.keys(GERAETE) as Geraet[];
const klemm = (n: number) => Math.min(100, Math.max(0, Math.round(n)));

export default function Ausschnitt({ foto, grund, geraet, setGeraet, flaeche, setzen }: {
  foto: string; grund: Grund; geraet: Geraet; setGeraet: (g: Geraet) => void;
  flaeche: () => { b: number; h: number } | null;              // so gross ist der Hintergrund in der Vorschau
  setzen: (feld: "fokus" | "fokusTablet" | "fokusHandy", p: Punkt | undefined) => void;
}) {
  const [bild, setBild] = useState<{ b: number; h: number } | null>(null), [sicht, setSicht] = useState<{ b: number; h: number } | null>(null);
  const kasten = useRef<HTMLDivElement>(null);
  const feld = FELD[geraet], eigen = grund[feld], [x, y] = fokusVon(grund, geraet);
  const von = ALLE.slice(0, ALLE.indexOf(geraet)).findLast(g => grund[FELD[g]]);
  const stand = eigen ? "Eigener" : von ? `Wie am ${GERAETE[von].name}` : "Mittig";

  // Die Vorschau aendert ihre Groesse mit Geraet, Fenster und Inhalt.
  useEffect(() => {
    const messen = () => setSicht(alt => { const neu = flaeche(); return alt?.b === neu?.b && alt?.h === neu?.h ? alt : neu; });
    messen();
    const i = setInterval(messen, 400);
    return () => clearInterval(i);
  }, [flaeche]);

  const rahmen = bild && sicht && sicht.b && sicht.h ? (() => {
    const m = Math.max(sicht.b / bild.b, sicht.h / bild.h), b = sicht.b / m / bild.b * 100, h = sicht.h / m / bild.h * 100;
    return { left: `${(100 - b) * x / 100}%`, top: `${(100 - h) * y / 100}%`, width: `${b}%`, height: `${h}%` };
  })() : null;
  const hin = (e: React.PointerEvent) => { const r = kasten.current!.getBoundingClientRect(); setzen(feld, [klemm((e.clientX - r.left) / r.width * 100), klemm((e.clientY - r.top) / r.height * 100)]); };
  const taste = (e: React.KeyboardEvent) => {
    const um = ({ ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] } as Record<string, number[]>)[e.key];
    if (um) { e.preventDefault(); setzen(feld, [klemm(x + um[0]), klemm(y + um[1])]); }
  };

  return (
    <div className="gst-zeile">
      <div className="gst-kopf"><span>Ausschnitt</span><em>{stand}</em><Zurueck an={!!eigen} tun={() => setzen(feld, undefined)} titel={geraet === "rechner" ? "Mittig" : "Wie am größeren Gerät"} /></div>
      <div className="gst-wahl" role="radiogroup" aria-label="Gerät für den Ausschnitt">
        {ALLE.map(g => { const { icon: I, name } = GERAETE[g]; return <button key={g} type="button" role="radio" aria-checked={geraet === g} onClick={() => setGeraet(g)}><I size={14} />{name}{grund[FELD[g]] && <i className="gst-punkt" title="Eigener Ausschnitt" />}</button>; })}
      </div>
      <div ref={kasten} className="gst-ausschnitt" tabIndex={0} role="group" aria-label={`Ausschnitt am ${GERAETE[geraet].name}: ${x} % von links, ${y} % von oben. Pfeiltasten verschieben ihn.`}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); hin(e); }} onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) hin(e); }} onKeyDown={taste}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={foto} alt="" draggable={false} onLoad={e => setBild({ b: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} />
        {rahmen && <span className="rahmen" style={rahmen} />}
        <i style={{ left: `${x}%`, top: `${y}%` }} />
      </div>
      <p className="gst-hinweis">Auf die Stelle klicken, die zu sehen sein soll. Der helle Rahmen zeigt, was übrig bleibt.</p>
    </div>
  );
}
