"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import type { Schraube } from "@/lib/gestaltung";

// Kleine Bedienteile des Gestalters: Regler, Farbe, Auswahl, Schalter, Fenster.

export function Zurueck({ an, tun, titel = "Wie gebaut" }: { an: boolean; tun: () => void; titel?: string }) {
  return <button type="button" className="gst-rueck" onClick={tun} disabled={!an} title={titel} aria-label={titel}><RotateCcw size={13} /></button>;
}

export function Regler({ titel, wert, min, max, schritt = 1, anzeige, aendern, zurueck, abweichend, hinweis }: {
  titel: string; wert: number; min: number; max: number; schritt?: number; anzeige: string; aendern: (v: number) => void; zurueck: () => void; abweichend: boolean; hinweis?: string;
}) {
  const setzen = (v: number) => aendern(Math.min(max, Math.max(min, v)));
  return (
    <div className="gst-zeile">
      <div className="gst-kopf"><span>{titel}</span><b>{anzeige}</b><Zurueck an={abweichend} tun={zurueck} /></div>
      <div className="gst-regler">
        <button type="button" onClick={() => setzen(wert - schritt)} aria-label={`${titel} kleiner`}>−</button>
        <input type="range" min={min} max={max} step={schritt} value={wert} aria-label={titel} onChange={e => setzen(Number(e.target.value))} />
        <button type="button" onClick={() => setzen(wert + schritt)} aria-label={`${titel} größer`}>+</button>
      </div>
      {hinweis && <p className="gst-hinweis">{hinweis}</p>}
    </div>
  );
}

const TOENE = ["#4DA3E0", "#1B6FA8", "#3CC4B6", "#3DD68C", "#F0A94B", "#FF7A59", "#E879A6", "#A58FF0", "#F2F5F7", "#B4BFC9"];
export function Farbe({ titel, wert, standard, aendern, zurueck, abweichend, hinweis, toene = TOENE }: {
  titel: string; wert: string; standard?: string; aendern: (v: string) => void; zurueck: () => void; abweichend: boolean; hinweis?: string; toene?: string[] | null;
}) {
  return (
    <div className="gst-zeile">
      <div className="gst-kopf"><span>{titel}</span><Zurueck an={abweichend} tun={zurueck} /></div>
      <div className="gst-farbe">
        <input type="color" value={wert} onChange={e => aendern(e.target.value.toUpperCase())} aria-label={titel} />
        <input key={wert} type="text" defaultValue={wert} maxLength={7} spellCheck={false} aria-label={`${titel} als Farbcode`}
          onBlur={e => { const v = e.target.value.trim(); if (/^#?[0-9a-f]{6}$/i.test(v)) aendern(("#" + v.replace("#", "")).toUpperCase()); else e.target.value = wert; }} />
        {toene && <div className="gst-toene">{[...new Set([standard, ...toene].filter((x): x is string => !!x))].slice(0, 9).map(t => <button key={t} type="button" style={{ background: t }} aria-label={t} aria-pressed={wert === t} onClick={() => aendern(t)} />)}</div>}
      </div>
      {hinweis && <p className="gst-hinweis">{hinweis}</p>}
    </div>
  );
}

export function Wahl({ titel, wert, werte, aendern, zurueck, abweichend, hinweis }: {
  titel: string; wert: string; werte: { wert: string; name: string }[]; aendern: (v: string) => void; zurueck?: () => void; abweichend?: boolean; hinweis?: string;
}) {
  const knoepfe = werte.length <= 4 && werte.every(w => w.name.length <= 22);
  return (
    <div className="gst-zeile">
      <div className="gst-kopf"><span>{titel}</span>{zurueck && <Zurueck an={!!abweichend} tun={zurueck} />}</div>
      {knoepfe
        ? <div className="gst-wahl" role="radiogroup" aria-label={titel}>{werte.map(w => <button key={w.wert} type="button" role="radio" aria-checked={wert === w.wert} onClick={() => aendern(w.wert)}>{w.name}</button>)}</div>
        : <select className="gst-feld" value={wert} onChange={e => aendern(e.target.value)} aria-label={titel}>{werte.map(w => <option key={w.wert} value={w.wert}>{w.name}</option>)}</select>}
      {hinweis && <p className="gst-hinweis">{hinweis}</p>}
    </div>
  );
}

export function Schalter({ an, aendern, titel, gesperrt }: { an: boolean; aendern: (an: boolean) => void; titel: string; gesperrt?: boolean }) {
  return <button type="button" role="switch" aria-checked={an} aria-label={titel} disabled={gesperrt} className="gst-schalter" onClick={() => aendern(!an)}><i /></button>;
}

// Eine Stellschraube aus dem Verzeichnis – je nach Art das passende Teil.
export function SchraubenTeil({ s, wert, aendern }: { s: Schraube; wert: string | number | undefined; aendern: (v: string | number | undefined) => void }) {
  const v = wert ?? s.standard, gemeinsam = { titel: s.titel, hinweis: s.hinweis || undefined, abweichend: wert !== undefined, zurueck: () => aendern(undefined) };
  const setzen = (x: string | number) => aendern(String(x) === String(s.standard) ? undefined : x);
  if (s.art === "farbe") return <Farbe {...gemeinsam} wert={String(v)} standard={String(s.standard)} aendern={setzen} toene={/akzent|knopf/.test(s.k) ? undefined : null} />;
  if (s.art === "wahl") return <Wahl {...gemeinsam} wert={String(v)} werte={s.werte!} aendern={setzen} />;
  return <Regler {...gemeinsam} wert={Number(v)} min={s.min!} max={s.max!} schritt={s.schritt} aendern={setzen}
    anzeige={s.art === "prozent" ? `${Math.round(s.px! * Number(v) / 100 * 10) / 10} px`.replace(".", ",") : `${v}${s.einheit ? " " + s.einheit : ""}`} />;
}

export function Fenster({ titel, zu, children, breit }: { titel: string; zu: () => void; children: ReactNode; breit?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className={`gst-fenster ${breit ? "breit" : ""}`} aria-label={titel} onCancel={e => { e.preventDefault(); zu(); }} onMouseDown={e => { if (e.target === e.currentTarget) zu(); }}>
      <div className="gst-fenster-kopf"><h2>{titel}</h2><button type="button" onClick={zu} aria-label="Schließen">✕</button></div>
      <div className="gst-fenster-inhalt">{children}</div>
    </dialog>
  );
}
