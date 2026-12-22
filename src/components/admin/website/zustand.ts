"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../AdminShell";
import { saeubern, unterschiede, type Stand } from "@/lib/gestaltung";
import { TEXTE, type Sprache } from "@/lib/texte";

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
    setLaeuft(true); setMeldung(null); setKonflikt(false);
    const vorher = server.stand, stand = rein;
    try {
      let d = await schreiben(stand, server.version, unterschiede(vorher, stand, TEXTE).slice(0, 4).join(" · "), trotzdem);
      annehmen(d);
      setMeldung({ art: "gut", text: "Gespeichert. Die Website zeigt den neuen Stand." });
      // Geaenderte deutsche Texte in EN und ES nachziehen, wo dort nichts von Hand steht.
      const neu = veraltet(vorher, stand);
      if (d.assistent && Object.keys(neu).length) {
        setMeldung({ art: "gut", text: "Gespeichert. Englisch und Spanisch werden nachgezogen…" });
        try {
          const u = await api("/api/admin/gestaltung/uebersetzen", { method: "POST", body: JSON.stringify({ texte: neu }) });
          const mit = structuredClone(d.stand);
          for (const sp of ["en", "es"] as Sprache[]) mit.texte = { ...mit.texte, [sp]: { ...mit.texte?.[sp], ...u[sp] } };
          d = await schreiben(mit, d.version, "Übersetzung Englisch und Spanisch");
          // Nur uebernehmen, wenn in der Zwischenzeit nicht weitergearbeitet wurde.
          setServer(d);
          setEntwurf(e => { const z = structuredClone(e); for (const sp of ["en", "es"] as Sprache[]) z.texte = { ...z.texte, [sp]: { ...z.texte?.[sp], ...d.stand.texte?.[sp] } }; return z; });
          setMeldung({ art: "gut", text: "Gespeichert, auch auf Englisch und Spanisch." });
        } catch { setMeldung({ art: "fehler", text: "Deutsch ist gespeichert. Die Übersetzung hat nicht geklappt – bitte EN und ES von Hand anpassen." }); }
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

// Deutsche Texte, die sich beim Speichern geaendert haben, deren englische und
// spanische Fassung aber noch die alte ist.
function veraltet(vorher: Stand, nachher: Stand): Record<string, string> {
  const a = vorher.texte || {}, b = nachher.texte || {}, aus: Record<string, string> = {};
  for (const [p, w] of Object.entries(b.de || {})) {
    if (a.de?.[p] === w) continue;
    if (a.en?.[p] !== b.en?.[p] || a.es?.[p] !== b.es?.[p]) continue;
    aus[p] = w;
  }
  return aus;
}
