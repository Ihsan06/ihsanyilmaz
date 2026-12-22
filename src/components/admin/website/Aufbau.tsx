"use client";
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import { ABSCHNITTE, AKTION_ARTEN, AKTION_STANDARD, LINKS, aktionLaeuft, flach, heuteBerlin, linkSauber, type Aktion, type Stand } from "@/lib/gestaltung";
import { TEXTE, type Sprache } from "@/lib/texte";
import { Schalter, Wahl } from "./bausteine";
import type { Ziel } from "./Gestalter";
import type { Seite } from "./Seiten";

// Reiter „Aufbau“: Reihenfolge und Sichtbarkeit der Abschnitte, die Aktion, Links.
const BEWEGLICH = ABSCHNITTE.filter(a => !a.oben).map(a => a.id);
const reihe = (s: Stand) => s.abschnitte?.reihenfolge || BEWEGLICH;

export function verschieben(s: Stand, id: string, um: number) {
  const r = [...reihe(s)], aus = s.abschnitte?.aus || [];
  let i = r.indexOf(id), j = i + um;
  while (r[j] && aus.includes(r[j])) j += um;          // an Ausgeblendeten vorbei
  if (i < 0 || !r[j]) return;
  r.splice(i, 1); i = j; r.splice(i, 0, id);
  (s.abschnitte ??= {}).reihenfolge = r;
}

export default function Aufbau({ stand, aendern, sprache, text, waehlen, aktionZeigen, setAktionZeigen, bildWaehlen, bildSetzen, seiten }: {
  stand: Stand; aendern: (fn: (s: Stand) => void, gruppe?: string) => void; sprache: Sprache; text: (k: string, w: string) => void; waehlen: (z: Ziel) => void;
  aktionZeigen: boolean; setAktionZeigen: (an: boolean) => void; bildWaehlen: (slot: string) => void; bildSetzen: (slot: string, p?: string) => void; seiten: Seite[];
}) {
  const aus = stand.abschnitte?.aus || [], ordnung = ["leistungen", ...reihe(stand)];
  const a: Aktion = { ...AKTION_STANDARD, ...stand.aktion };
  const akt = (neu: Partial<Aktion>, gruppe?: string) => { aendern(s => { s.aktion = { ...AKTION_STANDARD, ...s.aktion, ...neu }; }, gruppe); setAktionZeigen(true); };
  const basis = flach(TEXTE[sprache]), t = (k: string) => stand.texte?.[sprache]?.[k] ?? basis[k];
  const heute = heuteBerlin(), laeuft = aktionLaeuft(a, heute);
  const ziele = [{ wert: "#kontakt", name: "Kontaktformular" }, { wert: "#demo", name: "Demo Zugang" }, ...seiten.filter(s => s.sichtbar).map(s => ({ wert: "/website/" + s.slug, name: s.titel }))];
  const eigen = !ziele.some(z => z.wert === a.ziel);

  return (
    <>
      <h3 className="gst-titel">Abschnitte</h3>
      <ul className="gst-abschnitte">
        {ordnung.map((id, i) => {
          const x = ABSCHNITTE.find(y => y.id === id)!, weg = aus.includes(id);
          return (
            <li key={id} className={weg ? "weg" : ""}>
              <button type="button" className="gst-name" onClick={() => waehlen({ art: "abschnitt", k: id })} disabled={weg}>{x.titel}</button>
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

      <h3 className="gst-titel">Aktion <Schalter an={a.an} titel="Aktion einschalten" aendern={an => { akt({ an }); setAktionZeigen(an); }} /></h3>
      <p className="gst-hinweis">{!a.an ? "Ein Hinweis auf der Startseite, zum Beispiel für ein Angebot. Zurzeit aus." : laeuft ? "Läuft nach dem Speichern." : a.von > heute ? `Startet am ${a.von.split("-").reverse().join(".")}.` : "Der Zeitraum ist vorbei."}</p>
      {a.an && (
        <div className="gst-kasten">
          <label className="gst-haken"><input type="checkbox" checked={aktionZeigen} onChange={e => setAktionZeigen(e.target.checked)} /> In der Vorschau zeigen</label>
          <Wahl titel="Darstellung" wert={a.art} werte={AKTION_ARTEN} aendern={v => akt({ art: v as Aktion["art"] })} />
          <label className="gst-block">Überschrift<input className="gst-feld" value={t("aktion.titel")} maxLength={140} onChange={e => { text("aktion.titel", e.target.value); setAktionZeigen(true); }} /></label>
          <label className="gst-block">Text<textarea className="gst-feld" rows={3} value={t("aktion.text")} maxLength={300} onChange={e => { text("aktion.text", e.target.value); setAktionZeigen(true); }} /></label>
          <label className="gst-block">Knopf<input className="gst-feld" value={t("aktion.knopf")} maxLength={60} onChange={e => text("aktion.knopf", e.target.value)} /></label>
          <label className="gst-block">Knopf führt zu
            <select className="gst-feld" value={eigen ? "eigen" : a.ziel} onChange={e => akt({ ziel: e.target.value === "eigen" ? "https://" : e.target.value })}>{ziele.map(z => <option key={z.wert} value={z.wert}>{z.name}</option>)}<option value="eigen">Eigene Adresse</option></select>
          </label>
          {eigen && <input className="gst-feld" value={a.ziel} placeholder="https://" aria-label="Adresse" onChange={e => akt({ ziel: e.target.value }, "aktion.ziel")} />}
          {eigen && !linkSauber(a.ziel) && <p className="gst-fehler">Die Adresse ist noch nicht vollständig.</p>}
          <div className="gst-zwei">
            <label className="gst-block">Von<input type="date" className="gst-feld" value={a.von} max={a.bis || undefined} onChange={e => akt({ von: e.target.value })} /></label>
            <label className="gst-block">Bis<input type="date" className="gst-feld" value={a.bis} min={a.von || undefined} onChange={e => akt({ bis: e.target.value })} /></label>
          </div>
          {a.art === "fenster" && <div className="gst-reihe">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {a.bild && <img src={a.bild} alt="" className="gst-daumen" />}
            <button type="button" className="gst-knopf" onClick={() => bildWaehlen("aktion")}>{a.bild ? "Bild ändern" : "Bild hinzufügen"}</button>
            {a.bild && <button type="button" className="gst-knopf" onClick={() => bildSetzen("aktion")}>Entfernen</button>}
          </div>}
        </div>
      )}

      <h3 className="gst-titel">Links</h3>
      {LINKS.map(l => {
        const v = stand.links?.[l.id];
        return <label key={l.id} className="gst-block">{l.titel}<input className="gst-feld" defaultValue={v ?? l.standard} key={v ?? ""} onBlur={e => { const x = linkSauber(e.target.value); if (!x) { e.target.value = v ?? l.standard; return; } aendern(s => { const z = (s.links ??= {}); if (x === l.standard) delete z[l.id]; else z[l.id] = x; }); }} /></label>;
      })}
    </>
  );
}
