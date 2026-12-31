"use client";
import { useMemo, useState } from "react";
import { AKTION_ARTEN, ANLAESSE, BREITEN, EFFEKTE, GRUND_ARTEN, HAEUFIGKEIT, TOENE, aktionHolen, aktionLaeuft, aktionVorlage, aktionZeit, aktionenHeute, type Aktion, type Anlass, type Effekt } from "@/lib/aktionen";
import { heuteBerlin, type Stand } from "@/lib/gestaltung";
import type { Sprache } from "@/lib/texte";
import type { Baustein } from "@/lib/bausteine";
import { Farbe, Regler, Schalter, Wahl } from "./bausteine";
import Baukasten, { type Zielwahl } from "./Baukasten";
import BildWahl from "./BildWahl";
import { gleich } from "./zustand";

// Bereich „Aktionen“: je Anlass ein Fenster, eine Leiste oder nur ein Effekt auf
// der Startseite. Unberuehrte Anlaesse zeigen ihre Vorlage; gespeichert wird
// erst, was man aendert oder einschaltet.

const tag = (t: string) => t.split("-").reverse().join(".").replace(/\.(\d{4})$/, (_m, j) => (j === heuteBerlin().slice(0, 4) ? "." : "." + j));

export default function Aktionen({ stand, aendern, sprache, text, anlass, setAnlass, offen, oeffnen, effekt, setEffekt, ziele }: {
  stand: Stand; aendern: (fn: (s: Stand) => void, gruppe?: string) => void; sprache: Sprache; text: (k: string, w: string) => void;
  anlass: Anlass; setAnlass: (a: Anlass) => void; offen: string; oeffnen: (id: string) => void; effekt: boolean; setEffekt: (an: boolean) => void; ziele: Zielwahl[];
}) {
  const [bild, setBild] = useState(false);
  const heute = heuteBerlin(), alle = stand.aktionen || {}, vorne = aktionenHeute(stand.aktionen, heute)[0];
  const vorlage = useMemo(() => aktionVorlage(anlass, heute), [anlass, heute]);
  const a = alle[anlass] || vorlage.aktion, texte = alle[anlass] ? stand.texte : vorlage.texte;
  const setz = (neu: Partial<Aktion>, gruppe?: string, id = anlass) => aendern(s => { Object.assign(aktionHolen(s, id, heute), neu); }, gruppe && `aktion:${id}:${gruppe}`);

  const lage = (id: Anlass) => {
    const x = alle[id];
    if (!x?.an) return "Aus";
    if (aktionLaeuft(x, heute)) return id === vorne ? "Läuft" : `Wartet, bis ${ANLAESSE.find(y => y.id === vorne)?.name} vorbei ist`;
    const z = aktionZeit(x, heute);
    return z.von > heute ? `Ab ${tag(z.von)}` : "Vorbei";
  };
  const wort = (b: Baustein, feld: "x" | "ende") => (sprache === "de" ? b[feld] : texte?.[sprache]?.[`b.${b.id}${feld === "ende" ? ".ende" : ""}`]) || "";

  return (
    <>
      <ul className="gst-abschnitte gst-anlaesse">
        {ANLAESSE.map(x => (
          <li key={x.id} className={x.id === anlass ? "gewaehlt" : ""}>
            <button type="button" className="gst-name" aria-pressed={x.id === anlass} onClick={() => { setAnlass(x.id); oeffnen(""); }}>{x.name}<small className={lage(x.id) === "Läuft" ? "gut" : ""}>{lage(x.id)}</small></button>
            <Schalter an={!!alle[x.id]?.an} titel={`${x.name} einschalten`} aendern={an => { setAnlass(x.id); setz({ an }, undefined, x.id); }} />
          </li>
        ))}
      </ul>

      <details className="gst-gruppe" open><summary>Zeitraum</summary>
        <div className="gst-zwei">
          <label className="gst-block">Von<input type="date" className="gst-feld" value={a.von} onChange={e => setz({ von: e.target.value })} /></label>
          <label className="gst-block">Bis<input type="date" className="gst-feld" value={a.bis} onChange={e => setz({ bis: e.target.value })} /></label>
        </div>
        {a.von && a.bis && a.von > a.bis && <p className="gst-fehler">„Von“ liegt nach „Bis“.</p>}
        {lage(anlass) === "Vorbei" && vorlage.aktion.bis > heute && <button type="button" className="gst-knopf" onClick={() => setz({ von: vorlage.aktion.von, bis: vorlage.aktion.bis })}>Nächster Zeitraum: {tag(vorlage.aktion.von)} bis {tag(vorlage.aktion.bis)}</button>}
        {a.bis && <label className="gst-haken"><input type="checkbox" checked={a.jaehrlich} onChange={e => setz({ jaehrlich: e.target.checked })} /> Jedes Jahr wiederholen</label>}
        {!a.von && !a.bis && <p className="gst-hinweis">Ohne Datum läuft die Aktion, solange sie eingeschaltet ist.</p>}
      </details>

      <details className="gst-gruppe" open><summary>Darstellung</summary>
        <Wahl titel="Art" wert={a.art} werte={AKTION_ARTEN} aendern={v => setz({ art: v as Aktion["art"] })} />
        {a.art !== "effekt" && <Wahl titel="Zeigen" wert={a.haeufigkeit} werte={HAEUFIGKEIT} aendern={v => setz({ haeufigkeit: v as Aktion["haeufigkeit"] })} />}
        <Wahl titel="Effekt" wert={a.effekt} werte={EFFEKTE} aendern={v => setz({ effekt: v as Effekt })} />
        {a.effekt && <>
          <Regler titel="Menge" wert={a.staerke} min={50} max={200} schritt={10} anzeige={`${a.staerke} %`} abweichend={a.staerke !== 100} zurueck={() => setz({ staerke: 100 })} aendern={v => setz({ staerke: v }, "staerke")} />
          <Regler titel="Dauer" wert={a.dauer} min={0} max={120} schritt={5} anzeige={a.dauer ? `${a.dauer} s` : "ohne Ende"} abweichend={!!a.dauer} zurueck={() => setz({ dauer: 0 })} aendern={v => setz({ dauer: v }, "dauer")} />
          <label className="gst-haken"><input type="checkbox" checked={effekt} onChange={e => setEffekt(e.target.checked)} /> Effekt in der Vorschau zeigen</label>
        </>}
      </details>

      {a.art !== "effekt" && <>
        <details className="gst-gruppe" open><summary>Inhalt</summary>
          {a.art === "leiste" && <p className="gst-hinweis">Die Leiste zeigt Überschrift, Text, Countdown und Knopf, je einen.</p>}
          <Baukasten liste={a.bausteine} aendern={(fn, gruppe) => aendern(s => fn(aktionHolen(s, anlass, heute).bausteine), gruppe)} offen={offen} oeffnen={oeffnen} ziele={ziele}
            wort={wort} setWort={(b, feld, w) => text(`b.${b.id}${feld === "ende" ? ".ende" : ""}`, w)} />
        </details>
        <details className="gst-gruppe"><summary>Farben</summary>
          {a.art === "fenster" && <Wahl titel="Breite" wert={a.breite} werte={BREITEN} aendern={v => setz({ breite: v as Aktion["breite"] })} />}
          <Wahl titel="Hintergrund" wert={a.grund} werte={GRUND_ARTEN} aendern={v => setz({ grund: v as Aktion["grund"] })} />
          {(a.grund === "farbe" || a.grund === "verlauf") && <Farbe titel={a.grund === "verlauf" ? "Farbe oben" : "Farbe"} wert={a.f1} abweichend={a.f1 !== vorlage.aktion.f1} zurueck={() => setz({ f1: vorlage.aktion.f1 })} aendern={v => setz({ f1: v }, "f1")} toene={["#0B1B33", "#0E3B2E", "#3B0F2B", "#1D2A35", "#FFF6DD", "#F4F1EA"]} />}
          {a.grund === "verlauf" && <Farbe titel="Farbe unten" wert={a.f2} abweichend={a.f2 !== vorlage.aktion.f2} zurueck={() => setz({ f2: vorlage.aktion.f2 })} aendern={v => setz({ f2: v }, "f2")} toene={["#1D1240", "#0A1F2B", "#1C1230", "#0E151C", "#DDF1E2", "#E6DDF4"]} />}
          {a.grund === "bild" && <>
            <div className="gst-reihe">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {a.bild && <img src={a.bild} alt="" className="gst-daumen" />}
              <button type="button" className="gst-knopf" onClick={() => setBild(true)}>{a.bild ? "Foto ändern" : "Foto wählen"}</button>
            </div>
            <Regler titel="Abdunklung" wert={a.schleier} min={0} max={90} anzeige={`${a.schleier} %`} abweichend={a.schleier !== 55} zurueck={() => setz({ schleier: 55 })} aendern={v => setz({ schleier: v }, "schleier")} />
          </>}
          <Wahl titel="Schrift" wert={a.ton} werte={TOENE} aendern={v => setz({ ton: v as Aktion["ton"] })} />
          <Farbe titel="Akzent" wert={a.akzent || "#4DA3E0"} abweichend={a.akzent !== vorlage.aktion.akzent} zurueck={() => setz({ akzent: vorlage.aktion.akzent })} aendern={v => setz({ akzent: v }, "akzent")} toene={["#F2C14E", "#E2B857", "#E3B65B", "#B4436A", "#4DA3E0", "#3CC4B6"]} hinweis="Für Knopf, Links und die kleine Zeile." />
        </details>
      </>}

      {alle[anlass] && !gleich({ ...a, an: false }, vorlage.aktion) && <button type="button" className="gst-knopf gst-abstand" onClick={() => {
        aendern(s => { const an = !!s.aktionen?.[anlass]?.an; delete s.aktionen![anlass]; if (an) aktionHolen(s, anlass, heute).an = true; }); oeffnen("");
      }}>Zurück zur Vorlage</button>}

      {bild && <BildWahl titel="Hintergrundfoto" formate form={4 / 5} zu={() => setBild(false)} fertig={p => { setz({ bild: p }); setBild(false); }} />}
    </>
  );
}
