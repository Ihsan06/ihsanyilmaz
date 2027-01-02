"use client";
import { useCallback } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Trash2 } from "lucide-react";
import { ABSTAND_MAX, BILDER, GRUENDE, LINKS, SCHRAUBEN, UNSICHTBAR, abschnitteVon, bausteinFinden, datenFehler, datenVon, flach, istDaten, linkZiel, maxLaenge, mitMarken, stelleName, type Eigener, type Geraet, type Grund, type Stand, type Stelle } from "@/lib/gestaltung";
import type { Baustein } from "@/lib/bausteine";
import { TEXTE, type Sprache } from "@/lib/texte";
import Ausschnitt from "./Ausschnitt";
import { Farbe, Regler, Schalter, SchraubenTeil, Wahl } from "./bausteine";
import Baukasten, { Textfeld, Zielfeld, type Zielwahl } from "./Baukasten";
import type { Ziel } from "./Gestalter";

// Reiter „Auswahl“: alles zu dem, was in der Vorschau angeklickt ist – ein
// Text, ein Bild, ein Abschnitt mit der Liste seiner Texte – oder, bei selbst
// gebauten Abschnitten, der Baukasten.

const IN: Record<string, string[]> = {
  leistungen: ["leistungen", "geo", "hero"], demo: ["demo"], "ueber-mich": ["ueber"], instagram: ["instagram"], projekte: ["projekte"], kontakt: ["kontakt", "daten"], rahmen: ["nav", "fuss", "daten"],
};
const DATEN = Object.keys(flach(TEXTE.de)).filter(istDaten), SCHLEIER = SCHRAUBEN.find(s => s.k === "start.schleier")!;
const linkVon = (k: string) => LINKS.find(l => (l.stelle || l.id) === k);
const OHNE_FOKUS = { fokus: undefined, fokusTablet: undefined, fokusHandy: undefined };
const LAGEN = [["links", AlignLeft, "Linksbündig"], ["mitte", AlignCenter, "Mittig"], ["rechts", AlignRight, "Rechtsbündig"]] as const;

export default function Auswahl({ stand, aendern, wahl, waehlen, sprache, text, stelle, bildWaehlen, bildSetzen, baustein, setBaustein, abschnittWeg, ziele, geraet, setGeraet, flaeche }: {
  stand: Stand; aendern: (fn: (s: Stand) => void, gruppe?: string) => void; wahl: Ziel | null; waehlen: (z: Ziel | null) => void; sprache: Sprache;
  text: (k: string, w: string) => void; stelle: (k: string, neu: Partial<Stelle>, gruppe?: string) => void; bildWaehlen: (slot: string) => void; bildSetzen: (slot: string, p?: string) => void;
  baustein: string; setBaustein: (id: string) => void; abschnittWeg: (id: string) => void; ziele: Zielwahl[];
  geraet: Geraet; setGeraet: (g: Geraet) => void; flaeche: (id: string) => { b: number; h: number } | null;
}) {
  const basis = flach(TEXTE[sprache]), eigen = (k: string) => stand.texte?.[istDaten(k) ? "de" : sprache]?.[k], t = (k: string) => eigen(k) ?? basis[k] ?? "";
  const feld = (k: string, reihen?: number) => {
    const lang = basis[k].length > 44, geaendert = eigen(k) !== undefined, max = maxLaenge(flach(TEXTE.de)[k], k);
    if (mitMarken(k)) return (
      <div key={k}>
        <Textfeld name={stelleName(k).name} wert={t(k)} setzen={w => text(k, w)} max={max} reihen={reihen ?? 4} ziele={ziele} />
        {geaendert && <button type="button" className="gst-wiegebaut" onClick={() => text(k, basis[k])}>Wie gebaut</button>}
      </div>
    );
    return (
      <label key={k} className="gst-block">{stelleName(k).name}
        <textarea className="gst-feld" rows={reihen ?? (lang ? 4 : 1)} value={t(k)} maxLength={max} onChange={e => text(k, e.target.value)} />
        <small>{istDaten(k) ? <span className="gst-fehler">{datenFehler(k, t(k))}</span> : `${t(k).length} Zeichen`}{geaendert && <button type="button" onClick={e => { e.preventDefault(); text(k, basis[k]); }}>Wie gebaut</button>}</small>
      </label>
    );
  };
  const liste = (id: string) => {
    const alle = Object.keys(basis).filter(k => IN[id].includes(k.split(".")[0]) && !UNSICHTBAR.test(k));
    const gruppen = [...new Set(alle.map(k => stelleName(k).gruppe))];
    return gruppen.map(g => (
      <details key={g} className="gst-gruppe" open={gruppen.length === 1 || (id === "kontakt" && g === gruppen[0])}>
        <summary>{g}</summary>
        <ul className="gst-texte">{alle.filter(k => stelleName(k).gruppe === g).map(k => <li key={k}><button type="button" className={stand.stellen?.[k]?.aus ? "weg" : ""} onClick={() => waehlen({ art: "text", k })}><span>{stelleName(k).name}{stand.links?.[linkVon(k)?.id ?? ""] && <em>Link geändert</em>}</span>{t(k)}</button></li>)}</ul>
      </details>
    ));
  };

  // Ein Baustein gehoert zu seinem Abschnitt – gezeigt wird der, mit dem Baustein aufgeklappt.
  const fund = wahl?.art === "baustein" ? bausteinFinden(stand, wahl.k) : null, id = fund?.art === "abschnitt" ? fund.id : wahl?.art === "abschnitt" ? wahl.k : "";
  const a = abschnitteVon(stand).find(x => x.id === id), wo = useCallback(() => flaeche(id), [flaeche, id]);

  if (!wahl || (!a && (wahl.art === "abschnitt" || wahl.art === "baustein"))) return (
    <>
      <p className="gst-hinweis">In der Vorschau etwas anklicken. Doppelklick auf einen Text ändert ihn direkt dort. Oder hier einen Bereich wählen:</p>
      <div className="gst-kacheln">{abschnitteVon(stand).filter(a => !stand.abschnitte?.aus?.includes(a.id)).map(a => <button key={a.id} type="button" onClick={() => waehlen({ art: "abschnitt", k: a.id })}>{a.titel}</button>)}</div>
      <h3 className="gst-titel">Menü und Fußzeile</h3>
      {liste("rahmen")}
    </>
  );

  // ─── Bild ───
  if (wahl.art === "bild") {
    const b = BILDER.find(x => x.slot === wahl.k), eigen = stand.bilder?.[wahl.k];
    return (
      <>
        <Kopf ort={b?.ort || ""} name={b?.titel || "Bild"} zu={() => waehlen(null)} />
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
  if (a) {
    const g = stand.grund?.[a.id] || {}, e = stand.eigene?.find(x => x.id === a.id);
    const inhalt = (fn: (e: Eigener) => void, gruppe?: string) => aendern(s => { const x = s.eigene?.find(y => y.id === a.id); if (x) fn(x); }, gruppe);
    const schluessel = (b: Baustein, feld: "x" | "ende") => `b.${b.id}${feld === "ende" ? ".ende" : ""}`;
    const grund = (neu: Partial<Grund>, gruppe: string) => aendern(s => {
      const alle = (s.grund ??= {}), z = { ...alle[a.id], ...neu };
      for (const k of Object.keys(z) as (keyof Grund)[]) if (z[k] === undefined) delete z[k];
      if (Object.keys(z).length) alle[a.id] = z; else delete alle[a.id];
    }, `grund:${a.id}:${gruppe}`);
    const foto = g.foto === "aus" ? "" : g.foto || a.foto || "", hex = g.farbe?.startsWith("#") ? g.farbe : "";
    return (
      <>
        <Kopf ort={e ? "Eigener Abschnitt" : "Abschnitt"} name={a.titel} zu={() => waehlen(null)} />
        {e && <>
          <Baukasten liste={e.bausteine} aendern={(fn, gruppe) => inhalt(x => fn(x.bausteine), gruppe)} offen={baustein} oeffnen={setBaustein} ziele={ziele}
            wort={(b, feld) => (sprache === "de" ? b[feld] : stand.texte?.[sprache]?.[schluessel(b, feld)]) || ""} setWort={(b, feld, w) => text(schluessel(b, feld), w)} />
          <h3 className="gst-titel">Abschnitt</h3>
          <label className="gst-block">Name<input className="gst-feld" value={e.name} maxLength={40} onChange={x => inhalt(z => { z.name = x.target.value; }, "name:" + a.id)} /><small>Nur hier zu sehen.</small></label>
          <Wahl titel="Breite" wert={e.breite || "normal"} werte={[{ wert: "schmal", name: "Schmal" }, { wert: "normal", name: "Normal" }, { wert: "breit", name: "Breit" }]} aendern={b => inhalt(x => { if (b === "normal") delete x.breite; else x.breite = b as Eigener["breite"]; })} />
        </>}
        {!a.oben && <>
          <Regler titel="Abstand oben" wert={g.oben ?? a.rem! * 16} min={0} max={ABSTAND_MAX} schritt={4} anzeige={`${g.oben ?? a.rem! * 16} px`} abweichend={g.oben !== undefined} zurueck={() => grund({ oben: undefined }, "oben")} aendern={v => grund({ oben: v === a.rem! * 16 ? undefined : v }, "oben")} />
          <Regler titel="Abstand unten" wert={g.unten ?? a.rem! * 16} min={0} max={ABSTAND_MAX} schritt={4} anzeige={`${g.unten ?? a.rem! * 16} px`} abweichend={g.unten !== undefined} zurueck={() => grund({ unten: undefined }, "unten")} aendern={v => grund({ unten: v === a.rem! * 16 ? undefined : v }, "unten")} />
          <Wahl titel="Hintergrund" wert={hex ? "eigen" : g.farbe || "standard"} werte={[...GRUENDE, { wert: "eigen", name: "eigene Farbe" }]} abweichend={!!g.farbe} zurueck={() => grund({ farbe: undefined }, "farbe")} aendern={v => grund({ farbe: v === "standard" ? undefined : v === "eigen" ? "#12202C" : v }, "farbe")} />
          {hex && <Farbe titel="Eigene Farbe" wert={hex} abweichend zurueck={() => grund({ farbe: undefined }, "farbe")} aendern={v => grund({ farbe: v }, "farbe")} toene={["#0A0F14", "#12202C", "#0B1B29", "#1A1430", "#1D1A12", "#10201C"]} />}
        </>}
        <div className="gst-zeile">
          <div className="gst-kopf"><span>Hintergrundfoto</span></div>
          <div className="gst-reihe">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {foto && <img src={foto} alt="" className="gst-daumen" />}
            <button type="button" className="gst-knopf" onClick={() => bildWaehlen("grund:" + a.id)}>{foto ? "Ändern" : "Foto wählen"}</button>
            {foto && <button type="button" className="gst-knopf" onClick={() => grund({ foto: a.foto ? "aus" : undefined, schleier: undefined, ...OHNE_FOKUS }, "foto")}>Entfernen</button>}
            {a.foto && g.foto && <button type="button" className="gst-knopf" onClick={() => grund({ foto: undefined, ...OHNE_FOKUS }, "foto")}>Wie gebaut</button>}
          </div>
        </div>
        {foto && <Ausschnitt key={foto} foto={foto} grund={g} geraet={geraet} setGeraet={setGeraet} flaeche={wo} setzen={(f, p) => grund({ [f]: p }, p ? f : f + " weg")} />}
        {a.oben && <>
          <SchraubenTeil s={SCHLEIER} wert={stand.werte?.[SCHLEIER.k]} aendern={v => aendern(s => { const w = (s.werte ??= {}); if (v === undefined) delete w[SCHLEIER.k]; else w[SCHLEIER.k] = v; }, "wert:" + SCHLEIER.k)} />
          <p className="gst-hinweis">{foto ? "Ohne Foto zeigt sich wieder der Hintergrund aus „Design“." : "Wellen, Netz oder ruhige Fläche stehen unter „Design“."}</p>
        </>}
        {foto && !a.oben && <Regler titel="Abdunklung" wert={g.schleier ?? 86} min={20} max={95} schritt={1} anzeige={`${g.schleier ?? 86} %`} abweichend={g.schleier !== undefined} zurueck={() => grund({ schleier: undefined }, "schleier")} aendern={v => grund({ schleier: v }, "schleier")} />}
        {e ? <button type="button" className="gst-knopf" onClick={() => abschnittWeg(a.id)}><Trash2 size={14} /> Abschnitt entfernen</button> : <><h3 className="gst-titel">Texte</h3>{liste(a.id)}</>}
      </>
    );
  }

  // ─── Text ───
  const k = wahl.k, n = stelleName(k), e = stand.stellen?.[k] || {}, karte = !(k in basis);
  const geo = /^geo\.beispiele\.\d+\.(frage|name|antwort)$/.test(k) ? k.replace(/\.\w+$/, "") : "";
  const daten = istDaten(k), nurWort = !!geo || k === "daten.karte" || /platz$/i.test(k);      // Beispiele in Feldern und Getipptes haben keine eigene Darstellung
  const l = linkVon(k), adresse = l && (stand.links?.[l.id] ?? linkZiel(l.id, undefined, datenVon(TEXTE.de, stand)));
  const linkSetzen = (z: string | undefined, tippt?: boolean) => aendern(s => { const x = (s.links ??= {}); if (!z || z === l!.standard) delete x[l!.id]; else x[l!.id] = z; }, tippt ? "link:" + l!.id : undefined);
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
      {geo ? ["frage", "name", "antwort"].map(x => feld(`${geo}.${x}`)) : daten ? DATEN.map(x => feld(x)) : feld(k)}
      {daten && <>
        <p className="gst-hinweis">Den Punkt auf der Karte zeigt Google Maps nach einem Rechtsklick auf den Ort, oberste Zeile.</p>
        <p className="gst-hinweis">Gilt in allen Sprachen. Impressum und Datenschutz ändern sich nicht mit, sie stehen unter „Seiten“. Anfragen aus dem Formular gehen weiter an das bisherige Postfach.</p>
      </>}
      {l && <div className="gst-zeile">
        <Zielfeld name="Link führt zu" wert={adresse!} setzen={linkSetzen} ziele={ziele} />
        {stand.links?.[l.id] !== undefined && <button type="button" className="gst-wiegebaut" onClick={() => linkSetzen(undefined)}>Wie gebaut</button>}
        {l.profil && <p className="gst-hinweis">Gilt überall, wo dieser Link steht.</p>}
      </div>}
      {!nurWort && <>
        {daten && <h3 className="gst-titel">Darstellung: {n.name}</h3>}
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
