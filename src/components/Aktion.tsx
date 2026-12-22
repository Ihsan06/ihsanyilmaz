"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useSprache } from "@/lib/sprache";

// Hinweis auf eine Aktion: als Fenster vor der Seite oder als Leiste am
// unteren Rand. Texte, Zeitraum, Ziel und Bild kommen aus dem Adminbereich (Website →
// Aufbau). Ob sie gerade laeuft, entscheidet der Server (functions/index.js).
// Wer sie schliesst, sieht dieselbe Aktion in diesem Browser nicht noch einmal.

const MERKER = "aiy-aktion-zu";

export default function Aktion() {
  const { t, stand, aktion } = useSprache();
  const [zu, setZu] = useState(true);
  const a = stand.aktion;
  const kennung = `${a?.art}|${a?.von}|${a?.bis}|${stand.texte?.de?.["aktion.titel"] ?? ""}`;
  const imGestalter = typeof window !== "undefined" && /[?&]gestalten\b/.test(window.location.search);

  useEffect(() => {
    if (!aktion || !a) return;
    let gesehen = false;
    if (!imGestalter) try { gesehen = localStorage.getItem(MERKER) === kennung; } catch {}
    if (gesehen) return;
    // Das Fenster kommt erst, wenn die Seite steht.
    const z = setTimeout(() => setZu(false), a.art === "fenster" && !imGestalter ? 900 : 0);
    return () => clearTimeout(z);
  }, [aktion, a, kennung, imGestalter]);

  useEffect(() => {
    if (zu || !aktion || a?.art !== "fenster") return;
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") setZu(true); };
    document.addEventListener("keydown", taste);
    return () => document.removeEventListener("keydown", taste);
  }, [zu, aktion, a?.art]);

  if (!aktion || !a || zu) return null;
  const schliessen = () => { setZu(true); if (!imGestalter) try { localStorage.setItem(MERKER, kennung); } catch {} };
  const extern = a.ziel.startsWith("http");
  const knopf = t.aktion.knopf && (
    <a href={a.ziel} className="btn-primary px-5 py-2.5 text-sm no-underline" onClick={schliessen}
       {...(extern ? { target: "_blank", rel: "noopener noreferrer" } : {})}><span data-t="aktion.knopf">{t.aktion.knopf}</span></a>
  );

  if (a.art === "leiste") {
    return (
      <div className="aktion-leiste" role="region" aria-label={t.aktion.titel}>
        <p><b data-t="aktion.titel">{t.aktion.titel}</b> <span data-t="aktion.text">{t.aktion.text}</span></p>
        {knopf}
        <button type="button" onClick={schliessen} aria-label={t.aktion.zu}><X size={18} /></button>
      </div>
    );
  }
  return (
    <div className="aktion-schleier" onClick={e => { if (e.target === e.currentTarget) schliessen(); }}>
      <div className="aktion-fenster" role="dialog" aria-modal="true" aria-label={t.aktion.titel}>
        <button type="button" className="aktion-zu" onClick={schliessen} aria-label={t.aktion.zu}><X size={18} /></button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {a.bild && <img src={a.bild} alt="" data-bild="aktion" />}
        <div className="aktion-inhalt">
          <h2 className="display-h text-2xl text-[var(--fg)]" data-t="aktion.titel">{t.aktion.titel}</h2>
          <p className="text-[var(--fg-muted)] leading-relaxed" data-t="aktion.text">{t.aktion.text}</p>
          {knopf}
        </div>
      </div>
    </div>
  );
}
