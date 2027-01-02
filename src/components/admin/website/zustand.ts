"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../AdminShell";
import { saeubern, uebersetzungSetzen, uebersetzungen, unfertig, unterschiede, type Stand, type Zusatz } from "@/lib/gestaltung";
import { TEXTE } from "@/lib/texte";

// Der Entwurf im Gestalter: aendern, rueckgaengig, speichern. Oeffentlich wird
// erst, was gespeichert ist.

export type Verlauf = { zeit: string; wunsch: string };
type Antwort = { stand: Stand; version: string; verlauf: Verlauf[]; assistent: boolean; abgelehnt?: string[] };

// Vergleich ohne Ruecksicht auf die Reihenfolge der Schluessel
const fest = (o: unknown): string => JSON.stringify(o, (_k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
export const gleich = (a: unknown, b: unknown) => fest(a) === fest(b);
const MAX = 80;

export function useGestaltung() {
  const [server, setServer] = useState<Antwort | null>(null);
  const [entwurf, setEntwurf] = useState<Stand>({});
  const [zurueck, setZurueck] = useState<Stand[]>([]);
  const [vor, setVor] = useState<Stand[]>([]);
  const [meldung, setMeldung] = useState<{ art: "gut" | "fehler"; text: string } | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [konflikt, setKonflikt] = useState(false);
  const letzte = useRef({ gruppe: "", zeit: 0 });

  const rein = useMemo(() => saeubern(entwurf, TEXTE).stand, [entwurf]);
  const offen = !!server && !gleich(rein, server.stand);

  const annehmen = useCallback((d: Antwort) => { setServer(d); setEntwurf(d.stand); setZurueck([]); setVor([]); letzte.current = { gruppe: "", zeit: 0 }; }, []);
  const laden = useCallback(() => api("/api/admin/gestaltung").then(annehmen).catch(e => setMeldung({ art: "fehler", text: e.message })), [annehmen]);
  useEffect(() => { laden(); }, [laden]);

  // „gruppe“ fasst zusammen, was in einem Zug passiert (Regler ziehen, tippen):
  // rueckgaengig geht dann in einem Schritt.
  const aendern = useCallback((fn: (s: Stand) => void, gruppe = "") => {
    setMeldung(m => (m?.art === "fehler" ? null : m)); // gehoerte zum Stand davor
    setEntwurf(alt => {
      const neu = structuredClone(alt);
      fn(neu);
      if (gleich(alt, neu)) return alt;
      const jetzt = Date.now(), zusammen = !!gruppe && gruppe === letzte.current.gruppe && jetzt - letzte.current.zeit < 1500;
      queueMicrotask(() => { if (!zusammen) setZurueck(z => (z[z.length - 1] === alt ? z : [...z, alt].slice(-MAX))); setVor([]); });
      letzte.current = { gruppe, zeit: jetzt };
      return neu;
    });
  }, []);
  const setzen = useCallback((s: Stand) => aendern(z => { for (const k of Object.keys(z)) delete z[k as keyof Stand]; Object.assign(z, structuredClone(s)); }), [aendern]);

  const rueckgaengig = () => { const s = zurueck[zurueck.length - 1]; if (!s) return; setZurueck(zurueck.slice(0, -1)); setVor([...vor, entwurf]); setEntwurf(s); letzte.current.gruppe = ""; };
  const wiederholen = () => { const s = vor[vor.length - 1]; if (!s) return; setVor(vor.slice(0, -1)); setZurueck([...zurueck, entwurf]); setEntwurf(s); letzte.current.gruppe = ""; };
  const verwerfen = () => { if (server) setzen(server.stand); };

  const schreiben = async (stand: Stand, version: string, wunsch: string, trotzdem = false) => {
    const r = await fetch("/api/admin/gestaltung", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stand, version, wunsch, trotzdem }) });
    const d = await r.json().catch(() => ({}));
    if (r.status === 409) { setKonflikt(true); throw new Error(""); }
    if (!r.ok || !d.ok) throw new Error(d.error || "Speichern hat nicht geklappt.");
    return d as Antwort;
  };

  const speichern = async (trotzdem = false) => {
    if (!server || laeuft || (!offen && !trotzdem)) return;
    const halb = unfertig(entwurf);
    if (halb) { setMeldung({ art: "fehler", text: halb }); return; }
    setLaeuft(true); setMeldung(null); setKonflikt(false);
    const vorher = server.stand, stand = rein;
    try {
      let d = await schreiben(stand, server.version, unterschiede(vorher, stand, TEXTE).slice(0, 4).join(" · "), trotzdem);
      annehmen(d);
      setMeldung({ art: "gut", text: "Gespeichert. Die Website zeigt den neuen Stand." });
      // Was in EN und ES fehlt oder nicht mehr zum deutschen Text passt, zieht
      // nach. Von Hand Geschriebenes bleibt – das zeigt der Bereich „Sprache“.
      const auftrag = offeneUebersetzungen(d.stand);
      if (d.assistent && auftrag.length) {
        setMeldung({ art: "gut", text: "Gespeichert. Englisch und Spanisch werden nachgezogen…" });
        const u = await uebersetzen(auftrag);
        if (u.fertig.length) {
          const mit = structuredClone(d.stand);
          eintragen(mit, u.fertig);
          d = await schreiben(mit, d.version, "Übersetzung Englisch und Spanisch");
          // Nur uebernehmen, was inzwischen niemand weiterbearbeitet hat.
          setServer(d);
          setEntwurf(e => { const z = structuredClone(e); eintragen(z, u.fertig); return z; });
        }
        setMeldung(u.fehler ? { art: "fehler", text: `Deutsch ist gespeichert, die Übersetzung nicht ganz: ${u.fehler}` } : { art: "gut", text: "Gespeichert, auch auf Englisch und Spanisch." });
      }
    } catch (e) { if (e instanceof Error && e.message) setMeldung({ art: "fehler", text: e.message }); }
    finally { setLaeuft(false); }
  };

  const server_ = async (d: object, text: string) => {
    setLaeuft(true); setMeldung(null);
    try { annehmen(await api("/api/admin/gestaltung", { method: "POST", body: JSON.stringify(d) })); setMeldung({ art: "gut", text }); }
    catch (e) { setMeldung({ art: "fehler", text: e instanceof Error ? e.message : "Das hat nicht geklappt." }); }
    finally { setLaeuft(false); }
  };

  useEffect(() => {
    if (!offen) return;
    const halt = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", halt);
    return () => window.removeEventListener("beforeunload", halt);
  }, [offen]);

  return {
    server, entwurf, rein, offen, laeuft, meldung, setMeldung, konflikt, setKonflikt, aendern, setzen, speichern, verwerfen, laden,
    rueckgaengig, wiederholen, kannZurueck: zurueck.length > 0, kannVor: vor.length > 0,
    schrittZurueck: () => server_({ was: "zurueck" }, "Der letzte gespeicherte Schritt ist zurückgenommen."),
    aufAnfang: () => server_({ was: "standard" }, "Die Website ist wieder wie gebaut."),
    standHolen: (zeit: string) => server_({ was: "stand", zeit }, "Früherer Stand zurückgeholt."),
  };
}
export type Gestaltung = ReturnType<typeof useGestaltung>;

// ─── Uebersetzen ─────────────────────────────────────────────────────
export type Auftrag = { sp: Zusatz; k: string; de: string };
export type Fassung = Auftrag & { wort: string };

export const offeneUebersetzungen = (s: Stand): Auftrag[] => (["en", "es"] as Zusatz[]).flatMap(sp =>
  uebersetzungen(s, TEXTE, sp).filter(u => !u.unsichtbar && !u.hand && (u.status === "fehlt" || u.status === "veraltet")).map(u => ({ sp, k: u.k, de: u.de })));

// In Haeppchen, damit eine lange Liste nicht an einer Antwort haengt. Was
// geklappt hat, bleibt auch dann, wenn ein spaeteres Haeppchen scheitert.
export async function uebersetzen(auftrag: Auftrag[], stand?: (fertig: number) => void): Promise<{ fertig: Fassung[]; fehler: string }> {
  const je = new Map<string, { de: string; sprachen: Zusatz[] }>();
  for (const a of auftrag) { const x = je.get(a.k); if (x) x.sprachen.push(a.sp); else je.set(a.k, { de: a.de, sprachen: [a.sp] }); }
  const pakete: { sprachen: Zusatz[]; texte: Record<string, string>; laenge: number }[] = [];
  for (const [k, x] of je) {
    let p = pakete.find(y => y.sprachen.join() === x.sprachen.join() && Object.keys(y.texte).length < 25 && y.laenge + x.de.length < 6000);
    if (!p) pakete.push(p = { sprachen: x.sprachen, texte: {}, laenge: 0 });
    p.texte[k] = x.de; p.laenge += x.de.length;
  }
  const fertig: Fassung[] = [];
  for (const p of pakete) {
    try {
      const d = await api("/api/admin/gestaltung/uebersetzen", { method: "POST", body: JSON.stringify({ sprachen: p.sprachen, texte: p.texte }) });
      for (const sp of p.sprachen) for (const [k, wort] of Object.entries((d[sp] || {}) as Record<string, string>)) fertig.push({ sp, k, wort, de: p.texte[k] });
      stand?.(fertig.length);
    } catch (e) { return { fertig, fehler: e instanceof Error ? e.message : "Claude ist gerade nicht erreichbar." }; }
  }
  return { fertig, fehler: fertig.length < auftrag.length ? "Einige Texte kamen nicht zurück." : "" };
}
// Traegt nur ein, wo der deutsche Text noch derselbe ist.
export function eintragen(s: Stand, fertig: Fassung[]) {
  const de = { en: new Map(uebersetzungen(s, TEXTE, "en").map(u => [u.k, u])), es: new Map(uebersetzungen(s, TEXTE, "es").map(u => [u.k, u])) };
  for (const f of fertig) { const u = de[f.sp].get(f.k); if (u && u.de === f.de && !(u.hand && u.status === "ok")) uebersetzungSetzen(s, f.sp, f.k, f.wort, TEXTE); }
}
