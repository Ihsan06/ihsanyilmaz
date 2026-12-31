"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { useSprache } from "@/lib/sprache";
import { heuteBerlin } from "@/lib/oeffentlich";
import { aktionStil, aktionZeit, leisteTeile, type Anlass, type Effekt } from "@/lib/aktionen";
import { bausteineHtml, ohneMarken, textHtml, zaehlerStarten } from "@/lib/bausteine";

// Eine Aktion auf der Startseite: Fenster, Leiste oder nur der Effekt. Alles
// daran kommt aus dem Adminbereich (Website → Aktionen).

const MERKER = "aiy-aktion-zu";
const EFFEKTE: Record<Exclude<Effekt, "">, () => Promise<{ start: (o: { staerke: number; dauer: number; ebene: number }) => () => void }>> = {
  feuerwerk: () => import("@/effekte/feuerwerk.js"), schnee: () => import("@/effekte/schnee.js"),
  ostern: () => import("@/effekte/ostern.js"), weinfest: () => import("@/effekte/weinfest.js"),
};

export default function AktionFenster({ anlass }: { anlass: string }) {
  const { t, sprache, stand, halten, effekt } = useSprache();
  const a = stand.aktionen?.[anlass as Anlass];
  const [offen, setOffen] = useState(halten);
  const kasten = useRef<HTMLDivElement>(null);

  const jahre = a ? aktionZeit(a, heuteBerlin()).jahre : 0;
  const kennung = a ? [anlass, a.art, a.von, a.bis, jahre, ...a.bausteine.map(b => b.x || b.bild || "")].join("|").slice(0, 600) : "";
  // „html“ als festes Objekt: React setzt es sonst bei jedem Zeichnen neu, und der Countdown faengt von vorn an.
  const { html, name } = useMemo(() => {
    if (!a) return { html: { __html: "" }, name: "" };
    const texte = sprache === "de" ? {} : stand.texte?.[sprache] || {}, o = { sprache, texte, jahre, entwurf: halten };
    const teile = leisteTeile(a), wort = (b?: { id: string; x?: string }) => (b ? texte["b." + b.id] ?? b.x ?? "" : "");
    if (a.art === "fenster") return { html: { __html: bausteineHtml(a.bausteine, o) }, name: ohneMarken(wort(teile.titel)) };
    const satz = [teile.titel && `<b data-b="${teile.titel.id}">${textHtml(wort(teile.titel))}</b>`, teile.text && `<span data-b="${teile.text.id}">${textHtml(wort(teile.text))}</span>`].filter(Boolean).join(" ");
    return { html: { __html: `<p>${satz}</p>${bausteineHtml([teile.zaehler, teile.knopf].filter(b => !!b).map(b => ({ ...b, sp: undefined })), o)}` }, name: ohneMarken(wort(teile.titel)) };
  }, [a, sprache, stand.texte, jahre, halten]);

  // Zeigen – das Fenster erst, wenn die Seite steht.
  const wann = a?.haeufigkeit, art = a?.art;
  useEffect(() => {
    if (halten || !art || art === "effekt") return;
    try { if ((wann === "einmal" ? localStorage : wann === "besuch" ? sessionStorage : null)?.getItem(MERKER) === kennung) return; } catch {}
    const z = setTimeout(() => { setOffen(true); if (wann === "besuch") try { sessionStorage.setItem(MERKER, kennung); } catch {} }, art === "fenster" ? 900 : 300);
    return () => clearTimeout(z);
  }, [halten, art, wann, kennung]);

  const zeigt = (halten || offen) && !!a && a.art !== "effekt";
  useEffect(() => (zeigt && kasten.current ? zaehlerStarten(kasten.current) : undefined), [zeigt, html]);
  useEffect(() => { if (zeigt && art === "fenster" && !halten) kasten.current?.focus({ preventScroll: true }); }, [zeigt, art, halten]);
  const schliessen = () => {
    if (halten) return;                                   // in der Vorschau bleibt es offen
    setOffen(false);
    if (wann === "einmal") try { localStorage.setItem(MERKER, kennung); } catch {}
  };
  const zu = useRef(schliessen);
  useEffect(() => { zu.current = schliessen; });
  useEffect(() => {
    if (!zeigt || art !== "fenster" || halten) return;
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") zu.current(); };
    document.addEventListener("keydown", taste);
    return () => document.removeEventListener("keydown", taste);
  }, [zeigt, art, halten]);

  // Der Effekt laeuft vor dem Fenster und faengt keine Klicks darauf ab.
  const wirkung = a?.effekt, staerke = a?.staerke ?? 100, dauer = a?.dauer ?? 0;
  useEffect(() => {
    if (!wirkung || !effekt) return;
    let stop: (() => void) | undefined, weg = false;
    const z = setTimeout(() => EFFEKTE[wirkung]().then(m => { if (!weg) stop = m.start({ staerke: staerke / 100, dauer, ebene: 95 }); }).catch(() => {}), halten ? 250 : 600);
    return () => { weg = true; clearTimeout(z); stop?.(); };
  }, [wirkung, staerke, dauer, effekt, halten]);

  if (!zeigt || !a) return null;
  const klick = (e: React.MouseEvent) => { if ((e.target as Element).closest("a")) schliessen(); };
  if (a.art === "leiste") {
    return (
      <div className="aktion-leiste" role="region" aria-label={name} style={aktionStil(a)} data-anlass={anlass}>
        <div ref={kasten} onClick={klick} dangerouslySetInnerHTML={html} />
        <button type="button" onClick={schliessen} aria-label={t.aktion.zu}><X size={18} /></button>
      </div>
    );
  }
  return (
    <div className="aktion-schleier" data-anlass={anlass} onClick={e => { if (e.target === e.currentTarget) schliessen(); }}>
      <div className="aktion-fenster" role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} style={aktionStil(a)}>
        <button type="button" className="aktion-zu" onClick={schliessen} aria-label={t.aktion.zu}><X size={18} /></button>
        <div className="aktion-inhalt" ref={kasten} onClick={klick} dangerouslySetInnerHTML={html} />
      </div>
    </div>
  );
}
