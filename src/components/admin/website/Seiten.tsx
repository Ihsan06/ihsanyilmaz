"use client";
import { useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink, Plus, Trash2 } from "lucide-react";
import { neueId } from "@/lib/bausteine";
import type { RechtArt, Stand } from "@/lib/gestaltung";
import { MAX_MENUE, RECHT, type Inhalt, type Seite, type Teil } from "@/lib/seiten";
import { Schalter, Wahl } from "./bausteine";
import Baukasten, { Zielfeld, type Zielwahl } from "./Baukasten";
import BildWahl from "./BildWahl";

// Reiter „Seiten“: eigene Unterseiten unter /website/<name> sowie Impressum und
// Datenschutz. Was hier offen ist, zeigt die Vorschau beim Tippen mit.
// Gespeichert wird mit dem Knopf unter der Vorschau.

export const RECHTSSEITEN: { wert: string; art: RechtArt }[] = [{ wert: "!impressum", art: "impressum" }, { wert: "!datenschutz", art: "datenschutz" }];
const ANSICHT = [{ wert: "schmal", name: "Schmal" }, { wert: "normal", name: "Normal" }, { wert: "breit", name: "Breit" }];

export default function Seiten({ seiten, offen, oeffnen, neu, arbeit, bearbeiten, loeschen, stand, aendern, baustein, setBaustein, ziele }: {
  seiten: Seite[]; offen: string; oeffnen: (slug: string) => void; neu: () => void;
  arbeit: Seite | null; bearbeiten: (fn: (s: Seite) => void, gruppe?: string) => void; loeschen: () => void;
  stand: Stand; aendern: (fn: (s: Stand) => void, gruppe?: string) => void; baustein: string; setBaustein: (id: string) => void; ziele: Zielwahl[];
}) {
  const recht = RECHTSSEITEN.find(r => r.wert === offen)?.art;
  if (recht) {
    const eigen = stand.recht?.[recht], liste = eigen?.bausteine || RECHT[recht].bausteine;
    return (
      <>
        <Kopf adresse={"/" + recht} name={RECHT[recht].titel} zu={() => oeffnen("")} />
        {eigen
          ? <><p className="gst-hinweis">Eigene Fassung. Änderungen am gebauten Text kommen hier nicht mehr automatisch dazu.</p><button type="button" className="gst-knopf gst-unten" onClick={() => { aendern(s => { delete s.recht![recht]; }); setBaustein(""); }}>Wie gebaut</button></>
          : <p className="gst-hinweis">Gebauter Text. Nur auf Deutsch.</p>}
        <Baukasten liste={liste} ohneUhr offen={baustein} oeffnen={setBaustein} ziele={ziele}
          aendern={(fn, gruppe) => aendern(s => { const alle = (s.recht ??= {}); fn((alle[recht] ??= { bausteine: structuredClone(RECHT[recht].bausteine) }).bausteine); }, gruppe && `recht:${gruppe}`)} />
      </>
    );
  }
  if (arbeit) return <Bearbeiten key={arbeit.slug} {...{ seiten, arbeit, bearbeiten, loeschen, baustein, setBaustein, ziele }} zu={() => oeffnen("")} />;
  return (
    <>
      <p className="gst-hinweis">Eigene Seiten, zum Beispiel „Websites für Cafés“. Sichtbare stehen in der Fußzeile.</p>
      <ul className="gst-abschnitte">{seiten.map(s => <li key={s.slug}><button type="button" className="gst-name" onClick={() => oeffnen(s.slug)}>{s.titel}<small>/website/{s.slug}</small></button><em>{!s.sichtbar ? "unsichtbar" : s.inhalt.menue ? "im Menü" : "sichtbar"}</em></li>)}</ul>
      <button type="button" className="gst-knopf voll" onClick={neu}><Plus size={15} /> Neue Seite</button>
      <h3 className="gst-titel">Rechtliches</h3>
      <ul className="gst-abschnitte">{RECHTSSEITEN.map(r => <li key={r.art}><button type="button" className="gst-name" onClick={() => oeffnen(r.wert)}>{RECHT[r.art].titel}</button><em>{stand.recht?.[r.art] ? "eigene Fassung" : ""}</em></li>)}</ul>
    </>
  );
}

function Kopf({ adresse, name, zu }: { adresse: string; name: string; zu: () => void }) {
  return (
    <div className="gst-auswahlkopf"><div><small>{adresse}</small><b>{name}</b></div>
      <a className="gst-klein" href={adresse} target="_blank" rel="noopener noreferrer" aria-label="Seite öffnen"><ExternalLink size={15} /></a>
      <button type="button" className="gst-klein" onClick={zu} aria-label="Zur Liste">✕</button></div>
  );
}

function Bearbeiten({ seiten, arbeit, bearbeiten, loeschen, baustein, setBaustein, ziele, zu }: {
  seiten: Seite[]; arbeit: Seite; bearbeiten: (fn: (s: Seite) => void, gruppe?: string) => void; loeschen: () => void; baustein: string; setBaustein: (id: string) => void; ziele: Zielwahl[]; zu: () => void;
}) {
  const [bild, setBild] = useState(false);
  const i = arbeit.inhalt, imMenue = seiten.filter(s => s.sichtbar && s.inhalt.menue && s.slug !== arbeit.slug).length;
  const setz = (neu: Partial<Inhalt>, gruppe?: string) => bearbeiten(s => { Object.assign(s.inhalt, neu); }, gruppe);
  const teil = (id: string, fn: (t: Teil) => void, gruppe?: string) => bearbeiten(s => { const t = s.inhalt.teile.find(x => x.id === id); if (t) fn(t); }, gruppe);
  const tausch = <T,>(l: T[], n: number, um: number) => { if (l[n + um]) [l[n], l[n + um]] = [l[n + um], l[n]]; };
  const feld = (k: "eyebrow" | "titel" | "lead" | "knopf" | "seo_titel" | "seo_text", name: string, max: number, reihen = 1) => (
    <label className="gst-block">{name}{reihen > 1 ? <textarea className="gst-feld" rows={reihen} maxLength={max} value={i[k]} onChange={e => setz({ [k]: e.target.value }, k)} /> : <input className="gst-feld" maxLength={max} value={i[k]} onChange={e => setz({ [k]: e.target.value }, k)} />}</label>
  );
  return (
    <>
      <Kopf adresse={"/website/" + arbeit.slug} name={arbeit.titel || "Ohne Namen"} zu={zu} />
      <div className="gst-zeile gst-kopf"><span>Sichtbar</span><Schalter an={arbeit.sichtbar} aendern={an => bearbeiten(s => { s.sichtbar = an; })} titel="Sichtbar" /></div>
      <div className="gst-zeile gst-kopf"><span>Im Menü</span><Schalter an={i.menue} gesperrt={!i.menue && imMenue >= MAX_MENUE} aendern={menue => setz({ menue })} titel="Im Menü" /></div>
      {!i.menue && imMenue >= MAX_MENUE && <p className="gst-hinweis">Im Menü ist Platz für {MAX_MENUE} eigene Seiten.</p>}
      <label className="gst-block">Name in Menü und Fußzeile<input className="gst-feld" value={arbeit.titel} maxLength={40} onChange={e => bearbeiten(s => { s.titel = e.target.value; }, "name")} /></label>

      <details className="gst-gruppe" open><summary>Anfang der Seite</summary>
        {feld("eyebrow", "Kleine Zeile", 60)}{feld("titel", "Überschrift", 110)}{feld("lead", "Einleitung", 600, 4)}
        <div className="gst-reihe">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {i.bild && <img src={i.bild} alt="" className="gst-daumen" />}
          <button type="button" className="gst-knopf" onClick={() => setBild(true)}>{i.bild ? "Foto ändern" : "Foto wählen"}</button>
          {i.bild && <button type="button" className="gst-knopf" onClick={() => setz({ bild: "" })}>Entfernen</button>}
        </div>
        <div className="gst-zeile gst-kopf"><span>Knopf oben und am Ende</span><Schalter an={!!i.knopf} aendern={an => setz({ knopf: an ? "Projekt anfragen" : "" })} titel="Knopf zeigen" /></div>
        {i.knopf && <>{feld("knopf", "Aufschrift", 50)}<Zielfeld wert={i.ziel} setzen={(ziel, tippt) => setz({ ziel }, tippt ? "ziel" : undefined)} ziele={ziele} /></>}
      </details>

      {i.teile.map((t, n) => (
        <details key={t.id} className="gst-gruppe" open={t.bausteine.some(b => b.id === baustein) || undefined}><summary>Abschnitt {n + 1}<small>{t.bausteine.find(b => b.art === "titel")?.x}</small></summary>
          <div className="gst-reihe eng">
            <button type="button" className="gst-klein" disabled={!n} aria-label="Abschnitt nach oben" onClick={() => bearbeiten(s => tausch(s.inhalt.teile, n, -1))}><ChevronUp size={16} /></button>
            <button type="button" className="gst-klein" disabled={n === i.teile.length - 1} aria-label="Abschnitt nach unten" onClick={() => bearbeiten(s => tausch(s.inhalt.teile, n, 1))}><ChevronDown size={16} /></button>
            <label className="gst-haken"><input type="checkbox" checked={t.heller} onChange={e => teil(t.id, x => { x.heller = e.target.checked; })} /> Hellerer Grund</label>
            <span className="gst-luft" />
            <button type="button" className="gst-klein" aria-label="Abschnitt entfernen" onClick={() => bearbeiten(s => { s.inhalt.teile.splice(n, 1); })}><Trash2 size={14} /></button>
          </div>
          <Wahl titel="Breite" wert={t.breite} werte={ANSICHT} aendern={b => teil(t.id, x => { x.breite = b as Teil["breite"]; })} />
          <Baukasten liste={t.bausteine} ohneUhr aendern={(fn, gruppe) => teil(t.id, x => fn(x.bausteine), gruppe)} offen={baustein} oeffnen={setBaustein} ziele={ziele} />
        </details>
      ))}
      {i.teile.length < 12 && <button type="button" className="gst-knopf gst-abstand" onClick={() => {
        const b = neueId(); bearbeiten(s => { s.inhalt.teile.push({ id: neueId(), breite: "normal", heller: !s.inhalt.teile[s.inhalt.teile.length - 1]?.heller, bausteine: [{ id: b, art: "titel", x: "Überschrift" }, { id: neueId(), art: "text", x: "Text" }] }); }); setBaustein(b);
      }}><Plus size={15} /> Abschnitt</button>}

      <details className="gst-gruppe gst-abstand"><summary>Häufige Fragen<small>{i.fragen.length || ""}</small></summary>
        {i.fragen.map((f, n) => (
          <div key={n} className="gst-kasten">
            <div className="gst-kopf"><span>Frage {n + 1}</span>
              <button type="button" className="gst-klein" disabled={!n} aria-label="Frage nach oben" onClick={() => bearbeiten(s => tausch(s.inhalt.fragen, n, -1))}><ChevronUp size={15} /></button>
              <button type="button" className="gst-klein" aria-label="Frage entfernen" onClick={() => bearbeiten(s => { s.inhalt.fragen.splice(n, 1); })}><Trash2 size={14} /></button></div>
            <input className="gst-feld" value={f.frage} placeholder="Frage" aria-label="Frage" maxLength={160} onChange={e => bearbeiten(s => { s.inhalt.fragen[n].frage = e.target.value; }, `frage${n}`)} />
            <textarea className="gst-feld" rows={3} value={f.antwort} placeholder="Antwort" aria-label="Antwort" maxLength={900} onChange={e => bearbeiten(s => { s.inhalt.fragen[n].antwort = e.target.value; }, `antwort${n}`)} />
          </div>
        ))}
        {i.fragen.length < 12 && <button type="button" className="gst-knopf" onClick={() => bearbeiten(s => { s.inhalt.fragen.push({ frage: "", antwort: "" }); })}><Plus size={15} /> Frage</button>}
      </details>
      <details className="gst-gruppe"><summary>Für Google</summary>{feld("seo_titel", "Titel im Suchergebnis", 70)}{feld("seo_text", "Beschreibung", 170, 3)}</details>
      <button type="button" className="gst-knopf gst-abstand" onClick={loeschen}><Trash2 size={14} /> Seite löschen</button>
      {bild && <BildWahl titel="Foto der Seite" formate form={16 / 10} zu={() => setBild(false)} fertig={p => { setz({ bild: p }); setBild(false); }} />}
    </>
  );
}
