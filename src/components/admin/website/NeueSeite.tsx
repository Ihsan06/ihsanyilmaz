"use client";
import { useState } from "react";
import { FileText, LayoutList, PenLine } from "lucide-react";
import { api } from "../AdminShell";
import { MAX_MENUE, seiteSaeubern, slugAus, type Inhalt, type Seite } from "@/lib/seiten";
import Meldung from "../Meldung";
import { Fenster, Schalter } from "./bausteine";

// „Neue Seite“ in drei Schritten: Thema, Inhalt, Fertig.

const SCHRITTE = ["Thema", "Inhalt", "Fertig"];
const IDEEN = ["Websites für Cafés", "Websites für Autohäuser", "Websites für Handwerker"];
const geruest = (titel: string) => seiteSaeubern({
  titel, lead: "Ein bis zwei Sätze, worum es geht.", knopf: "Projekt anfragen",
  teile: [
    { heller: true, bausteine: [{ art: "titel", x: "Was Sie davon haben" }, { art: "liste", x: "Erster Punkt\nZweiter Punkt\nDritter Punkt" }] },
    { bausteine: [{ art: "titel", x: "So läuft es ab" }, { art: "text", x: "Text" }] },
  ],
  fragen: [{ frage: "Was kostet das?", antwort: "Antwort" }],
});

export default function NeueSeite({ seiten, verfuegbar, anlegen, zu }: { seiten: Seite[]; verfuegbar: boolean; anlegen: (titel: string, inhalt: Inhalt, sichtbar: boolean) => Promise<void>; zu: () => void }) {
  const [schritt, setSchritt] = useState(0), [titel, setTitel] = useState(""), [thema, setThema] = useState("");
  const [inhalt, setInhalt] = useState<{ art: string; i: Inhalt } | null>(null);
  const [sichtbar, setSichtbar] = useState(false), [menue, setMenue] = useState(false);
  const [laeuft, setLaeuft] = useState(false), [fehler, setFehler] = useState("");
  const name = titel.trim(), adresse = slugAus(name), menueVoll = seiten.filter(s => s.sichtbar && s.inhalt.menue).length >= MAX_MENUE;

  const waehlen = async (art: "entwurf" | "geruest" | "leer") => {
    setFehler("");
    if (art !== "entwurf") { setInhalt({ art, i: art === "leer" ? seiteSaeubern({ titel: name, knopf: "Projekt anfragen" }) : geruest(name) }); setSchritt(2); return; }
    setLaeuft(true);
    try { setInhalt({ art, i: (await api("/api/admin/gestaltung/seiten", { method: "POST", body: JSON.stringify({ entwurf: { titel: name, thema } }) })).inhalt }); setSchritt(2); }
    catch (e) { setFehler(e instanceof Error ? e.message : "Das hat nicht geklappt."); }
    finally { setLaeuft(false); }
  };
  const fertig = async () => {
    setLaeuft(true); setFehler("");
    try { await anlegen(name, { ...inhalt!.i, menue: sichtbar && menue }, sichtbar); }
    catch (e) { setFehler(e instanceof Error ? e.message : "Anlegen hat nicht geklappt."); setLaeuft(false); }
  };

  return (
    <Fenster titel="Neue Seite" zu={zu}>
      <ol className="gst-schritte">{SCHRITTE.map((s, n) => <li key={s} aria-current={n === schritt ? "step" : undefined} className={n < schritt ? "fertig" : ""}><b>{n + 1}</b>{s}</li>)}</ol>
      {schritt === 0 && <form onSubmit={e => { e.preventDefault(); if (adresse.length > 2) setSchritt(1); }}>
        <label className="gst-block">Name der Seite<input className="gst-feld" value={titel} maxLength={40} autoFocus placeholder="Websites für Cafés" onChange={e => setTitel(e.target.value)} /></label>
        <div className="gst-reihe">{IDEEN.filter(i => !seiten.some(s => s.titel === i)).map(i => <button key={i} type="button" className="gst-knopf" onClick={() => setTitel(i)}>{i}</button>)}</div>
        {/* Nur fuer den Entwurf: Geruest und Leer brauchen kein Thema. */}
        {verfuegbar && <label className="gst-block">Worum geht es?<textarea className="gst-feld gst-hoch" rows={4} value={thema} maxLength={1500} placeholder="Für wen, was ist drin, was ist wichtig" onChange={e => setThema(e.target.value)} /></label>}
        <div className="gst-reihe unten"><button type="submit" className="gst-knopf voll" disabled={adresse.length < 3}>Weiter</button></div>
      </form>}
      {schritt === 1 && <>
        <div className="gst-auswahl">
          {verfuegbar && <button type="button" disabled={laeuft} onClick={() => waehlen("entwurf")}><PenLine size={20} /><b>{laeuft ? "Wird geschrieben…" : "Entwurf schreiben lassen"}</b><span>Abschnitte, Fragen und Google-Text zum Thema. Dauert etwa eine halbe Minute.</span></button>}
          <button type="button" disabled={laeuft} onClick={() => waehlen("geruest")}><LayoutList size={20} /><b>Gerüst</b><span>Zwei Abschnitte und eine Frage zum Ausfüllen.</span></button>
          <button type="button" disabled={laeuft} onClick={() => waehlen("leer")}><FileText size={20} /><b>Leer</b><span>Nur Überschrift und Knopf.</span></button>
        </div>
        <div className="gst-reihe unten"><button type="button" className="gst-knopf" disabled={laeuft} onClick={() => setSchritt(0)}>Zurück</button></div>
      </>}
      {schritt === 2 && inhalt && <>
        <p><b>{inhalt.i.titel}</b><br />{[inhalt.i.teile.length && `${inhalt.i.teile.length} ${inhalt.i.teile.length === 1 ? "Abschnitt" : "Abschnitte"}`, inhalt.i.fragen.length && `${inhalt.i.fragen.length} ${inhalt.i.fragen.length === 1 ? "Frage" : "Fragen"}`].filter(Boolean).join(", ")}</p>
        <p className="gst-hinweis">ihsan-yilmaz.de/website/{adresse}</p>
        <div className="gst-zeile gst-kopf"><span>Gleich sichtbar</span><Schalter an={sichtbar} aendern={setSichtbar} titel="Gleich sichtbar" /></div>
        <div className="gst-zeile gst-kopf"><span>Im Menü</span><Schalter an={sichtbar && menue} gesperrt={!sichtbar || menueVoll} aendern={setMenue} titel="Im Menü" /></div>
        <div className="gst-reihe unten"><button type="button" className="gst-knopf" disabled={laeuft} onClick={() => setSchritt(1)}>Zurück</button><button type="button" className="gst-knopf voll" disabled={laeuft} onClick={fertig}>{laeuft ? "Wird angelegt…" : "Anlegen"}</button></div>
      </>}
      <Meldung text={fehler} zu={() => setFehler("")} className="gst-fehler" farbe="" />
    </Fenster>
  );
}
