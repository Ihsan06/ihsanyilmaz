"use client";
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic } from "lucide-react";
import { ABSCHNITTE, ABSTAND_MAX, BILDER, GRUENDE, flach, maxLaenge, stelleName, type Grund, type Stand, type Stelle } from "@/lib/gestaltung";
import { TEXTE, type Sprache } from "@/lib/texte";
import { Farbe, Regler, Schalter, Wahl } from "./bausteine";
import type { Ziel } from "./Gestalter";

// Reiter „Auswahl“: alles zu dem, was in der Vorschau angeklickt ist – ein
// Text, ein Bild oder ein ganzer Abschnitt mit der Liste seiner Texte.

const IN: Record<string, string[]> = {
  leistungen: ["leistungen", "geo", "hero"], demo: ["demo"], "ueber-mich": ["ueber"], instagram: ["instagram"], projekte: ["projekte"], kontakt: ["kontakt"], rahmen: ["nav", "fuss"],
};
// Nur fuer Vorlesehilfen oder zurzeit nirgends zu sehen – taucht in den Listen nicht auf.
const UNSICHTBAR = /^(hero\.(eyebrow|knopf)|leistungen\.titel|geo\.(punkte\.\d|aria)|ueber\.linkedinAria|instagram\.ansehen|kontakt\.karte|fuss\.text|aktion\.zu)$/;
const LAGEN = [["links", AlignLeft, "Linksbündig"], ["mitte", AlignCenter, "Mittig"], ["rechts", AlignRight, "Rechtsbündig"]] as const;

export default function Auswahl({ stand, aendern, wahl, waehlen, sprache, text, stelle, bildWaehlen, bildSetzen }: {
  stand: Stand; aendern: (fn: (s: Stand) => void, gruppe?: string) => void; wahl: Ziel | null; waehlen: (z: Ziel | null) => void; sprache: Sprache;
  text: (k: string, w: string) => void; stelle: (k: string, neu: Partial<Stelle>, gruppe?: string) => void; bildWaehlen: (slot: string) => void; bildSetzen: (slot: string, p?: string) => void;
}) {
  const basis = flach(TEXTE[sprache]), t = (k: string) => stand.texte?.[sprache]?.[k] ?? basis[k] ?? "";
  const feld = (k: string, reihen?: number) => {
    const lang = basis[k].length > 44, geaendert = stand.texte?.[sprache]?.[k] !== undefined, max = maxLaenge(flach(TEXTE.de)[k]);
    return (
      <label key={k} className="gst-block">{stelleName(k).name}
        <textarea className="gst-feld" rows={reihen ?? (lang ? 4 : 1)} value={t(k)} maxLength={max} onChange={e => text(k, e.target.value)} />
        <small>{t(k).length} Zeichen{geaendert && <button type="button" onClick={e => { e.preventDefault(); text(k, basis[k]); }}>Wie gebaut</button>}</small>
      </label>
    );
  };
  const liste = (id: string) => {
    const alle = Object.keys(basis).filter(k => IN[id].includes(k.split(".")[0]) && !UNSICHTBAR.test(k));
    const gruppen = [...new Set(alle.map(k => stelleName(k).gruppe))];
    return gruppen.map(g => (
      <details key={g} className="gst-gruppe" open={gruppen.length === 1}>
        <summary>{g}</summary>
        <ul className="gst-texte">{alle.filter(k => stelleName(k).gruppe === g).map(k => <li key={k}><button type="button" className={stand.stellen?.[k]?.aus ? "weg" : ""} onClick={() => waehlen({ art: "text", k })}><span>{stelleName(k).name}</span>{t(k)}</button></li>)}</ul>
      </details>
    ));
  };

  if (!wahl) return (
    <>
      <p className="gst-hinweis">In der Vorschau etwas anklicken. Doppelklick auf einen Text ändert ihn direkt dort. Oder hier einen Bereich wählen:</p>
      <div className="gst-kacheln">{ABSCHNITTE.filter(a => !stand.abschnitte?.aus?.includes(a.id)).map(a => <button key={a.id} type="button" onClick={() => waehlen({ art: "abschnitt", k: a.id })}>{a.titel}</button>)}</div>
      <h3 className="gst-titel">Menü und Fußzeile</h3>
      {liste("rahmen")}
    </>
  );

  // ─── Bild ───
  if (wahl.art === "bild") {
    const b = BILDER.find(x => x.slot === wahl.k), eigen = wahl.k === "aktion" ? stand.aktion?.bild : stand.bilder?.[wahl.k];
    return (
      <>
        <Kopf ort={b?.ort || "Aktion"} name={b?.titel || "Bild"} zu={() => waehlen(null)} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={eigen || b?.bild} alt="" className={`gst-bildschau ${b && b.form < 1 ? "hoch" : ""}`} />
        <div className="gst-reihe">
          <button type="button" className="gst-knopf voll" onClick={() => bildWaehlen(wahl.k)}>Bild ändern</button>
          {eigen && <button type="button" className="gst-knopf" onClick={() => bildSetzen(wahl.k)}>{b ? "Wie gebaut" : "Entfernen"}</button>}
        </div>
      </>
    );
  }

  // ─── Abschnitt ───
  if (wahl.art === "abschnitt") {
    const a = ABSCHNITTE.find(x => x.id === wahl.k)!, g = stand.grund?.[a.id] || {};
    const grund = (neu: Partial<Grund>, gruppe: string) => aendern(s => {
      const alle = (s.grund ??= {}), z = { ...alle[a.id], ...neu };
      for (const k of Object.keys(z) as (keyof Grund)[]) if (z[k] === undefined) delete z[k];
      if (Object.keys(z).length) alle[a.id] = z; else delete alle[a.id];
    }, `grund:${a.id}:${gruppe}`);
    const foto = g.foto === "aus" ? "" : g.foto || a.foto || "", hex = g.farbe?.startsWith("#") ? g.farbe : "";
    return (
      <>
        <Kopf ort="Abschnitt" name={a.titel} zu={() => waehlen(null)} />
        {a.oben ? <p className="gst-hinweis">Hintergrund und Bewegung stehen unter „Design“ → „Startbereich“.</p> : <>
          <Regler titel="Abstand oben" wert={g.oben ?? a.rem! * 16} min={0} max={ABSTAND_MAX} schritt={4} anzeige={`${g.oben ?? a.rem! * 16} px`} abweichend={g.oben !== undefined} zurueck={() => grund({ oben: undefined }, "oben")} aendern={v => grund({ oben: v === a.rem! * 16 ? undefined : v }, "oben")} />
          <Regler titel="Abstand unten" wert={g.unten ?? a.rem! * 16} min={0} max={ABSTAND_MAX} schritt={4} anzeige={`${g.unten ?? a.rem! * 16} px`} abweichend={g.unten !== undefined} zurueck={() => grund({ unten: undefined }, "unten")} aendern={v => grund({ unten: v === a.rem! * 16 ? undefined : v }, "unten")} />
          <Wahl titel="Hintergrund" wert={hex ? "eigen" : g.farbe || "standard"} werte={[...GRUENDE, { wert: "eigen", name: "eigene Farbe" }]} abweichend={!!g.farbe} zurueck={() => grund({ farbe: undefined }, "farbe")} aendern={v => grund({ farbe: v === "standard" ? undefined : v === "eigen" ? "#12202C" : v }, "farbe")} />
          {hex && <Farbe titel="Eigene Farbe" wert={hex} abweichend zurueck={() => grund({ farbe: undefined }, "farbe")} aendern={v => grund({ farbe: v }, "farbe")} toene={["#0A0F14", "#12202C", "#0B1B29", "#1A1430", "#1D1A12", "#10201C"]} />}
          <div className="gst-zeile">
            <div className="gst-kopf"><span>Hintergrundfoto</span></div>
            <div className="gst-reihe">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {foto && <img src={foto} alt="" className="gst-daumen" />}
              <button type="button" className="gst-knopf" onClick={() => bildWaehlen("grund:" + a.id)}>{foto ? "Ändern" : "Foto wählen"}</button>
              {foto && <button type="button" className="gst-knopf" onClick={() => grund({ foto: a.foto ? "aus" : undefined, schleier: undefined, fokus: undefined }, "foto")}>Entfernen</button>}
              {a.foto && g.foto && <button type="button" className="gst-knopf" onClick={() => grund({ foto: undefined }, "foto")}>Wie gebaut</button>}
            </div>
          </div>
          {foto && <>
            <Regler titel="Abdunklung" wert={g.schleier ?? 86} min={20} max={95} schritt={1} anzeige={`${g.schleier ?? 86} %`} abweichend={g.schleier !== undefined} zurueck={() => grund({ schleier: undefined }, "schleier")} aendern={v => grund({ schleier: v }, "schleier")} />
            <Regler titel="Ausschnitt senkrecht" wert={g.fokus?.[1] ?? 50} min={0} max={100} anzeige={`${g.fokus?.[1] ?? 50} %`} abweichend={!!g.fokus} zurueck={() => grund({ fokus: undefined }, "fokus")} aendern={v => grund({ fokus: [g.fokus?.[0] ?? 50, v] }, "fokus")} />
            <Regler titel="Ausschnitt waagerecht" wert={g.fokus?.[0] ?? 50} min={0} max={100} anzeige={`${g.fokus?.[0] ?? 50} %`} abweichend={!!g.fokus} zurueck={() => grund({ fokus: undefined }, "fokus")} aendern={v => grund({ fokus: [v, g.fokus?.[1] ?? 50] }, "fokus")} />
          </>}
        </>}
        <h3 className="gst-titel">Texte</h3>
        {liste(a.id)}
      </>
    );
  }

  // ─── Text ───
  const k = wahl.k, n = stelleName(k), e = stand.stellen?.[k] || {}, karte = !(k in basis);
  const geo = /^geo\.beispiele\.\d+\.(frage|name|antwort)$/.test(k) ? k.replace(/\.\w+$/, "") : "";
  const grundPx = wahl.grundPx || 0;
  if (karte) return (
    <>
      <Kopf ort={n.gruppe} name="Karte" zu={() => waehlen(null)} />
      <div className="gst-zeile gst-kopf"><span>Sichtbar</span><Schalter an={!e.aus} titel="Sichtbar" aendern={an => stelle(k, { aus: an ? undefined : true })} /></div>
      <h3 className="gst-titel">Texte der Karte</h3>
      {Object.keys(basis).filter(x => x.startsWith(k + ".") && !/\.tech\.[3-9]$/.test(x)).map(x => feld(x))}
    </>
  );
  return (
    <>
      <Kopf ort={n.gruppe} name={geo ? "Beispiel" : n.name} zu={() => waehlen(null)} />
      {geo ? ["frage", "name", "antwort"].map(x => feld(`${geo}.${x}`)) : feld(k)}
      {!geo && <>
        <Regler titel="Größe" wert={e.groesse ?? 100} min={40} max={300} schritt={5} anzeige={grundPx ? `${Math.round(grundPx * (e.groesse ?? 100) / 100)} px` : `${e.groesse ?? 100} %`} abweichend={e.groesse !== undefined} zurueck={() => stelle(k, { groesse: undefined }, "groesse:" + k)} aendern={v => stelle(k, { groesse: v === 100 ? undefined : v }, "groesse:" + k)} />
        <Regler titel="Breite" wert={e.breite ?? 100} min={20} max={100} schritt={5} anzeige={e.breite ? `${e.breite} %` : "wie gebaut"} abweichend={e.breite !== undefined} zurueck={() => stelle(k, { breite: undefined }, "breite:" + k)} aendern={v => stelle(k, { breite: v === 100 ? undefined : v }, "breite:" + k)} />
        <div className="gst-zeile gst-werkzeug">
          <button type="button" aria-pressed={e.fett === true} onClick={() => stelle(k, { fett: e.fett === true ? undefined : true })} title="Fett" aria-label="Fett"><Bold size={16} /></button>
          <button type="button" aria-pressed={!!e.kursiv} onClick={() => stelle(k, { kursiv: e.kursiv ? undefined : true })} title="Kursiv" aria-label="Kursiv"><Italic size={16} /></button>
          <i />
          {LAGEN.map(([l, I, name]) => <button key={l} type="button" aria-pressed={e.lage === l} onClick={() => stelle(k, { lage: e.lage === l ? undefined : l })} title={name} aria-label={name}><I size={16} /></button>)}
          <i />
          <button type="button" aria-pressed={e.umbruch === false} onClick={() => stelle(k, { umbruch: e.umbruch === false ? undefined : false })} className="wort">Eine Zeile</button>
        </div>
        <Farbe titel="Farbe" wert={e.farbe ?? "#F2F5F7"} abweichend={!!e.farbe} zurueck={() => stelle(k, { farbe: undefined }, "farbe:" + k)} aendern={v => stelle(k, { farbe: v }, "farbe:" + k)} hinweis={e.farbe ? undefined : "Zurzeit die Farbe aus dem Design."} />
        <div className="gst-zeile gst-kopf"><span>Sichtbar</span><Schalter an={!e.aus} titel="Sichtbar" aendern={an => stelle(k, { aus: an ? undefined : true })} /></div>
      </>}
    </>
  );
}

function Kopf({ ort, name, zu }: { ort: string; name: string; zu: () => void }) {
  return <div className="gst-auswahlkopf"><div><small>{ort}</small><b>{name}</b></div><button type="button" className="gst-klein" onClick={zu} aria-label="Auswahl aufheben">✕</button></div>;
}
