"use client";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { TEXTE, type Sprache, type Texte } from "./texte";
import { BILDER, LINKS, textMischen } from "./oeffentlich";
import type { SeitenLink, Stand } from "./gestaltung";

// Zwei Dinge fuer die ganze Startseite: die Sprache und die Gestaltung.
//
// Sprache: lebt im Browser (localStorage), Vorgabe Deutsch. Beim ersten
// Besuch zaehlt die Browsersprache, sofern wir sie haben. Die Seite ist
// statisch – ein Wechsel tauscht nur die Texte, nichts wird neu geladen.
//
// Gestaltung: was im Adminbereich unter „Website“ geaendert wurde. Der Server
// (functions/index.js) legt den Stand als window.__AIY in die Seite und hat
// ihn im HTML schon eingesetzt – React beginnt deshalb mit demselben Stand,
// und beim Laden springt nichts. Im Gestalter selbst (Vorschau mit
// ?gestalten) kommen Entwuerfe von dort herein (components/Gestalten.tsx).

const SCHLUESSEL = "aiy-sprache";

type Mitgabe = { stand?: Stand; seiten?: SeitenLink[]; aktion?: string };
declare global { interface Window { __AIY?: Mitgabe } }

type Wert = {
  sprache: Sprache; setSprache: (s: Sprache) => void; t: Texte;
  stand: Stand; setStand: (s: Stand) => void; seiten: SeitenLink[]; setSeiten: (l: SeitenLink[]) => void;
  aktion: string; setAktion: (anlass: string) => void;            // welche Aktion sich zeigt, sonst leer
  halten: boolean; setHalten: (an: boolean) => void;              // im Gestalter steht der Startbereich still
  effekt: boolean; setEffekt: (an: boolean) => void;              // Effekte lassen sich dort abschalten
};
const Kontext = createContext<Wert>({
  sprache: "de", setSprache: () => {}, t: TEXTE.de, stand: {}, setStand: () => {}, seiten: [], setSeiten: () => {},
  aktion: "", setAktion: () => {}, halten: false, setHalten: () => {}, effekt: true, setEffekt: () => {},
});

const mitgabe = (): Mitgabe => (typeof window !== "undefined" && window.__AIY) || {};

function erkennen(): Sprache {
  try {
    const merk = localStorage.getItem(SCHLUESSEL);
    if (merk === "de" || merk === "en" || merk === "es") return merk;
    const nav = (navigator.language || "").slice(0, 2).toLowerCase();
    if (nav === "en" || nav === "es") return nav;
  } catch {}
  return "de";
}

export function SpracheProvider({ children }: { children: ReactNode }) {
  const [sprache, setSpracheRoh] = useState<Sprache>("de");
  const [stand, setStand] = useState<Stand>(() => mitgabe().stand || {});
  const [seiten, setSeiten] = useState<SeitenLink[]>(() => mitgabe().seiten || []);
  const [aktion, setAktion] = useState<string>(() => mitgabe().aktion || "");
  const [halten, setHalten] = useState(false);
  const [effekt, setEffekt] = useState(true);

  // Im Gestalter bestimmt die Verwaltung die Sprache, nicht der Browser.
  useEffect(() => { if (!/[?&]gestalten\b/.test(window.location.search)) setSpracheRoh(erkennen()); }, []);
  useEffect(() => { document.documentElement.lang = sprache; }, [sprache]);

  const setSprache = (s: Sprache) => {
    setSpracheRoh(s);
    try { localStorage.setItem(SCHLUESSEL, s); } catch {}
  };
  const t = useMemo(() => textMischen(TEXTE[sprache], stand.texte?.[sprache]), [sprache, stand]);

  return (
    <Kontext.Provider value={{ sprache, setSprache, t, stand, setStand, seiten, setSeiten, aktion, setAktion, halten, setHalten, effekt, setEffekt }}>
      {children}
    </Kontext.Provider>
  );
}

export const useSprache = () => useContext(Kontext);

const GEBAUT = new Map(BILDER.map(b => [b.slot, b.bild]));
const ZIEL = new Map(LINKS.map(l => [l.id, l.standard]));
// Bei neuen Screenshots hochzaehlen, sonst zeigt der Browser noch die alten.
const BILD_STAND = 5;

// Bild und Link einer Stelle: das selbst gewaehlte, sonst das gebaute.
export function useBild() {
  const { stand } = useSprache();
  return (slot: string) => {
    const eigen = stand.bilder?.[slot];
    return { src: eigen || `${GEBAUT.get(slot)}?v=${BILD_STAND}`, "data-bild": slot };
  };
}
export function useLink() {
  const { stand } = useSprache();
  return (id: string) => stand.links?.[id] || ZIEL.get(id) || "#";
}
export function useSichtbar() {
  const { stand } = useSprache();
  return (abschnitt: string) => !stand.abschnitte?.aus?.includes(abschnitt);
}
