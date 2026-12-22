"use client";
import { useState } from "react";
import { ChevronUp, ExternalLink, Plus, Trash2 } from "lucide-react";
import { api } from "../AdminShell";
import { Schalter } from "./bausteine";
import BildWahl from "./BildWahl";

// Reiter „Seiten“: eigene Unterseiten unter /website/<name>, etwa fuer eine
// Branche. Sichtbare stehen in der Fusszeile und in der Sitemap.

export type Inhalt = { eyebrow: string; titel: string; lead: string; abschnitte: { titel: string; text: string; punkte: string[] }[]; fragen: { frage: string; antwort: string }[]; bild?: string; knopf: string; seo_titel: string; seo_text: string };
export type Seite = { slug: string; titel: string; inhalt: Inhalt; sichtbar: boolean; geaendert: string };
const LEER: Inhalt = { eyebrow: "", titel: "", lead: "", abschnitte: [{ titel: "", text: "", punkte: [] }], fragen: [], bild: "", knopf: "Projekt anfragen", seo_titel: "", seo_text: "" };

export default function Seiten({ seiten, offen, oeffnen, geaendert }: { seiten: Seite[]; offen: string; oeffnen: (slug: string) => void; geaendert: (l: Seite[]) => void }) {
  const da = seiten.find(s => s.slug === offen);
  const [neu, setNeu] = useState(false);
  if (da || neu) return <Bearbeiten key={da?.slug || "neu"} seite={da} zu={() => { setNeu(false); oeffnen(""); }} gespeichert={(l, slug) => { geaendert(l); setNeu(false); oeffnen(slug); }} />;
  return (
    <>
      <p className="gst-hinweis">Eigene Seiten, zum Beispiel „Websites für Cafés“. Sichtbare stehen in der Fußzeile. Der Assistent kann eine Seite vorschreiben.</p>
      <ul className="gst-abschnitte">{seiten.map(s => <li key={s.slug}><button type="button" className="gst-name" onClick={() => oeffnen(s.slug)}>{s.titel}<small>/website/{s.slug}</small></button><em>{s.sichtbar ? "sichtbar" : "unsichtbar"}</em></li>)}</ul>
      <button type="button" className="gst-knopf" onClick={() => setNeu(true)}><Plus size={15} /> Neue Seite</button>
    </>
  );
}

function Bearbeiten({ seite, zu, gespeichert }: { seite?: Seite; zu: () => void; gespeichert: (l: Seite[], slug: string) => void }) {
  const [titel, setTitel] = useState(seite?.titel || ""), [i, setI] = useState<Inhalt>(seite?.inhalt || LEER), [sichtbar, setSichtbar] = useState(!!seite?.sichtbar);
  const [status, setStatus] = useState(""), [bild, setBild] = useState(false);
  const feld = (k: "eyebrow" | "titel" | "lead" | "knopf" | "seo_titel" | "seo_text", name: string, max: number, reihen = 1) => (
    <label className="gst-block">{name}{reihen > 1 ? <textarea className="gst-feld" rows={reihen} maxLength={max} value={i[k]} onChange={e => setI({ ...i, [k]: e.target.value })} /> : <input className="gst-feld" maxLength={max} value={i[k]} onChange={e => setI({ ...i, [k]: e.target.value })} />}</label>
  );
  const ab = (n: number, neu: Partial<Inhalt["abschnitte"][0]>) => setI({ ...i, abschnitte: i.abschnitte.map((a, x) => (x === n ? { ...a, ...neu } : a)) });
  const fr = (n: number, neu: Partial<Inhalt["fragen"][0]>) => setI({ ...i, fragen: i.fragen.map((a, x) => (x === n ? { ...a, ...neu } : a)) });
  const speichern = async () => {
    setStatus("Speichert…");
    try { const d = await api("/api/admin/gestaltung/seiten", { method: seite ? "PUT" : "POST", body: JSON.stringify({ slug: seite?.slug, titel, inhalt: i, sichtbar }) }); setStatus("Gespeichert."); gespeichert(d.seiten, seite?.slug || d.slug); }
    catch (e) { setStatus(e instanceof Error ? e.message : "Speichern hat nicht geklappt."); }
  };
  const loeschen = async () => {
    if (!seite || !confirm(`Seite „${seite.titel}“ endgültig löschen?`)) return;
    try { const d = await api("/api/admin/gestaltung/seiten?slug=" + seite.slug, { method: "DELETE" }); gespeichert(d.seiten, ""); }
    catch (e) { setStatus(e instanceof Error ? e.message : "Löschen hat nicht geklappt."); }
  };
  return (
    <>
      <div className="gst-auswahlkopf"><div><small>{seite ? "/website/" + seite.slug : "Neue Seite"}</small><b>{titel || "Ohne Namen"}</b></div>
        {seite && <a className="gst-klein" href={"/website/" + seite.slug} target="_blank" rel="noopener noreferrer" aria-label="Seite öffnen"><ExternalLink size={15} /></a>}
        <button type="button" className="gst-klein" onClick={zu} aria-label="Zur Liste">✕</button></div>
      <div className="gst-zeile gst-kopf"><span>Sichtbar</span><Schalter an={sichtbar} aendern={setSichtbar} titel="Sichtbar" /></div>
      <label className="gst-block">Name in der Fußzeile<input className="gst-feld" value={titel} maxLength={40} onChange={e => setTitel(e.target.value)} /></label>
      {feld("eyebrow", "Kleine Zeile", 60)}{feld("titel", "Überschrift", 110)}{feld("lead", "Einleitung", 400, 4)}{feld("knopf", "Knopf", 40)}
      <div className="gst-reihe">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {i.bild && <img src={i.bild} alt="" className="gst-daumen" />}
        <button type="button" className="gst-knopf" onClick={() => setBild(true)}>{i.bild ? "Bild ändern" : "Bild wählen"}</button>
        {i.bild && <button type="button" className="gst-knopf" onClick={() => setI({ ...i, bild: "" })}>Entfernen</button>}
      </div>
      <h3 className="gst-titel">Abschnitte</h3>
      {i.abschnitte.map((a, n) => (
        <div key={n} className="gst-kasten">
          <div className="gst-kopf"><span>Abschnitt {n + 1}</span>
            <button type="button" className="gst-klein" disabled={!n} aria-label="Nach oben" onClick={() => { const l = [...i.abschnitte]; [l[n - 1], l[n]] = [l[n], l[n - 1]]; setI({ ...i, abschnitte: l }); }}><ChevronUp size={15} /></button>
            <button type="button" className="gst-klein" aria-label="Abschnitt entfernen" onClick={() => setI({ ...i, abschnitte: i.abschnitte.filter((_, x) => x !== n) })}><Trash2 size={14} /></button></div>
          <input className="gst-feld" value={a.titel} placeholder="Überschrift" aria-label="Überschrift" maxLength={100} onChange={e => ab(n, { titel: e.target.value })} />
          <textarea className="gst-feld" rows={4} value={a.text} placeholder="Text" aria-label="Text" maxLength={1200} onChange={e => ab(n, { text: e.target.value })} />
          <textarea className="gst-feld" rows={3} value={a.punkte.join("\n")} placeholder="Punkte, einer je Zeile" aria-label="Punkte" onChange={e => ab(n, { punkte: e.target.value.split("\n").slice(0, 8) })} />
        </div>
      ))}
      {i.abschnitte.length < 8 && <button type="button" className="gst-knopf" onClick={() => setI({ ...i, abschnitte: [...i.abschnitte, { titel: "", text: "", punkte: [] }] })}><Plus size={15} /> Abschnitt</button>}
      <h3 className="gst-titel">Häufige Fragen</h3>
      {i.fragen.map((f, n) => (
        <div key={n} className="gst-kasten">
          <div className="gst-kopf"><span>Frage {n + 1}</span><button type="button" className="gst-klein" aria-label="Frage entfernen" onClick={() => setI({ ...i, fragen: i.fragen.filter((_, x) => x !== n) })}><Trash2 size={14} /></button></div>
          <input className="gst-feld" value={f.frage} placeholder="Frage" aria-label="Frage" maxLength={160} onChange={e => fr(n, { frage: e.target.value })} />
          <textarea className="gst-feld" rows={3} value={f.antwort} placeholder="Antwort" aria-label="Antwort" maxLength={600} onChange={e => fr(n, { antwort: e.target.value })} />
        </div>
      ))}
      {i.fragen.length < 10 && <button type="button" className="gst-knopf" onClick={() => setI({ ...i, fragen: [...i.fragen, { frage: "", antwort: "" }] })}><Plus size={15} /> Frage</button>}
      <details className="gst-gruppe"><summary>Für Google</summary>{feld("seo_titel", "Titel im Suchergebnis", 70)}{feld("seo_text", "Beschreibung", 170, 3)}</details>
      <div className="gst-reihe gst-fuss">
        <button type="button" className="gst-knopf voll" onClick={speichern} disabled={status === "Speichert…"}>Speichern</button>
        {seite && <button type="button" className="gst-knopf" onClick={loeschen}>Löschen</button>}
        <span className="gst-status" role="status">{status}</span>
      </div>
      {bild && <BildWahl titel="Bild der Seite" form={1.6} zu={() => setBild(false)} fertig={p => { setI({ ...i, bild: p }); setBild(false); }} />}
    </>
  );
}
