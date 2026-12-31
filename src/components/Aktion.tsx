"use client";
import { useEffect, useState, type ComponentType } from "react";
import { useSprache } from "@/lib/sprache";

// Laeuft gerade eine Aktion, laedt das hier ihr Fenster (AktionFenster.tsx)
// samt Effekt nach. Ohne Aktion laden Besucher davon nichts. Welche laeuft,
// entscheidet der Server (functions/index.js).
export default function Aktion() {
  const { aktion } = useSprache();
  const [Teil, setTeil] = useState<ComponentType<{ anlass: string }> | null>(null);
  useEffect(() => { if (aktion) import("./AktionFenster").then(m => setTeil(() => m.default)); }, [aktion]);
  return aktion && Teil ? <Teil key={aktion} anlass={aktion} /> : null;
}
