"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Languages } from "lucide-react";
import { uebersetzungen, uebersetzungSetzen, type Stand, type Uebersetzung, type Zusatz } from "@/lib/gestaltung";
import { TEXTE } from "@/lib/texte";
import Meldung from "../Meldung";
import { eintragen, uebersetzen } from "./zustand";

// Bereich „Sprache“: jeder Text neben seiner englischen oder spanischen Fassung,
// mit Zustand. Beim Speichern zieht Fehlendes von selbst nach; hier laesst es
// sich pruefen, von Hand schreiben oder gleich uebersetzen.

const FILTER = [["alle", "Alle"], ["offen", "Offen"], ["hand", "Von Hand"]] as const;
const offen = (u: Uebersetzung) => u.status === "fehlt" || u.status === "veraltet";

export default function Sprachen({ stand, sprache, aendern, text, springen, gewaehlt, verfuegbar }: {
  stand: Stand; sprache: Zusatz; aendern: (fn: (s: Stand) => void, gruppe?: string) => void; text: (k: string, w: string) => void; springen: (k: string) => void; gewaehlt: string; verfuegbar: boolean;
}) {
  const [filter, setFilter] = useState<(typeof FILTER)[number][0]>("alle"), [suche, setSuche] = useState("");
  // Gerade Bearbeitetes bleibt stehen, auch wenn es nicht mehr zum Filter passt.
  const [bleibt, setBleibt] = useState<string[]>([]);
  const [auf, setAuf] = useState<string[]>([]), [zu, setZu] = useState(""), [laeuft, setLaeuft] = useState(""), [meldung, setMeldung] = useState("");
  const alle = useMemo(() => uebersetzungen(stand, TEXTE, sprache).filter(u => !u.unsichtbar), [stand, sprache]);
  const zuTun = alle.filter(offen), s = suche.trim().toLowerCase();
  const sichtbar = alle.filter(u => bleibt.includes(u.k) || (filter === "offen" ? offen(u) : filter === "hand" ? u.hand : true) && (!s || (u.de + " " + u.wort).toLowerCase().includes(s)));
  const gruppen = [...new Set(sichtbar.map(u => u.gruppe))], eng = filter !== "alle" || !!s;

  // In der Vorschau angeklickt: Gruppe auf, Stelle herholen. „zu“ merkt sich, wenn man sie danach schliesst.
  const dran = alle.find(u => u.k === gewaehlt), stelle = useRef<HTMLDivElement>(null);
  useEffect(() => { if (gewaehlt) stelle.current?.scrollIntoView({ block: "nearest" }); }, [gewaehlt]);

  const holen = async (liste: Uebersetzung[]) => {
    setLaeuft(liste.length === 1 ? liste[0].k : "alle"); setMeldung("");
    const u = await uebersetzen(liste.map(x => ({ sp: sprache, k: x.k, de: x.de })), n => setMeldung(`${n} von ${liste.length}`));
    // Ausdruecklich angefordert: ersetzt auch, was von Hand geschrieben war.
    if (u.fertig.length) aendern(z => { if (liste.length === 1) uebersetzungSetzen(z, sprache, u.fertig[0].k, u.fertig[0].wort, TEXTE); else eintragen(z, u.fertig); });
    setMeldung(u.fehler); setLaeuft("");
  };

  return (
    <>
      <div className="gst-wahl" role="radiogroup" aria-label="Filter">{FILTER.map(([k, n]) => <button key={k} type="button" role="radio" aria-checked={filter === k} onClick={() => { setFilter(k); setBleibt([]); }}>{n}{k === "offen" && zuTun.length > 0 ? ` (${zuTun.length})` : ""}</button>)}</div>
      <input type="search" className="gst-feld gst-suche" placeholder="Suchen" aria-label="Texte durchsuchen" value={suche} onChange={e => { setSuche(e.target.value); setBleibt([]); }} />
      {verfuegbar && zuTun.length > 1 && <button type="button" className="gst-knopf voll gst-ganz" disabled={!!laeuft} onClick={() => holen(zuTun)}><Languages size={15} /> {laeuft === "alle" ? "Wird übersetzt…" : `Alle ${zuTun.length} offenen übersetzen`}</button>}
      {laeuft ? meldung && <p className="gst-hinweis" role="status">{meldung}</p> : <Meldung text={meldung} zu={() => setMeldung("")} className="gst-fehler" farbe="" />}
      {!sichtbar.length && <p className="gst-hinweis">{filter === "offen" && !s ? "Alles übersetzt." : filter === "hand" && !s ? "Noch nichts von Hand geschrieben." : "Nichts gefunden."}</p>}
      {gruppen.map(g => {
        const dieser = sichtbar.filter(u => u.gruppe === g), n = dieser.filter(offen).length, da = eng || auf.includes(g) || (dran?.gruppe === g && zu !== gewaehlt);
        return (
          <section key={g} className="gst-sprachgruppe">
            <button type="button" aria-expanded={da} disabled={eng} onClick={() => { setAuf(da ? auf.filter(x => x !== g) : [...auf, g]); if (da && dran?.gruppe === g) setZu(gewaehlt); }}>{g}{n > 0 && <em>{n} offen</em>}</button>
            {da && dieser.map(u => (
              <div key={u.k} ref={u.k === gewaehlt ? stelle : undefined} className={`gst-uebersetzung ${u.k === gewaehlt ? "gewaehlt" : ""}`}>
                <button type="button" className="gst-original" onClick={() => springen(u.k)} title="In der Vorschau zeigen"><small>{u.name}</small>{u.de}</button>
                <textarea className="gst-feld" rows={1} value={u.wort} maxLength={u.max} aria-label={`${u.name}, ${sprache === "en" ? "Englisch" : "Spanisch"}`} onChange={e => { if (eng && !bleibt.includes(u.k)) setBleibt([...bleibt, u.k]); text(u.k, e.target.value); }} />
                <div className="gst-reihe eng">
                  {u.status === "fehlt" && <em className="warnt">Fehlt</em>}
                  {u.status === "veraltet" && <em className="warnt">Deutscher Text ist neuer</em>}
                  {u.hand && !offen(u) && <em>Von Hand</em>}
                  <span className="gst-luft" />
                  {u.status === "veraltet" && <button type="button" onClick={() => aendern(z => uebersetzungSetzen(z, sprache, u.k, u.wort, TEXTE, true))}><Check size={13} /> Passt</button>}
                  {verfuegbar && (offen(u) || u.hand) && <button type="button" disabled={!!laeuft} onClick={() => holen([u])}><Languages size={13} /> {laeuft === u.k ? "Wird übersetzt…" : "Übersetzen"}</button>}
                </div>
              </div>
            ))}
          </section>
        );
      })}
      <p className="gst-hinweis">Eigene Seiten, Impressum und Datenschutz gibt es nur auf Deutsch.</p>
    </>
  );
}
