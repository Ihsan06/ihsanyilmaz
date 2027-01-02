"use client";
import { ChevronDown, ChevronUp, Plus, SlidersHorizontal } from "lucide-react";
import { LINKS, MAX_EIGENE, abschnitteVon, linkSauber, reihenfolgeVon, type Eigener, type Stand } from "@/lib/gestaltung";
import { Schalter } from "./bausteine";
import type { Ziel } from "./Gestalter";

// Reiter „Aufbau“: Reihenfolge und Sichtbarkeit der Abschnitte, selbst gebaute
// Abschnitte, Profile. Wohin Knoepfe und Menuepunkte fuehren, steht bei der Auswahl.

export function verschieben(s: Stand, id: string, um: number) {
  const r = [...reihenfolgeVon(s)], aus = s.abschnitte?.aus || [];
  let i = r.indexOf(id), j = i + um;
  while (r[j] && aus.includes(r[j])) j += um;          // an Ausgeblendeten vorbei
  if (i < 0 || !r[j]) return;
  r.splice(i, 1); i = j; r.splice(i, 0, id);
  (s.abschnitte ??= {}).reihenfolge = r;
}

export default function Aufbau({ stand, aendern, waehlen, abschnittNeu }: {
  stand: Stand; aendern: (fn: (s: Stand) => void, gruppe?: string) => void; waehlen: (z: Ziel) => void; abschnittNeu: (e?: Eigener) => void;
}) {
  const aus = stand.abschnitte?.aus || [], ordnung = ["leistungen", ...reihenfolgeVon(stand)], alle = abschnitteVon(stand);

  return (
    <>
      <h3 className="gst-titel">Abschnitte</h3>
      <ul className="gst-abschnitte">
        {ordnung.map((id, i) => {
          const x = alle.find(y => y.id === id), weg = aus.includes(id);
          if (!x) return null;
          return (
            <li key={id} className={weg ? "weg" : ""}>
              <button type="button" className="gst-name" onClick={() => waehlen({ art: "abschnitt", k: id })} disabled={weg}>{x.titel}{x.eigen && <small>Eigener Abschnitt</small>}</button>
              {!x.oben && <>
                <button type="button" className="gst-klein" disabled={i <= 1 || weg} onClick={() => aendern(s => verschieben(s, id, -1))} aria-label={`${x.titel} nach oben`}><ChevronUp size={16} /></button>
                <button type="button" className="gst-klein" disabled={i === ordnung.length - 1 || weg} onClick={() => aendern(s => verschieben(s, id, 1))} aria-label={`${x.titel} nach unten`}><ChevronDown size={16} /></button>
              </>}
              <button type="button" className="gst-klein" disabled={weg} onClick={() => waehlen({ art: "abschnitt", k: id })} title="Hintergrund, Abstand und Texte" aria-label={`${x.titel} einstellen`}><SlidersHorizontal size={15} /></button>
              <Schalter an={!weg} gesperrt={!!x.fest} titel={`${x.titel} zeigen`} aendern={an => aendern(s => { const z = (s.abschnitte ??= {}); z.aus = an ? (z.aus || []).filter(y => y !== id) : [...(z.aus || []), id]; })} />
            </li>
          );
        })}
      </ul>

      {(stand.eigene?.length || 0) < MAX_EIGENE && <button type="button" className="gst-knopf" onClick={() => abschnittNeu()}><Plus size={15} /> Eigener Abschnitt</button>}
      {!!stand.geloescht?.length && <details className="gst-gruppe gst-abstand"><summary>Entfernt<small>{stand.geloescht.length}</small></summary>
        <ul className="gst-abschnitte">{stand.geloescht.map(e => <li key={e.id}><span className="gst-name">{e.name}</span><button type="button" className="gst-knopf" disabled={(stand.eigene?.length || 0) >= MAX_EIGENE} onClick={() => abschnittNeu(e)}>Zurückholen</button></li>)}</ul>
      </details>}

      <h3 className="gst-titel">Profile</h3>
      {LINKS.filter(l => l.profil).map(l => {
        const v = stand.links?.[l.id];
        return <label key={l.id} className="gst-block">{l.titel}<input className="gst-feld" defaultValue={v ?? l.standard} key={v ?? ""} onBlur={e => { const x = linkSauber(e.target.value); if (!x) { e.target.value = v ?? l.standard; return; } aendern(s => { const z = (s.links ??= {}); if (x === l.standard) delete z[l.id]; else z[l.id] = x; }); }} /></label>;
      })}
    </>
  );
}
