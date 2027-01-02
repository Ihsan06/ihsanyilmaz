"use client";
import { SCHRAUBEN, VORLAGEN, type Stand } from "@/lib/gestaltung";
import { vorlagenSchrauben } from "@/lib/gestaltungki";
import { SchraubenTeil } from "./bausteine";

// Reiter „Design“: Vorlagen und alle Einstellungen, die fuer die ganze Seite gelten.
const GRUPPEN = [...new Set(SCHRAUBEN.map(s => s.gruppe))];
const STANDARD = Object.fromEntries(SCHRAUBEN.map(s => [s.k, s.standard]));

export default function Design({ stand, aendern }: { stand: Stand; aendern: (fn: (s: Stand) => void, gruppe?: string) => void }) {
  const w = stand.werte || {}, vk = vorlagenSchrauben();
  const aktiv = VORLAGEN.find(v => vk.every(k => String(w[k] ?? "") === String(v.werte[k] ?? "")))?.id;
  return (
    <>
      <h3 className="gst-titel">Vorlagen</h3>
      <div className="gst-vorlagen">
        {VORLAGEN.map(v => {
          const f = (k: string) => String(v.werte[k] ?? STANDARD[k]);
          return (
            <button key={v.id} type="button" aria-pressed={aktiv === v.id} onClick={() => aendern(s => { const x = (s.werte ??= {}); for (const k of vk) delete x[k]; Object.assign(x, v.werte); })}>
              <span style={{ background: f("farbe.grund") }}><i style={{ background: f("farbe.karte") }} /><i style={{ background: f("farbe.knopf") }} /><i style={{ background: f("farbe.akzent") }} /></span>{v.name}
            </button>
          );
        })}
      </div>
      {GRUPPEN.map((gr, i) => {
        const teile = SCHRAUBEN.filter(s => s.gruppe === gr), n = teile.filter(s => w[s.k] !== undefined).length;
        return (
          <details key={gr} className="gst-gruppe" open={i === 0}>
            <summary>{gr}{n > 0 && <em>{n} geändert</em>}</summary>
            {teile.map(s => {
              const verdeckt = s.k === "start.hintergrund" && !!stand.grund?.leistungen?.foto;      // ein eigenes Foto liegt darueber
              return <SchraubenTeil key={s.k} s={verdeckt ? { ...s, hinweis: "Zurzeit liegt ein eigenes Foto darüber. Eine Auswahl hier nimmt es weg." } : s} wert={w[s.k]}
                aendern={v => aendern(z => { const x = (z.werte ??= {}); if (v === undefined) delete x[s.k]; else x[s.k] = v; if (verdeckt) delete z.grund!.leistungen; }, "wert:" + s.k)} />;
            })}
          </details>
        );
      })}
    </>
  );
}
