"use client";
import { useEffect, useMemo, useRef } from "react";
import { useSprache } from "@/lib/sprache";
import { eigenerInnen, eigenerKlasse, zaehlerStarten } from "@/lib/bausteine";
import type { Eigener } from "@/lib/gestaltung";

// Selbst gebaute Abschnitte (Admin → Website → Aufbau). Sie stehen im HTML
// hinter den gebauten, die Reihenfolge macht das CSS. Dasselbe HTML setzt der
// Server ein (functions/index.js).
export default function Eigene() {
  const { stand } = useSprache(), weg = stand.abschnitte?.aus || [];
  return <>{(stand.eigene || []).filter(e => !weg.includes(e.id)).map(e => <Abschnitt key={e.id} e={e} />)}</>;
}

function Abschnitt({ e }: { e: Eigener }) {
  const { stand, sprache, halten } = useSprache(), ref = useRef<HTMLElement>(null);
  // Als festes Objekt: React setzt das HTML sonst bei jedem Zeichnen neu, und der Countdown faengt von vorn an.
  const texte = sprache === "de" ? undefined : stand.texte?.[sprache];
  const html = useMemo(() => ({ __html: eigenerInnen(e, { sprache, texte, entwurf: halten }) }), [e, sprache, texte, halten]);
  useEffect(() => (ref.current ? zaehlerStarten(ref.current) : undefined), [html]);
  return <section id={e.id} className={eigenerKlasse} ref={ref} dangerouslySetInnerHTML={html} />;
}
