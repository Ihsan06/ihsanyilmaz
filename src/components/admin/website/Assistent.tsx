"use client";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, SendHorizontal, Trash2, X } from "lucide-react";
import { api } from "../AdminShell";
import { abschnitteVon, bausteinFinden, heuteBerlin, stelleName, type Stand } from "@/lib/gestaltung";
import { ANLAESSE, aktionVorlage, aktionZeit } from "@/lib/aktionen";
import { artName } from "@/lib/bausteine";
import { seiteSaeubern, type Inhalt } from "@/lib/seiten";
import { anwenden, type Op } from "@/lib/gestaltungki";
import { TEXTE } from "@/lib/texte";
import { gleich } from "./zustand";
import BildWahl from "./BildWahl";
import type { Ziel } from "./Gestalter";

// Reiter „Assistent“: in eigenen Worten sagen, was sich aendern soll. Die
// Antwort bringt einen Vorschlag mit, die Vorschau zeigt ihn sofort. Er wird
// erst Teil des Entwurfs, wenn man ihn uebernimmt.

type Meta = { ops?: Op[]; zeilen?: string[]; nein?: string[]; zustand?: string; bilder?: string[]; seite?: Inhalt & { name: string } };
type Eintrag = { id: number; zeit: string; wer: "ich" | "bot"; text: string; meta: Meta };
const IDEEN = ["Mach die Überschrift im Startbereich etwas größer", "Zeig die Projekte vor „Über mich“", "Schreib den Text unter „Über mich“ kürzer", "Füge einen Abschnitt „So läuft ein Projekt ab“ mit drei Schritten ein"];
// Der naechste Anlass im Kalender.
const naechster = (heute = heuteBerlin()) => ANLAESSE.filter(a => a.id !== "sonstiges").map(a => ({ name: a.name, bis: aktionZeit(aktionVorlage(a.id, heute).aktion, heute).bis })).filter(a => a.bis >= heute).sort((a, b) => a.bis.localeCompare(b.bis))[0]?.name;

export default function Assistent({ stand, wahl, verfuegbar, zeigen, uebernehmen, seiteAnlegen }: {
  stand: Stand; wahl: Ziel | null; verfuegbar: boolean; zeigen: (s: Stand | null) => void; uebernehmen: (s: Stand) => void; seiteAnlegen: (name: string, inhalt: Inhalt) => Promise<void>;
}) {
  const [eintraege, setEintraege] = useState<Eintrag[] | null>(null);
  const [text, setText] = useState(""), [bilder, setBilder] = useState<string[]>([]);
  const [denkt, setDenkt] = useState(""), [fehler, setFehler] = useState("");
  const [waehltBild, setWaehltBild] = useState(false);
  const [schau, setSchau] = useState<number | null>(null);            // dieser Vorschlag steht gerade in der Vorschau
  const [letzter, setLetzter] = useState<{ id: number; vorher: Stand; nachher: Stand } | null>(null);
  const ende = useRef<HTMLDivElement>(null);

  useEffect(() => { api("/api/admin/gestaltung/assistent").then(d => setEintraege(d.eintraege)).catch(e => { setEintraege([]); setFehler(e.message); }); }, []);
  useEffect(() => { ende.current?.scrollIntoView({ block: "end" }); }, [eintraege, denkt]);

  const merken = (id: number, zustand: string) => {
    setEintraege(l => l!.map(e => (e.id === id ? { ...e, meta: { ...e.meta, zustand } } : e)));
    api("/api/admin/gestaltung/assistent", { method: "PUT", body: JSON.stringify({ id, zustand }) }).catch(() => {});
  };
  const absenden = async (nachricht: string) => {
    const n = nachricht.trim();
    if (!n || denkt) return;
    setDenkt(n); setFehler(""); setText(""); setSchau(null); zeigen(null);
    try {
      const d = await api("/api/admin/gestaltung/assistent", { method: "POST", body: JSON.stringify({ nachricht: n, stand, auswahl: wahl, bilder }) });
      setEintraege(l => [...(l || []), { id: -d.eintrag.id, zeit: d.eintrag.zeit, wer: "ich", text: n, meta: bilder.length ? { bilder } : {} }, d.eintrag]);
      setBilder([]);
      if (d.eintrag.meta.zeilen) { setSchau(d.eintrag.id); zeigen(d.stand); }
    } catch (e) { setFehler(e instanceof Error ? e.message : "Das hat nicht geklappt."); setText(n); }
    finally { setDenkt(""); }
  };
  const nehmen = (e: Eintrag) => {
    const nachher = anwenden(stand, e.meta.ops!, TEXTE).stand;
    setLetzter({ id: e.id, vorher: stand, nachher }); setSchau(null);
    uebernehmen(nachher); merken(e.id, "übernommen");
  };
  const ansehen = (e: Eintrag) => { if (schau === e.id) { setSchau(null); zeigen(null); } else { setSchau(e.id); zeigen(anwenden(stand, e.meta.ops!, TEXTE).stand); } };
  const loeschen = async (id?: number) => {
    if (id === undefined && !confirm("Das ganze Gespräch löschen? An der Website ändert sich nichts.")) return;
    zeigen(null); setSchau(null);
    try { await api(`/api/admin/gestaltung/assistent?${id === undefined ? "alle=1" : "id=" + Math.abs(id)}`, { method: "DELETE" }); setEintraege(l => (id === undefined ? [] : l!.filter(e => e.id !== id))); }
    catch (e) { setFehler(e instanceof Error ? e.message : "Löschen hat nicht geklappt."); }
  };

  const fund = wahl?.art === "baustein" ? bausteinFinden(stand, wahl.k) : null;
  const gewaehlt = fund ? `${fund.titel} · ${artName(fund.b.art)}` : wahl && wahl.art !== "baustein" ? (wahl.art === "text" ? `${stelleName(wahl.k).gruppe} · ${stelleName(wahl.k).name}` : wahl.art === "bild" ? "Bild" : abschnitteVon(stand).find(a => a.id === wahl.k)?.titel || "Abschnitt") : "";
  return (
    <div className="gst-chat">
      <div className="gst-gespraech">
        {eintraege?.length === 0 && !denkt && <>
          <p className="gst-hinweis">Beschreiben, was sich ändern soll. Den Vorschlag zeigt zuerst nur die Vorschau.</p>
          {verfuegbar && <div className="gst-ideen">{[...IDEEN, `Schalte ${naechster()} ein`].map(i => <button key={i} type="button" onClick={() => setText(i)}>{i}</button>)}</div>}
        </>}
        {!!eintraege?.length && <button type="button" className="gst-leeren" onClick={() => loeschen()}>Gespräch löschen</button>}
        {eintraege?.map(e => {
          const m = e.meta, offen = !m.zustand || m.zustand === "offen";
          return (
            <article key={e.id} className={`gst-sprech ${e.wer}`}>
              <p>{e.text}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {m.bilder && <div className="gst-anhang">{m.bilder.map(b => <img key={b} src={b} alt="" />)}</div>}
              {m.zeilen && (
                <div className={`gst-vorschlag ${m.zustand === "verworfen" || m.zustand === "zurückgenommen" ? "matt" : ""}`}>
                  <ul>{m.zeilen.map((z, i) => <li key={i}>{z}</li>)}</ul>
                  {offen
                    ? <div className="gst-reihe"><button type="button" className="gst-knopf voll" onClick={() => nehmen(e)}>Übernehmen</button><button type="button" className="gst-knopf" onClick={() => ansehen(e)}>{schau === e.id ? "Ausblenden" : "Ansehen"}</button><button type="button" className="gst-knopf" onClick={() => { setSchau(null); zeigen(null); merken(e.id, "verworfen"); }}>Verwerfen</button></div>
                    : <div className="gst-reihe"><em>{m.zustand}</em>{letzter?.id === e.id && gleich(stand, letzter.nachher) && m.zustand === "übernommen" && <button type="button" className="gst-knopf" onClick={() => { uebernehmen(letzter.vorher); setLetzter(null); merken(e.id, "zurückgenommen"); }}>Rückgängig</button>}</div>}
                </div>
              )}
              {m.seite && (
                <div className="gst-vorschlag">
                  <b>{m.seite.titel}</b><p className="gst-hinweis">{seiteSaeubern(m.seite).teile.length} Abschnitte, {m.seite.fragen.length} Fragen</p>
                  {offen ? <div className="gst-reihe"><button type="button" className="gst-knopf voll" onClick={async () => { const { name, ...inhalt } = m.seite!; try { await seiteAnlegen(name, inhalt); merken(e.id, "übernommen"); } catch (x) { setFehler(x instanceof Error ? x.message : "Anlegen hat nicht geklappt."); } }}>Seite anlegen</button><button type="button" className="gst-knopf" onClick={() => merken(e.id, "verworfen")}>Verwerfen</button></div> : <em>{m.zustand === "übernommen" ? "angelegt" : m.zustand}</em>}
                </div>
              )}
              {m.nein?.map((n, i) => <p key={i} className="gst-fehler">{n}</p>)}
              <button type="button" className="gst-weg" onClick={() => loeschen(e.id)} aria-label="Eintrag löschen" title="Löschen"><Trash2 size={13} /></button>
            </article>
          );
        })}
        {denkt && <><article className="gst-sprech ich"><p>{denkt}</p></article><article className="gst-sprech bot denkt" aria-label="Der Assistent überlegt"><i /><i /><i /></article></>}
        {fehler && <p className="gst-fehler">{fehler}</p>}
        <div ref={ende} />
      </div>
      {verfuegbar ? (
        <form className="gst-eingabe" onSubmit={e => { e.preventDefault(); absenden(text); }}>
          {(gewaehlt || bilder.length > 0) && <div className="gst-anhang">
            {gewaehlt && <span className="gst-marke">{gewaehlt}</span>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {bilder.map(b => <button key={b} type="button" onClick={() => setBilder(bilder.filter(x => x !== b))} aria-label="Bild entfernen"><img src={b} alt="" /><X size={12} /></button>)}
          </div>}
          <textarea value={text} rows={3} placeholder="Was soll sich ändern?" aria-label="Nachricht" maxLength={3000} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); absenden(text); } }} />
          <div className="gst-reihe">
            <button type="button" className="gst-knopf nur" onClick={() => setWaehltBild(true)} disabled={bilder.length >= 5} title="Bild anhängen" aria-label="Bild anhängen"><ImagePlus size={17} /></button>
            <span className="gst-luft" />
            <button type="submit" className="gst-knopf voll" disabled={!text.trim() || !!denkt}><SendHorizontal size={15} /> Senden</button>
          </div>
        </form>
      ) : <p className="gst-hinweis">Der Assistent braucht den Zugang zu Claude (ANTHROPIC_API_KEY). Alles andere geht ohne ihn.</p>}
      {waehltBild && <BildWahl titel="Bild anhängen" ohneZuschnitt zu={() => setWaehltBild(false)} fertig={p => { setBilder([...bilder, p]); setWaehltBild(false); }} />}
    </div>
  );
}
