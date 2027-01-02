"use client";
import { useEffect, useRef, useState } from "react";
import { Bold, ChevronDown, ChevronUp, Copy, Link2, Plus, Trash2 } from "lucide-react";
import { ARTEN, BILD_GROESSEN, LINIEN, LISTEN, SPALTEN, TEXT_GROESSEN, TITEL_GROESSEN, artName, bausteinMax, linkSauber, neueId, ohneMarken, type Art, type Baustein, type Lage } from "@/lib/bausteine";
import { Farbe, Wahl } from "./bausteine";
import BildWahl from "./BildWahl";

// Der Baukasten: Bausteine anordnen und fuellen. Benutzt von den Aktionen, den
// eigenen Abschnitten, den eigenen Seiten und den Rechtstexten.

export type Zielwahl = { wert: string; name: string };
const LAGEN = [{ wert: "links", name: "Links" }, { wert: "mitte", name: "Mitte" }, { wert: "rechts", name: "Rechts" }];

export default function Baukasten({ liste, aendern, offen, oeffnen, ziele, ohneUhr, wort = (b, f) => b[f] || "", setWort }: {
  liste: Baustein[]; aendern: (fn: (l: Baustein[]) => void, gruppe?: string) => void; offen: string; oeffnen: (id: string) => void; ziele: Zielwahl[]; ohneUhr?: boolean;
  wort?: (b: Baustein, feld: "x" | "ende") => string; setWort?: (b: Baustein, feld: "x" | "ende", wert: string) => void;   // andere Sprache
}) {
  const [dazu, setDazu] = useState(false);
  const [bildFuer, setBildFuer] = useState<Baustein | null>(null);
  const einer = (id: string, fn: (b: Baustein) => void, gruppe?: string) => aendern(l => { const b = l.find(x => x.id === id); if (b) fn(b); }, gruppe);
  const setz = (b: Baustein, neu: Partial<Baustein>, gruppe?: string) => einer(b.id, x => { Object.assign(x, neu); for (const k of Object.keys(x) as (keyof Baustein)[]) if (x[k] === undefined) delete x[k]; }, gruppe);
  const text = (b: Baustein, feld: "x" | "ende", wert: string) => (setWort ? setWort(b, feld, wert) : setz(b, { [feld]: wert }, `${feld}:${b.id}`));
  const schieben = (id: string, um: number) => aendern(l => { const i = l.findIndex(b => b.id === id), j = i + um; if (i < 0 || !l[j]) return; [l[i], l[j]] = [l[j], l[i]]; });
  const neu = (art: Art) => {
    const b = { id: neueId(), art, ...structuredClone(ARTEN.find(a => a.art === art)!.neu) } as Baustein;
    if (liste.length && liste.every(x => x.lage === "mitte" || ["linie", "liste", "bilder", "abstand"].includes(x.art))) b.lage = "mitte";
    aendern(l => { const i = l.findIndex(x => x.id === offen); l.splice(i < 0 ? l.length : i + 1, 0, b); });
    setDazu(false); oeffnen(b.id);
  };
  const schnipsel = (b: Baustein) => ohneMarken(wort(b, "x")).replace(/\s+/g, " ").slice(0, 60) || (b.art === "bilder" ? `${b.bilder?.length || 0} Fotos` : "");

  // Aus der Vorschau gewaehlt: herholen.
  const auf = useRef<HTMLLIElement>(null);
  useEffect(() => { if (offen) auf.current?.scrollIntoView({ block: "nearest" }); }, [offen]);

  return (
    <>
      <ul className="gst-bausteine">
        {liste.map((b, i) => (
          <li key={b.id} ref={b.id === offen ? auf : undefined} className={b.id === offen ? "offen" : ""}>
            <div className="gst-bkopf">
              <button type="button" className="gst-name" aria-expanded={b.id === offen} onClick={() => oeffnen(b.id === offen ? "" : b.id)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {b.art === "bild" && b.bild && <img src={b.bild} alt="" className="gst-daumen" />}
                <span>{artName(b.art)}{schnipsel(b) && <small>{schnipsel(b)}</small>}</span>
              </button>
              <button type="button" className="gst-klein" disabled={!i} onClick={() => schieben(b.id, -1)} aria-label={`${artName(b.art)} nach oben`}><ChevronUp size={16} /></button>
              <button type="button" className="gst-klein" disabled={i === liste.length - 1} onClick={() => schieben(b.id, 1)} aria-label={`${artName(b.art)} nach unten`}><ChevronDown size={16} /></button>
              <button type="button" className="gst-klein" onClick={() => { aendern(l => { const x = l.findIndex(y => y.id === b.id); if (x >= 0) l.splice(x, 1); }); if (offen === b.id) oeffnen(""); }} aria-label={`${artName(b.art)} entfernen`}><Trash2 size={14} /></button>
            </div>
            {b.id === offen && (
              <div className="gst-bfelder">
                {b.art === "titel" && <>
                  <Textfeld name="Überschrift" wert={wort(b, "x")} setzen={w => text(b, "x", w)} max={bausteinMax(b.art)} />
                  <Wahl titel="Größe" wert={b.g || "normal"} werte={TITEL_GROESSEN} aendern={g => setz(b, { g: g === "normal" ? undefined : g })} />
                </>}
                {b.art === "text" && <>
                  <Textfeld name="Text" wert={wort(b, "x")} setzen={w => text(b, "x", w)} max={bausteinMax(b.art)} reihen={5} ziele={ziele} />
                  <Wahl titel="Größe" wert={b.g || "normal"} werte={TEXT_GROESSEN} aendern={g => setz(b, { g: g === "normal" ? undefined : g })} />
                </>}
                {b.art === "liste" && <>
                  <Textfeld name="Punkte, einer je Zeile" wert={wort(b, "x")} setzen={w => text(b, "x", w)} max={bausteinMax(b.art)} reihen={4} ziele={ziele} />
                  <Wahl titel="Zeichen" wert={b.stil || "punkte"} werte={LISTEN} aendern={s => setz(b, { stil: s === "punkte" ? undefined : s })} />
                </>}
                {b.art === "knopf" && <>
                  <label className="gst-block">Aufschrift<input className="gst-feld" value={wort(b, "x")} maxLength={bausteinMax(b.art)} onChange={e => text(b, "x", e.target.value)} /></label>
                  <Zielfeld wert={b.ziel || ""} setzen={(z, tippt) => setz(b, { ziel: z }, tippt ? "ziel:" + b.id : undefined)} ziele={ziele} />
                  <Wahl titel="Aussehen" wert={b.stil || "voll"} werte={[{ wert: "voll", name: "Gefüllt" }, { wert: "rand", name: "Nur Rahmen" }]} aendern={s => setz(b, { stil: s === "voll" ? undefined : s })} />
                </>}
                {b.art === "bild" && <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {b.bild && <img src={b.bild} alt="" className="gst-bildschau" />}
                  <div className="gst-reihe">
                    <button type="button" className={`gst-knopf ${b.bild ? "" : "voll"}`} onClick={() => setBildFuer(b)}>{b.bild ? "Foto ändern" : "Foto wählen"}</button>
                    {b.bild && <button type="button" className="gst-knopf" onClick={() => setz(b, { bild: "" })}>Entfernen</button>}
                  </div>
                  <label className="gst-block">Beschreibung<input className="gst-feld" value={b.alt || ""} maxLength={160} placeholder="Was auf dem Foto zu sehen ist" onChange={e => setz(b, { alt: e.target.value }, "alt:" + b.id)} /></label>
                  <Wahl titel="Größe" wert={b.g || "voll"} werte={BILD_GROESSEN} aendern={g => setz(b, { g: g === "voll" ? undefined : g })} />
                </>}
                {b.art === "bilder" && <>
                  {(b.bilder || []).map((f, n) => (
                    <div key={f.bild + n} className="gst-reihe eng">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.bild} alt="" className="gst-daumen" />
                      <input className="gst-feld" value={f.alt || ""} maxLength={160} placeholder="Beschreibung" aria-label="Beschreibung" onChange={e => einer(b.id, x => { x.bilder![n].alt = e.target.value; }, `alt${n}:${b.id}`)} />
                      <button type="button" className="gst-klein" aria-label="Foto entfernen" onClick={() => einer(b.id, x => { x.bilder!.splice(n, 1); })}><Trash2 size={14} /></button>
                    </div>
                  ))}
                  {(b.bilder?.length || 0) < 4 && <button type="button" className="gst-knopf" onClick={() => setBildFuer(b)}><Plus size={15} /> Foto</button>}
                </>}
                {b.art === "linie" && <Wahl titel="Aussehen" wert={b.stil || "linie"} werte={LINIEN} aendern={s => setz(b, { stil: s === "linie" ? undefined : s })} />}
                {b.art === "abstand" && <Wahl titel="Höhe" wert={b.g || "normal"} werte={TEXT_GROESSEN} aendern={g => setz(b, { g: g === "normal" ? undefined : g })} />}
                {b.art === "zaehler" && <>
                  <label className="gst-block">Text davor<input className="gst-feld" value={wort(b, "x")} maxLength={80} onChange={e => text(b, "x", e.target.value)} /></label>
                  <label className="gst-block">Zählt bis<input type="datetime-local" className="gst-feld" value={b.bis || ""} onChange={e => setz(b, { bis: e.target.value })} /></label>
                  <label className="gst-block">Danach steht dort<input className="gst-feld" value={wort(b, "ende")} maxLength={80} onChange={e => text(b, "ende", e.target.value)} /></label>
                </>}
                {["titel", "text", "bild", "knopf", "zaehler"].includes(b.art) && <Wahl titel="Ausrichtung" wert={b.lage || "links"} werte={LAGEN} aendern={l => setz(b, { lage: l === "links" ? undefined : l as Lage })} />}
                <details className="gst-gruppe"><summary>Mehr</summary>
                  <Wahl titel="Spalte" wert={b.sp || "ganz"} werte={SPALTEN} aendern={s => setz(b, { sp: s === "ganz" ? undefined : s as "links" | "rechts" })} hinweis="Links und rechts aufeinander folgend ergibt zwei Spalten." />
                  {b.art === "text" && <div className="gst-zeile gst-werkzeug">
                    <button type="button" className="wort" aria-pressed={!!b.fett} onClick={() => setz(b, { fett: b.fett ? undefined : true })}>Ganz fett</button>
                    <button type="button" className="wort" aria-pressed={!!b.kursiv} onClick={() => setz(b, { kursiv: b.kursiv ? undefined : true })}>Ganz kursiv</button>
                  </div>}
                  {["titel", "text"].includes(b.art) && <Farbe titel="Farbe" wert={b.farbe || "#F2F5F7"} abweichend={!!b.farbe} zurueck={() => setz(b, { farbe: undefined })} aendern={f => setz(b, { farbe: f }, "farbe:" + b.id)} hinweis={b.farbe ? undefined : "Zurzeit die Farbe aus dem Design."} />}
                  <button type="button" className="gst-knopf" onClick={() => { const id = neueId(); aendern(l => { const n = l.findIndex(x => x.id === b.id); if (n >= 0) l.splice(n + 1, 0, { ...structuredClone(l[n]), id }); }); oeffnen(id); }}><Copy size={14} /> Verdoppeln</button>
                </details>
              </div>
            )}
          </li>
        ))}
      </ul>
      {dazu
        ? <div className="gst-kacheln">{ARTEN.filter(a => !(ohneUhr && a.art === "zaehler")).map(a => <button key={a.art} type="button" onClick={() => neu(a.art)}>{a.name}</button>)}<button type="button" className="ab" onClick={() => setDazu(false)}>Abbrechen</button></div>
        : <button type="button" className="gst-knopf" onClick={() => setDazu(true)}><Plus size={15} /> Baustein</button>}
      {bildFuer && <BildWahl titel="Foto" formate form={bildFuer.art === "bilder" ? 4 / 3 : undefined} zu={() => setBildFuer(null)}
        fertig={p => { einer(bildFuer.id, x => { if (x.art === "bilder") (x.bilder ??= []).push({ bild: p }); else x.bild = p; }); setBildFuer(null); }} />}
    </>
  );
}

export function Zielfeld({ wert, setzen, ziele, name = "Führt zu" }: { wert: string; setzen: (z: string, tippt?: boolean) => void; ziele: Zielwahl[]; name?: string }) {
  const da = wert.replace(/^#/, "/#"), eigen = !ziele.some(z => z.wert === da);
  return (
    <>
      <label className="gst-block">{name}
        <select className="gst-feld" value={eigen ? "eigen" : da} onChange={e => setzen(e.target.value === "eigen" ? "https://" : e.target.value)}>{ziele.map(z => <option key={z.wert} value={z.wert}>{z.name}</option>)}<option value="eigen">Eigene Adresse</option></select>
      </label>
      {eigen && <input className="gst-feld" value={wert} placeholder="https://" aria-label="Adresse" spellCheck={false} onChange={e => setzen(e.target.value.trim(), true)} />}
      {eigen && !linkSauber(wert) && <p className="gst-fehler">Die Adresse ist noch nicht vollständig.</p>}
    </>
  );
}

// Textfeld; mit „ziele“ lassen sich einzelne Woerter verlinken oder fett setzen.
export function Textfeld({ name, wert, setzen, max, reihen = 1, ziele }: { name: string; wert: string; setzen: (w: string) => void; max: number; reihen?: number; ziele?: Zielwahl[] }) {
  const feld = useRef<HTMLTextAreaElement>(null);
  const [link, setLink] = useState<{ von: number; bis: number; wort: string; ziel: string } | null>(null);
  const stelle = () => { const f = feld.current!; return { von: f.selectionStart, bis: f.selectionEnd, wort: f.value.slice(f.selectionStart, f.selectionEnd) }; };
  const ersetzen = (von: number, bis: number, neu: string) => { setzen((wert.slice(0, von) + neu + wert.slice(bis)).slice(0, max)); requestAnimationFrame(() => { feld.current?.focus(); feld.current?.setSelectionRange(von + neu.length, von + neu.length); }); };
  const fett = () => { const { von, bis, wort } = stelle(), rein = wort.trim(); if (rein && !/[*\n]/.test(rein)) ersetzen(von, bis, wort.replace(rein, () => `**${rein}**`)); else feld.current?.focus(); };
  return (
    <div className="gst-block">
      <label>{name}<textarea ref={feld} className="gst-feld" rows={reihen} value={wert} maxLength={max} onChange={e => setzen(e.target.value)} /></label>
      {ziele && !link && <div className="gst-textzeug">
        <button type="button" onClick={() => setLink({ ...stelle(), ziel: ziele[0].wert })} title="Markiertes Wort verlinken"><Link2 size={14} /> Link</button>
        <button type="button" onClick={fett} title="Markiertes fett setzen"><Bold size={14} /> Fett</button>
      </div>}
      {ziele && link && <div className="gst-kasten">
        <label className="gst-block">Wort<input className="gst-feld" value={link.wort} maxLength={160} onChange={e => setLink({ ...link, wort: e.target.value })} /></label>
        <Zielfeld wert={link.ziel} setzen={z => setLink({ ...link, ziel: z })} ziele={ziele} />
        <div className="gst-reihe">
          <button type="button" className="gst-knopf voll" disabled={!link.wort.trim() || !linkSauber(link.ziel)} onClick={() => { ersetzen(link.von, link.bis, `[${link.wort.replace(/[[\]\n]/g, " ").trim()}](${linkSauber(link.ziel)})`); setLink(null); }}>Einsetzen</button>
          <button type="button" className="gst-knopf" onClick={() => setLink(null)}>Abbrechen</button>
        </div>
      </div>}
    </div>
  );
}
