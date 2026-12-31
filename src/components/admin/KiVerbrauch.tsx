"use client";
import { useEffect, useRef, type ReactNode } from "react";

// Was die KI-Funktionen kosten: die Karte im Monitoring. Gezaehlt wird bei
// jedem Aufruf (functions/_lib/ki-verbrauch.js). Die Karte zeigt Monate, die
// Summe fuer den gewaehlten Zeitraum steht oben in der Kachel.

type Betrag = { kosten: number; aufrufe: number };
type Zweck = Betrag & { id: string; name: string };
export type KiVerbrauch = {
  ok?: boolean; fehler?: string; waehrung: "EUR" | "USD"; kurs: { tag: string; usdJeEuro: number } | null; seit: string | null;
  heute: Betrag; zeitraum: Betrag; monate: (Betrag & { monat: string })[];
  monat: Betrag & { monat: string; dollar?: number; ohnePreis: number; bereiche: Zweck[]; tage: (Betrag & { tag: string; bereiche: Zweck[] })[] };
};

// Unter einem Cent steht das auch so da – „0,00 €“ saehe nach nichts aus.
export function geld(n: number, waehrung: string = "EUR") {
  if (n > 0 && n < 0.01) return `< ${(0.01).toLocaleString("de-DE", { style: "currency", currency: waehrung })}`;
  return n.toLocaleString("de-DE", { style: "currency", currency: waehrung });
}
const aufrufe = (n: number) => `${n.toLocaleString("de-DE")} ${n === 1 ? "Aufruf" : "Aufrufe"}`;
const monatName = (m: string) => new Date(m + "-15T12:00:00Z").toLocaleDateString("de-DE", { month: "long", year: "numeric" });
const kurz = (t: string) => `${t.slice(8, 10)}.${t.slice(5, 7)}.`;

export function KiKarte({ ki, info }: { ki: KiVerbrauch; info: (text: string) => ReactNode }) {
  const karte = useRef<HTMLElement>(null);
  // Die Karte entsteht erst mit den Zahlen – der Sprung aus der Uebersicht (#ki) kommt dann von hier.
  useEffect(() => { if (location.hash === "#ki") karte.current?.scrollIntoView({ block: "start", behavior: "instant" }); }, []);
  const m = ki.monat, g = (n: number) => geld(n, ki.waehrung);
  const d = new Date(m.monat + "-15T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() - 1);
  const davorId = d.toISOString().slice(0, 7), davor = ki.monate.find(x => x.monat === davorId), gezaehlt = !!ki.seit && ki.seit <= davorId;
  const hoch = Math.max(0.000001, ...m.tage.map(t => t.kosten));
  const schritt = Math.ceil(m.tage.length / 8);   // hoechstens acht Beschriftungen, der letzte Tag immer
  const erklaerung = "Gerechnet aus der Textmenge jedes Aufrufs und den Listenpreisen von Anthropic, ohne Steuer. Maßgeblich ist die Abrechnung dort. "
    + (ki.kurs
      ? `Anthropic rechnet in US-Dollar ab${m.dollar ? ` (dieser Monat: ${geld(m.dollar, "USD")})` : ""}; jeder Tag steht zum Kurs der Europäischen Zentralbank, zuletzt 1 $ = ${(1 / ki.kurs.usdJeEuro).toLocaleString("de-DE", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} €.`
      : "Der Euro-Kurs ist gerade nicht abrufbar, deshalb US-Dollar.");

  return (
    <section className="mon-block mon-ki" id="ki" ref={karte}>
      <h2>KI-Verbrauch{info(erklaerung)}</h2>
      <div className="mon-ki-oben">
        <div><span>Heute</span><b>{g(ki.heute.kosten)}</b><small>{ki.heute.aufrufe ? aufrufe(ki.heute.aufrufe) : "kein Aufruf"}</small></div>
        <div><span>Dieser Monat</span><b>{g(m.kosten)}</b><small>{monatName(m.monat)}{m.aufrufe ? ` · ${aufrufe(m.aufrufe)}` : ""}</small></div>
        <div><span>Letzter Monat</span><b>{davor ? g(davor.kosten) : gezaehlt ? g(0) : "–"}</b><small>{davor ? `${monatName(davorId)} · ${aufrufe(davor.aufrufe)}` : gezaehlt ? "kein Aufruf" : "noch nicht gezählt"}</small></div>
      </div>
      {m.aufrufe > 0 ? (
        <div className="mon-zwei">
          <div>
            <h3>Wofür</h3>
            <ul className="mon-liste">{m.bereiche.map(b => <li key={b.id}><span className="mon-liste-name">{b.name}</span><span className="mon-liste-wert">{g(b.kosten)}<small>{aufrufe(b.aufrufe)}</small></span></li>)}</ul>
          </div>
          <div>
            <h3>Pro Tag</h3>
            <div className="mon-balken">
              {m.tage.map((t, i) => (
                <div key={t.tag} className="mon-balken-spalte" tabIndex={0} aria-label={`${kurz(t.tag)}: ${g(t.kosten)}, ${aufrufe(t.aufrufe)}`}>
                  <div className="mon-balken-flaeche">
                    <div className="mon-balken-wert" style={{ height: `${Math.round((t.kosten / hoch) * 100)}%` }}>
                      <span className="mon-balken-blase"><b>{kurz(t.tag)} · {g(t.kosten)}</b>{t.bereiche.map(b => <i key={b.id}><span>{b.name}</span><span>{g(b.kosten)}</span></i>)}</span>
                    </div>
                  </div>
                  <span className="mon-balken-tag">{(m.tage.length - 1 - i) % schritt ? "\u00a0" : kurz(t.tag)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : <p className="mon-leer">In diesem Monat noch kein Aufruf.</p>}
      {ki.monate.length > 0 && <>
        <h3 style={{ marginTop: 22 }}>Frühere Monate</h3>
        <ul className="mon-liste">{ki.monate.map(x => <li key={x.monat}><span className="mon-liste-name">{monatName(x.monat)}</span><span className="mon-liste-wert">{g(x.kosten)}<small>{aufrufe(x.aufrufe)}</small></span></li>)}</ul>
      </>}
      {m.ohnePreis > 0 && <p className="mon-notiz">{aufrufe(m.ohnePreis)} über ein Modell ohne hinterlegten Preis. Sie fehlen in der Summe.</p>}
    </section>
  );
}
