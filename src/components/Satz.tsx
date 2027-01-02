"use client";
import { useSprache } from "@/lib/sprache";
import { textTeile } from "@/lib/oeffentlich";

// Ein laengerer Text, in dem der Gestalter Woerter verlinken oder fett setzen
// kann: [Wort](Adresse) und **fett**. Dasselbe HTML baut functions/index.js
// (textHtml). Nur in der Vorschau steht die Rohfassung dabei.
export default function Satz({ k, text, className = "" }: { k: string; text: string; className?: string }) {
  const { halten } = useSprache(), teile = textTeile(text);
  return (
    <p className={`satz ${className}`} data-t={k} data-roh={halten ? text : undefined}>
      {teile.every(x => !x.fett && !x.href) ? teile.map(x => x.t).join("") : teile.map((x, i) => (x.fett
        ? <strong key={i}>{x.t}</strong>
        : x.href ? <a key={i} href={x.href} {...(x.fremd ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{x.t}</a> : x.t))}
    </p>
  );
}
