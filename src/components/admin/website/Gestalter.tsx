"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Monitor, Tablet, Smartphone, Maximize2, Minimize2, Undo2, Redo2, History, ExternalLink } from "lucide-react";
import { api } from "../AdminShell";
import { ABSCHNITTE, AKTION_STANDARD, BILDER, aktionLaeuft, flach, gestaltungCss, heuteBerlin, stelleName, warnungen, type Stand, type Stelle } from "@/lib/gestaltung";
import { TEXTE, type Sprache } from "@/lib/texte";
import { useGestaltung } from "./zustand";
import { Fenster } from "./bausteine";
import Assistent from "./Assistent";
import Design from "./Design";
import Aufbau, { verschieben } from "./Aufbau";
import Auswahl from "./Auswahl";
import Seiten, { type Seite } from "./Seiten";
import BildWahl from "./BildWahl";

// Admin → Website: links die echte Seite, rechts die Einstellungen. Die
// Vorschau laeuft mit /?gestalten in einem Rahmen; geredet wird ueber
// postMessage (Gegenstueck: src/components/Gestalten.tsx).

export type Ziel = { art: "text" | "bild" | "abschnitt"; k: string; grundPx?: number; abschnitt?: string };   // grundPx: Schriftgroesse bei 100 %
const GERAETE = { rechner: { name: "Rechner", b: 1280, icon: Monitor }, tablet: { name: "Tablet", b: 820, icon: Tablet }, handy: { name: "Handy", b: 390, icon: Smartphone } };
const REITER = [["assistent", "Assistent"], ["design", "Design"], ["aufbau", "Aufbau"], ["auswahl", "Auswahl"], ["seiten", "Seiten"]] as const;
type Reiter = (typeof REITER)[number][0];

const NAMEN: Record<string, string> = {
  ...Object.fromEntries(Object.keys(flach(TEXTE.de)).map(p => ["text:" + p, stelleName(p).name])),
  ...Object.fromEntries(TEXTE.de.projekte.eintraege.map((e, i) => [`text:projekte.eintraege.${i}`, "Karte"])),
  ...Object.fromEntries(TEXTE.de.ueber.vorteile.map((e, i) => [`text:ueber.vorteile.${i}`, "Karte"])),
  ...Object.fromEntries(BILDER.map(b => ["bild:" + b.slot, "Bild: " + b.titel])), "bild:aktion": "Bild der Aktion",
  ...Object.fromEntries(ABSCHNITTE.map(a => ["abschnitt:" + a.id, a.titel])),
};

export default function Gestalter() {
  const g = useGestaltung();
  const { entwurf, rein, aendern } = g;
  const [reiter, setReiter] = useState<Reiter>("assistent");
  const [sprache, setSprache] = useState<Sprache>("de");
  const [geraet, setGeraet] = useState<keyof typeof GERAETE>(() => (window.innerWidth < 700 ? "handy" : "rechner"));
  const [gross, setGross] = useState(false);
  const [wahl, setWahl] = useState<Ziel | null>(null);
  const [vorschlag, setVorschlag] = useState<Stand | null>(null);
  const [aktionZeigen, setAktionZeigen] = useState(false);
  const [bildFuer, setBildFuer] = useState<string | null>(null);
  const [verlauf, setVerlauf] = useState(false);
  const [bereit, setBereit] = useState(false);
  const [seiten, setSeiten] = useState<Seite[]>([]);
  const [seite, setSeite] = useState("");            // "" = Startseite, sonst Slug
  const [seitenStand, setSeitenStand] = useState(0); // hochzaehlen = Rahmen neu laden
  const rahmen = useRef<HTMLIFrameElement>(null);
  const [flaeche, setFlaeche] = useState<HTMLDivElement | null>(null);   // erst nach dem Laden da
  const [mass, setMass] = useState({ b: 900, h: 640 });

  const zeigt = vorschlag || rein;
  const senden = useCallback((d: object) => rahmen.current?.contentWindow?.postMessage(d, window.location.origin), []);

  useEffect(() => { api("/api/admin/gestaltung/seiten").then(d => setSeiten(d.seiten)).catch(() => {}); }, []);

  useEffect(() => {
    if (!bereit || seite) return;
    senden({ aiy: "stand", stand: zeigt, css: gestaltungCss(zeigt, { entwurf: true }), sprache, aktion: aktionZeigen });
  }, [bereit, seite, zeigt, sprache, aktionZeigen, senden]);

  const waehlen = useCallback((z: Ziel | null, zeigen = true) => {
    setWahl(z);
    if (z) setReiter("auswahl");
    if (zeigen) senden({ aiy: "waehlen", art: z?.art ?? null, k: z?.k ?? "" });
  }, [senden]);

  // ─── Aenderungen, die von beiden Seiten kommen ───
  const text = useCallback((k: string, wert: string, sp: Sprache = sprache) => aendern(s => {
    const t = (s.texte ??= {}), l = (t[sp] ??= {});
    if (wert === flach(TEXTE[sp])[k]) delete l[k]; else l[k] = wert;
  }, "text:" + k), [aendern, sprache]);
  const stelle = useCallback((k: string, neu: Partial<Stelle>, gruppe?: string) => aendern(s => {
    const alle = (s.stellen ??= {}), z = { ...alle[k], ...neu };
    for (const x of Object.keys(z) as (keyof Stelle)[]) if (z[x] === undefined) delete z[x];
    if (Object.keys(z).length) alle[k] = z; else delete alle[k];
  }, gruppe ?? "stelle:" + k), [aendern]);

  const hoeren = useRef<(d: Record<string, unknown>) => void>(() => {});
  useEffect(() => {
    const grundPx = (d: Record<string, unknown>) => Number(d.px) * 100 / (zeigt.stellen?.[String(d.k)]?.groesse ?? 100);
    hoeren.current = d => {
      if (d.aiy === "bereit") { setBereit(true); senden({ aiy: "namen", namen: NAMEN }); return; }
      if (d.aiy === "text") text(String(d.k), String(d.wert));
      if (d.aiy === "wahl") waehlen({ art: d.art as Ziel["art"], k: String(d.k), grundPx: grundPx(d), abschnitt: String(d.abschnitt || "") }, false);
      if (d.aiy === "mass") setWahl(w => (w && w.k === d.k ? { ...w, grundPx: grundPx(d) } : w));
      if (d.aiy === "taste") {
        if (d.name === "speichern") g.speichern();
        if (d.name === "zurueck") g.rueckgaengig();
        if (d.name === "vor") g.wiederholen();
        if (d.name === "esc") setWahl(null);
      }
      if (d.aiy === "befehl") {
        const k = String(d.k), info = ABSCHNITTE.find(a => a.id === k);
        if (d.name === "groesse") { const neu = Math.min(300, Math.max(40, (entwurf.stellen?.[k]?.groesse ?? 100) + Number(d.um))); stelle(k, { groesse: neu === 100 ? undefined : neu }); }
        if (d.name === "bild") setBildFuer(k);
        if (d.name === "aus" && d.art === "text") stelle(k, { aus: entwurf.stellen?.[k]?.aus ? undefined : true });
        if (d.name === "aus" && d.art === "abschnitt") {
          if (!info || info.fest) g.setMeldung({ art: "fehler", text: `„${info?.titel}“ bleibt immer sichtbar.` });
          else { aendern(s => { const a = (s.abschnitte ??= {}); a.aus = [...(a.aus || []), k]; }); waehlen(null); setReiter("aufbau"); }
        }
        if ((d.name === "hoch" || d.name === "runter") && info && !info.oben) aendern(s => verschieben(s, k, d.name === "hoch" ? -1 : 1));
      }
    };
  });
  useEffect(() => {
    const m = (e: MessageEvent) => { if (e.origin === window.location.origin && e.source === rahmen.current?.contentWindow && e.data?.aiy) hoeren.current(e.data); };
    window.addEventListener("message", m);
    return () => window.removeEventListener("message", m);
  }, []);

  // Tasten in der Verwaltung selbst
  useEffect(() => {
    const t = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) { if (e.key === "Escape" && gross && !document.querySelector("dialog[open]")) setGross(false); return; }
      const k = e.key.toLowerCase(), imFeld = /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName) && (e.target as HTMLInputElement).type !== "range";
      if (k === "s") { e.preventDefault(); g.speichern(); }
      if (k === "z" && !imFeld) { e.preventDefault(); if (e.shiftKey) g.wiederholen(); else g.rueckgaengig(); }
    };
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  });

  // Vorschau auf die Breite einpassen
  useEffect(() => {
    if (!flaeche) return;
    const o = new ResizeObserver(([e]) => setMass({ b: e.contentRect.width, h: e.contentRect.height }));
    o.observe(flaeche);
    return () => o.disconnect();
  }, [flaeche]);
  const breite = GERAETE[geraet].b, faktor = Math.min(1, mass.b / breite), hinweise = useMemo(() => warnungen(zeigt), [zeigt]);

  const bildSetzen = (slot: string, pfad: string | undefined) => aendern(s => {
    if (slot === "aktion") { s.aktion = { ...AKTION_STANDARD, ...s.aktion, bild: pfad || "" }; return; }
    if (slot.startsWith("grund:")) { const id = slot.slice(6), z = ((s.grund ??= {})[id] ??= {}); if (pfad) z.foto = pfad; else delete z.foto; return; }
    const b = (s.bilder ??= {}); if (pfad) b[slot] = pfad; else delete b[slot];
  });
  const slot = BILDER.find(b => b.slot === bildFuer);
  const aktionAktiv = aktionLaeuft(rein.aktion, heuteBerlin());

  if (!g.server) return <p className="gst-hinweis">{g.meldung?.text || "Wird geladen…"}</p>;
  return (
    <div className={`gst ${gross ? "gross" : ""}`}>
      <section className="gst-links" aria-label="Vorschau">
        <div className="gst-leiste">
          <div className="gst-wahl schmal" role="radiogroup" aria-label="Gerät">
            {(Object.keys(GERAETE) as (keyof typeof GERAETE)[]).map(k => { const { icon: I, name } = GERAETE[k]; return <button key={k} type="button" role="radio" aria-checked={geraet === k} onClick={() => setGeraet(k)} title={name} aria-label={name}><I size={16} /></button>; })}
          </div>
          <div className="gst-wahl schmal" role="radiogroup" aria-label="Sprache">
            {(["de", "en", "es"] as Sprache[]).map(s => <button key={s} type="button" role="radio" aria-checked={sprache === s} onClick={() => setSprache(s)}>{s.toUpperCase()}</button>)}
          </div>
          <select className="gst-feld gst-seitenwahl" value={seite} onChange={e => { setSeite(e.target.value); setBereit(false); setWahl(null); }} aria-label="Seite">
            <option value="">Startseite</option>
            {seiten.map(s => <option key={s.slug} value={s.slug}>{s.titel}{s.sichtbar ? "" : " (unsichtbar)"}</option>)}
          </select>
          <span className="gst-luft" />
          <a className="gst-knopf nur" href={seite ? `/website/${seite}` : "/"} target="_blank" rel="noopener noreferrer" title="Website öffnen" aria-label="Website öffnen"><ExternalLink size={16} /></a>
          <button type="button" className="gst-knopf" onClick={() => setGross(!gross)}>{gross ? <><Minimize2 size={15} /> Verkleinern</> : <><Maximize2 size={15} /> Groß</>}</button>
        </div>
        <div className={`gst-flaeche ${geraet}`} ref={setFlaeche}>
          <iframe key={seite + seitenStand} ref={rahmen} src={seite ? `/website/${seite}` : "/?gestalten=1"} title="Vorschau der Website"
            style={{ width: breite, height: mass.h / faktor, transform: `scale(${faktor})`, left: Math.max(0, (mass.b - breite * faktor) / 2) }} />
        </div>
        {vorschlag && <p className="gst-band">Die Vorschau zeigt den Vorschlag des Assistenten.</p>}
        {!vorschlag && hinweise.length > 0 && <p className="gst-band warnt">{hinweise[0]}{hinweise.length > 1 ? ` (+${hinweise.length - 1})` : ""}</p>}
        <div className="gst-leiste unten">
          <button type="button" className="gst-knopf voll" onClick={() => g.speichern()} disabled={!g.offen || g.laeuft || !!vorschlag}>{g.laeuft ? "Speichert…" : "Speichern"}</button>
          <button type="button" className="gst-knopf" onClick={g.verwerfen} disabled={!g.offen || g.laeuft}>Verwerfen</button>
          <button type="button" className="gst-knopf nur" onClick={g.rueckgaengig} disabled={!g.kannZurueck} title="Rückgängig" aria-label="Rückgängig"><Undo2 size={16} /></button>
          <button type="button" className="gst-knopf nur" onClick={g.wiederholen} disabled={!g.kannVor} title="Wiederholen" aria-label="Wiederholen"><Redo2 size={16} /></button>
          <span className={`gst-status ${g.meldung?.art === "fehler" ? "fehler" : ""}`} role="status">{g.offen ? "Nicht gespeichert" : g.meldung?.text || ""}{g.offen && g.meldung?.art === "fehler" ? ` – ${g.meldung.text}` : ""}</span>
          <button type="button" className="gst-knopf" onClick={() => setVerlauf(true)}><History size={15} /> Verlauf</button>
        </div>
      </section>

      <section className="gst-rechts" aria-label="Einstellungen">
        <div className="gst-reiter" role="tablist">
          {REITER.map(([k, n]) => <button key={k} type="button" role="tab" aria-selected={reiter === k} onClick={() => { setReiter(k); senden({ aiy: "waehlen", art: k === "design" || k === "aufbau" ? null : wahl?.art ?? null, k: wahl?.k ?? "" }); }}>{n}{k === "aufbau" && aktionAktiv && <i title="Eine Aktion läuft" />}</button>)}
        </div>
        <div className="gst-inhalt">
          {/* Der Assistent bleibt eingehaengt, damit eine laufende Antwort nicht verloren geht. */}
          <div hidden={reiter !== "assistent"} className="gst-chat-huelle">
            <Assistent stand={rein} wahl={wahl} verfuegbar={g.server.assistent} zeigen={setVorschlag}
              uebernehmen={s => { setVorschlag(null); g.setzen(s); }}
              seiteAnlegen={async (name, inhalt) => { const d = await api("/api/admin/gestaltung/seiten", { method: "POST", body: JSON.stringify({ titel: name, inhalt, sichtbar: false }) }); setSeiten(d.seiten); setSeite(d.slug); setBereit(false); setReiter("seiten"); }} />
          </div>
          {reiter === "design" && <Design stand={entwurf} aendern={aendern} />}
          {reiter === "aufbau" && <Aufbau stand={entwurf} aendern={aendern} sprache={sprache} text={text} waehlen={waehlen} aktionZeigen={aktionZeigen} setAktionZeigen={setAktionZeigen} bildWaehlen={setBildFuer} bildSetzen={bildSetzen} seiten={seiten} />}
          {reiter === "auswahl" && <Auswahl stand={entwurf} aendern={aendern} wahl={wahl} waehlen={waehlen} sprache={sprache} text={text} stelle={stelle} bildWaehlen={setBildFuer} bildSetzen={bildSetzen} />}
          {reiter === "seiten" && <Seiten key={seite} seiten={seiten} offen={seite} oeffnen={s => { setSeite(s); setBereit(false); }} geaendert={l => { setSeiten(l); setSeitenStand(n => n + 1); setBereit(false); }} />}
        </div>
      </section>

      {bildFuer && <BildWahl titel={slot ? `${slot.ort}: ${slot.titel}` : bildFuer === "aktion" ? "Bild der Aktion" : "Hintergrundfoto"} form={slot?.form ?? (bildFuer === "aktion" ? 16 / 9 : undefined)}
        zu={() => setBildFuer(null)} fertig={p => { bildSetzen(bildFuer, p); setBildFuer(null); }} />}

      {verlauf && (
        <Fenster titel="Verlauf" zu={() => setVerlauf(false)}>
          <div className="gst-reihe">
            <button type="button" className="gst-knopf" disabled={!g.server.verlauf.length || g.laeuft} onClick={async () => { await g.schrittZurueck(); setVerlauf(false); }}>Letzten Schritt zurücknehmen</button>
            <button type="button" className="gst-knopf" disabled={!Object.keys(g.server.stand).length || g.laeuft} onClick={async () => { if (confirm("Alle Änderungen zurücknehmen? Die Website sieht danach aus wie gebaut. Der jetzige Stand bleibt im Verlauf.")) { await g.aufAnfang(); setVerlauf(false); } }}>Auf Anfang</button>
          </div>
          {!g.server.verlauf.length && <p className="gst-hinweis">Noch nichts gespeichert.</p>}
          <ul className="gst-verlauf">
            {g.server.verlauf.map(v => (
              <li key={v.zeit}><div><b>{new Date(v.zeit).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</b><span>{v.wunsch || "Änderung"}</span></div>
                <button type="button" className="gst-knopf" disabled={g.laeuft} title="Den Stand vor dieser Änderung zurückholen" onClick={async () => { await g.standHolen(v.zeit); setVerlauf(false); }}>Stand davor</button></li>
            ))}
          </ul>
        </Fenster>
      )}

      {g.konflikt && (
        <Fenster titel="Anderswo geändert" zu={() => g.setKonflikt(false)}>
          <p>Die Website wurde inzwischen auf einem anderen Gerät oder in einem anderen Fenster gespeichert.</p>
          <div className="gst-reihe unten">
            <button type="button" className="gst-knopf" onClick={() => { g.setKonflikt(false); g.laden(); }}>Neuen Stand laden</button>
            <button type="button" className="gst-knopf voll" onClick={() => g.speichern(true)}>Meinen Stand speichern</button>
          </div>
        </Fenster>
      )}
    </div>
  );
}
