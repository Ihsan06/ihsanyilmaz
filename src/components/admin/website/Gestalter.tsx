"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2, Undo2, Redo2, History, ExternalLink } from "lucide-react";
import { api } from "../AdminShell";
import { ABSCHNITTE, BILDER, abschnitteVon, bausteinFinden, flach, gestaltungCss, heuteBerlin, stelleName, textSetzen, warnungen, type Eigener, type Geraet, type Stand, type Stelle, type Zusatz } from "@/lib/gestaltung";
import { ANLAESSE, aktionHolen, aktionVorlage, aktionenHeute, type Anlass } from "@/lib/aktionen";
import { artName, neueId } from "@/lib/bausteine";
import { abschnittDazu } from "@/lib/gestaltungki";
import { RECHT, rechtHtml, seiteHtml, seiteSaeubern, type Inhalt, type Seite } from "@/lib/seiten";
import { TEXTE, type Sprache } from "@/lib/texte";
import { gleich, useGestaltung } from "./zustand";
import { Fenster } from "./bausteine";
import Assistent from "./Assistent";
import Design from "./Design";
import Aufbau, { verschieben } from "./Aufbau";
import Auswahl from "./Auswahl";
import { GERAETE } from "./Ausschnitt";
import Seiten, { RECHTSSEITEN } from "./Seiten";
import NeueSeite from "./NeueSeite";
import Aktionen from "./Aktionen";
import Sprachen from "./Sprachen";
import BildWahl from "./BildWahl";

// Admin → Website: links die echte Seite, rechts die Einstellungen. Die
// Vorschau laeuft mit /?gestalten in einem Rahmen; geredet wird ueber
// postMessage (Gegenstueck: src/components/Gestalten.tsx). Eigene Seiten und
// Rechtstexte sind fertiges HTML – dort schreibt der Gestalter direkt hinein.

export type Ziel = { art: "text" | "bild" | "abschnitt" | "baustein"; k: string; grundPx?: number; abschnitt?: string };   // grundPx: Schriftgroesse bei 100 %
const BEREICHE = [["gestalten", "Gestalten"], ["aktionen", "Aktionen"], ["sprache", "Sprache"]] as const;
type Bereich = (typeof BEREICHE)[number][0];
const REITER = [["assistent", "Assistent"], ["design", "Design"], ["aufbau", "Aufbau"], ["auswahl", "Auswahl"], ["seiten", "Seiten"]] as const;
type Reiter = (typeof REITER)[number][0];

const NAMEN: Record<string, string> = {
  ...Object.fromEntries(Object.keys(flach(TEXTE.de)).map(p => ["text:" + p, stelleName(p).name])),
  ...Object.fromEntries(TEXTE.de.projekte.eintraege.map((e, i) => [`text:projekte.eintraege.${i}`, "Karte"])),
  ...Object.fromEntries(TEXTE.de.ueber.vorteile.map((e, i) => [`text:ueber.vorteile.${i}`, "Karte"])),
  ...Object.fromEntries(BILDER.map(b => ["bild:" + b.slot, "Bild: " + b.titel])),
  ...Object.fromEntries(ABSCHNITTE.map(a => ["abschnitt:" + a.id, a.titel])),
};

// Die Namen der Bausteine und eigenen Abschnitte haengen am Entwurf.
const namen = (s: Stand) => ({
  ...NAMEN, ...Object.fromEntries((s.eigene || []).map(e => ["abschnitt:" + e.id, e.name])),
  ...Object.fromEntries([...(s.eigene || []), ...Object.values(s.aktionen || {})].flatMap(e => e.bausteine.map(b => ["baustein:" + b.id, artName(b.art)]))),
});
// Womit der Bereich „Aktionen“ anfaengt: was laeuft, sonst der naechste Anlass.
function ersterAnlass(s: Stand): Anlass {
  const heute = heuteBerlin(), da = aktionenHeute(s.aktionen, heute)[0];
  return da || ANLAESSE.map(a => ({ id: a.id, von: aktionVorlage(a.id, heute).aktion.von })).filter(a => a.von).sort((a, b) => (a.von < b.von ? -1 : 1))[0].id;
}
type Arbeit = { jetzt: Seite; zurueck: Seite[]; vor: Seite[]; gruppe: string; zeit: number };
const frisch = (s: Seite): Arbeit => ({ jetzt: structuredClone(s), zurueck: [], vor: [], gruppe: "", zeit: 0 });
const kern = (s: Seite) => ({ titel: s.titel, sichtbar: s.sichtbar, inhalt: seiteSaeubern(s.inhalt) });
const RAHMENSTIL = `[data-b]{cursor:pointer;border-radius:4px;outline:2px solid transparent;outline-offset:5px;transition:outline-color .12s}[data-b]:hover{outline-color:rgba(77,163,224,.55)}[data-b].gewaehlt{outline-color:#4DA3E0}[contenteditable]{cursor:text;outline-color:#3DD68C!important}`;

export default function Gestalter() {
  const g = useGestaltung();
  const { entwurf, rein, aendern } = g;
  const [reiter, setReiter] = useState<Reiter>("assistent");
  const [sprache, setSprache] = useState<Sprache>("de");
  const [geraet, setGeraet] = useState<Geraet>(() => (window.innerWidth < 700 ? "handy" : "rechner"));
  const [gross, setGross] = useState(false);
  const [wahl, setWahl] = useState<Ziel | null>(null);
  const [vorschlag, setVorschlag] = useState<Stand | null>(null);
  const [bereich, setBereich] = useState<Bereich>("gestalten");
  const [anlassWahl, setAnlass] = useState<Anlass | null>(null);
  const [baustein, setBaustein] = useState("");       // welcher im Baukasten aufgeklappt ist
  const [effekt, setEffekt] = useState(true);
  const [sprung, setSprung] = useState("");           // Bereich „Sprache“: welcher Text gemeint ist
  const [bildFuer, setBildFuer] = useState<string | null>(null);
  const [verlauf, setVerlauf] = useState(false);
  const [bereit, setBereit] = useState(false);
  const [seiten, setSeiten] = useState<Seite[]>([]);
  const [seite, setSeite] = useState("");             // "" = Startseite, sonst Slug, !impressum oder !datenschutz
  const [arbeit, setArbeit] = useState<Arbeit | null>(null);   // die offene eigene Seite
  const [seiteLaeuft, setSeiteLaeuft] = useState(false);
  const [neueSeite, setNeueSeite] = useState(false);
  const [geladen, setGeladen] = useState(0);          // zaehlt, wie oft der Rahmen fertig war
  const rahmen = useRef<HTMLIFrameElement>(null);
  const [flaeche, setFlaeche] = useState<HTMLDivElement | null>(null);   // erst nach dem Laden da
  const [mass, setMass] = useState({ b: 900, h: 640 });

  const heute = heuteBerlin(), anlass = useMemo(() => anlassWahl ?? ersterAnlass(rein), [anlassWahl, rein]);
  // Welche Aktion die Vorschau zeigt – unberuehrte Anlaesse mit ihrer Vorlage.
  const aktion = useMemo(() => {
    if (vorschlag) return ANLAESSE.find(a => vorschlag.aktionen?.[a.id] && !gleich(vorschlag.aktionen[a.id], rein.aktionen?.[a.id]))?.id || "";
    if (bereich === "aktionen") return anlass;
    const f = bereich === "sprache" && sprung.startsWith("b.") ? bausteinFinden(rein, sprung.split(".")[1]) : null;
    return f?.art === "aktion" ? f.id : "";
  }, [vorschlag, rein, bereich, anlass, sprung]);
  const zeigt = useMemo(() => {
    const s = vorschlag || rein;
    if (!aktion || s.aktionen?.[aktion as Anlass]) return s;
    const z = structuredClone(s);
    aktionHolen(z, aktion as Anlass, heute);
    return z;
  }, [vorschlag, rein, aktion, heute]);
  const senden = useCallback((d: object) => rahmen.current?.contentWindow?.postMessage(d, window.location.origin), []);

  useEffect(() => { api("/api/admin/gestaltung/seiten").then(d => setSeiten(d.seiten)).catch(() => {}); }, []);

  const links = useMemo(() => seiten.filter(s => s.sichtbar).map(s => ({ slug: s.slug, titel: s.titel, menue: s.inhalt.menue })), [seiten]);
  useEffect(() => {
    if (!bereit || seite) return;
    senden({ aiy: "namen", namen: namen(zeigt) });
    senden({ aiy: "stand", stand: zeigt, css: gestaltungCss(zeigt, { entwurf: true }), sprache, aktion, effekt: effekt && (bereich === "aktionen" || !!vorschlag), seiten: links });
  }, [bereit, seite, zeigt, sprache, aktion, effekt, bereich, vorschlag, links, senden]);

  const waehlen = useCallback((z: Ziel | null, zeigen = true) => {
    const f = z?.art === "baustein" ? bausteinFinden(zeigt, z.k) : null;
    setWahl(z);
    if (z && bereich === "sprache") setSprung(z.art === "baustein" ? "b." + z.k : z.k);
    else if (z) {
      if (z.art === "baustein") setBaustein(z.k);
      if (f?.art === "aktion") { setBereich("aktionen"); setAnlass(f.id as Anlass); } else { setBereich("gestalten"); setReiter("auswahl"); }
    }
    if (zeigen) senden({ aiy: "waehlen", art: z?.art ?? null, k: z?.k ?? "" });
  }, [senden, zeigt, bereich]);

  // ─── Eigene Seiten und Rechtstexte ───
  const gespeichert = arbeit && seiten.find(s => s.slug === arbeit.jetzt.slug), seiteOffen = !!arbeit && !!gespeichert && !gleich(kern(arbeit.jetzt), kern(gespeichert));
  const oeffnen = (slug: string, liste = seiten): boolean => {
    if (slug === seite) return true;
    if (seiteOffen && !confirm("Die Änderungen an dieser Seite sind nicht gespeichert. Verwerfen?")) return false;
    const s = liste.find(x => x.slug === slug);
    setSeite(slug); setArbeit(s ? frisch(s) : null); setBereit(false); setWahl(null); setBaustein("");
    if (slug) { setBereich("gestalten"); setReiter("seiten"); if (sprache !== "de") setSprache("de"); }
    return true;
  };
  const bearbeiten = useCallback((fn: (s: Seite) => void, gruppe = "") => setArbeit(a => {
    if (!a) return a;
    const jetzt = structuredClone(a.jetzt), zeit = Date.now();
    fn(jetzt);
    if (gleich(jetzt, a.jetzt)) return a;
    return { jetzt, zurueck: gruppe && gruppe === a.gruppe && zeit - a.zeit < 1500 ? a.zurueck : [...a.zurueck, a.jetzt].slice(-80), vor: [], gruppe, zeit };
  }), []);
  const schritt = (von: "zurueck" | "vor") => setArbeit(a => {
    const s = a?.[von][a[von].length - 1];
    if (!a || !s) return a;
    return von === "zurueck" ? { ...a, jetzt: s, zurueck: a.zurueck.slice(0, -1), vor: [...a.vor, a.jetzt], gruppe: "" } : { ...a, jetzt: s, vor: a.vor.slice(0, -1), zurueck: [...a.zurueck, a.jetzt], gruppe: "" };
  });
  const rueckgaengig = () => (arbeit ? schritt("zurueck") : g.rueckgaengig()), wiederholen = () => (arbeit ? schritt("vor") : g.wiederholen());
  const speichern = async () => {
    if (arbeit && seiteOffen) {
      if (seiteLaeuft) return;
      setSeiteLaeuft(true); g.setMeldung(null);
      try {
        const { slug, titel, inhalt, sichtbar } = arbeit.jetzt, d = await api("/api/admin/gestaltung/seiten", { method: "PUT", body: JSON.stringify({ slug, titel, inhalt, sichtbar }) });
        setSeiten(d.seiten); g.setMeldung({ art: "gut", text: sichtbar ? "Gespeichert. Die Seite zeigt den neuen Stand." : "Gespeichert. Die Seite ist unsichtbar." });
      } catch (e) { g.setMeldung({ art: "fehler", text: e instanceof Error ? e.message : "Speichern hat nicht geklappt." }); setSeiteLaeuft(false); return; }
      setSeiteLaeuft(false);
    }
    if (g.offen) await g.speichern();
  };
  const seiteLoeschen = async () => {
    if (!arbeit || !confirm(`Seite „${arbeit.jetzt.titel}“ endgültig löschen?`)) return;
    try { const d = await api("/api/admin/gestaltung/seiten?slug=" + arbeit.jetzt.slug, { method: "DELETE" }); setSeiten(d.seiten); setArbeit(null); setSeite(""); setBereit(false); setBaustein(""); }
    catch (e) { g.setMeldung({ art: "fehler", text: e instanceof Error ? e.message : "Löschen hat nicht geklappt." }); }
  };
  const seiteAnlegen = async (titel: string, inhalt: Inhalt, sichtbar = false) => {
    const d = await api("/api/admin/gestaltung/seiten", { method: "POST", body: JSON.stringify({ titel, inhalt, sichtbar }) });
    setSeiten(d.seiten); setNeueSeite(false); oeffnen(d.slug, d.seiten);
  };
  useEffect(() => {
    if (!seiteOffen) return;
    const halt = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", halt);
    return () => window.removeEventListener("beforeunload", halt);
  }, [seiteOffen]);
  const recht = RECHTSSEITEN.find(x => x.wert === seite)?.art, rechtText = recht && rein.recht?.[recht]?.bausteine;
  useEffect(() => {
    const doc = seite && geladen ? rahmen.current?.contentDocument : null, kasten = doc?.querySelector(recht ? "[data-recht]" : "main");
    if (!kasten || (!recht && !arbeit)) return;
    kasten.innerHTML = recht ? rechtHtml(recht, rechtText || undefined, { entwurf: true }) : seiteHtml(seiteSaeubern(arbeit!.jetzt.inhalt), { entwurf: true });
  }, [seite, geladen, recht, rechtText, arbeit]);
  // Getrennt vom Neuzeichnen: sonst verschwindet beim Doppelklick das Element unter der Maus.
  useEffect(() => {
    const doc = seite && geladen ? rahmen.current?.contentDocument : null;
    doc?.querySelectorAll("[data-b].gewaehlt").forEach(x => x.classList.remove("gewaehlt"));
    const b = baustein && doc?.querySelector(`[data-b="${CSS.escape(baustein)}"]`);
    if (b) { b.classList.add("gewaehlt"); const k = b.getBoundingClientRect(); if (k.bottom < 60 || k.top > (doc!.defaultView?.innerHeight || 0) - 60) b.scrollIntoView({ block: "center" }); }
  }, [seite, geladen, recht, rechtText, arbeit, baustein]);
  // Direkt in der Vorschau geschrieben: in die offene Seite oder den Rechtstext eintragen.
  const seitenText = useRef<(id: string, wort: string) => void>(() => {});
  useEffect(() => {
    seitenText.current = (id, x) => {
      const setz = (l: { id: string; x?: string }[]) => { const b = l.find(y => y.id === id); if (b) b.x = x; };
      if (recht) aendern(s => { const alle = (s.recht ??= {}); setz((alle[recht] ??= { bausteine: structuredClone(RECHT[recht].bausteine) }).bausteine); });
      else bearbeiten(s => s.inhalt.teile.forEach(y => setz(y.bausteine)));
    };
  });
  const rahmenFertig = () => {
    const doc = rahmen.current?.contentDocument;
    if (!seite || !doc) return;
    doc.head.append(Object.assign(doc.createElement("style"), { textContent: RAHMENSTIL }));
    let tippt: { el: HTMLElement; html: string; alt: string; id: string } | null = null;
    const fertig = (nehmen: boolean) => {
      const z = tippt;
      if (!z) return;
      tippt = null;
      const neu = z.el.innerText.replace(/\u00a0/g, " ").replace(/\n+$/, "");
      z.el.removeAttribute("contenteditable"); z.el.innerHTML = z.html;
      if (nehmen && neu !== z.alt) seitenText.current(z.id, neu);
    };
    doc.addEventListener("dblclick", e => {
      const b = (e.target as Element).closest<HTMLElement>("[data-b]"), el = b?.matches("[data-roh]") ? b : b?.querySelector<HTMLElement>("[data-roh]");
      if (!b || !el || tippt?.el === el) return;
      e.preventDefault(); fertig(true);
      tippt = { el, html: el.innerHTML, alt: "", id: b.dataset.b! };
      el.textContent = el.dataset.roh!; tippt.alt = el.innerText;       // Links und Fettes als Rohfassung
      el.setAttribute("contenteditable", "plaintext-only"); el.focus(); doc.getSelection()?.selectAllChildren(el);
    });
    doc.addEventListener("focusout", e => { if (tippt && e.target === tippt.el) fertig(true); });
    doc.addEventListener("keydown", e => {
      if (!tippt) return;
      if (e.key === "Escape") { e.preventDefault(); fertig(false); }
      if (e.key === "Enter" && !e.shiftKey && !tippt.el.classList.contains("bs-text")) { e.preventDefault(); fertig(true); }
    });
    doc.addEventListener("click", e => {
      const el = e.target as Element, b = el.closest<HTMLElement>("[data-b]");
      if (tippt?.el.contains(el)) { e.preventDefault(); return; }
      if (el.closest("a,button")) e.preventDefault();
      if (b) { setBaustein(b.dataset.b!); setReiter("seiten"); }
    }, true);
    doc.addEventListener("keydown", e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); hoeren.current({ aiy: "taste", name: "speichern" }); } });
    setGeladen(n => n + 1);
  };

  // ─── Eigene Abschnitte der Startseite ───
  const abschnittNeu = (alt?: Eigener) => {
    const e: Eigener = alt ? structuredClone(alt) : { id: "eigen-" + neueId(), name: "Neuer Abschnitt", bausteine: [{ id: neueId(), art: "titel", x: "Überschrift" }, { id: neueId(), art: "text", x: "Text" }] };
    aendern(s => { s.geloescht = (s.geloescht || []).filter(x => x.id !== e.id); abschnittDazu(s, e); });
    if (seite) oeffnen("");
    waehlen({ art: "abschnitt", k: e.id });
    setBaustein(alt ? "" : e.bausteine[0].id);
  };
  const abschnittWeg = (id: string) => {
    aendern(s => {
      const e = s.eigene?.find(x => x.id === id), a = s.abschnitte;
      if (!e) return;
      s.eigene = s.eigene!.filter(x => x !== e); s.geloescht = [e, ...(s.geloescht || [])].slice(0, 5);
      if (a?.reihenfolge) a.reihenfolge = a.reihenfolge.filter(x => x !== id);
      if (a?.aus) a.aus = a.aus.filter(x => x !== id);
    });
    waehlen(null); setReiter("aufbau");
  };
  // Neuer Bereich, neuer Reiter: von oben. Als Layout-Effekt, damit ein Sprung zum Baustein danach noch greift.
  const inhaltRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (inhaltRef.current) inhaltRef.current.scrollTop = 0; }, [bereich, reiter]);
  const wechseln = (b: Bereich) => {
    if (b === bereich || (b !== "gestalten" && !oeffnen(""))) return;
    setBereich(b); setBaustein(""); setSprung(""); waehlen(null);
    if (b === "sprache" ? sprache === "de" : bereich === "sprache") setSprache(b === "sprache" ? "en" : "de");
  };
  const ziele = useMemo(() => [
    { wert: "/#kontakt", name: "Kontaktformular" }, { wert: "/#demo", name: "Demo Zugang" }, { wert: "/#projekte", name: "Projekte" }, { wert: "/#leistungen", name: "Leistungen" }, { wert: "/#ueber-mich", name: "Über mich" },
    ...links.map(s => ({ wert: "/website/" + s.slug, name: s.titel })), { wert: "/impressum", name: "Impressum" }, { wert: "/datenschutz", name: "Datenschutz" },
  ], [links]);

  // ─── Aenderungen, die von beiden Seiten kommen ───
  const text = useCallback((k: string, wert: string, sp: Sprache = sprache) => aendern(s => {
    if (k.startsWith("b.") && aktion && !bausteinFinden(s, k.split(".")[1])) aktionHolen(s, aktion as Anlass, heute);     // bisher nur Vorlage
    textSetzen(s, sp, k, wert, TEXTE);
  }, `text:${sp}:${k}`), [aendern, sprache, aktion, heute]);
  const stelle = useCallback((k: string, neu: Partial<Stelle>, gruppe?: string) => aendern(s => {
    const alle = (s.stellen ??= {}), z = { ...alle[k], ...neu };
    for (const x of Object.keys(z) as (keyof Stelle)[]) if (z[x] === undefined) delete z[x];
    if (Object.keys(z).length) alle[k] = z; else delete alle[k];
  }, gruppe ?? "stelle:" + k), [aendern]);

  const hoeren = useRef<(d: Record<string, unknown>) => void>(() => {});
  useEffect(() => {
    const grundPx = (d: Record<string, unknown>) => Number(d.px) * 100 / (zeigt.stellen?.[String(d.k)]?.groesse ?? 100);
    hoeren.current = d => {
      if (d.aiy === "bereit") { setBereit(true); return; }
      if (d.aiy === "text") text(String(d.k), String(d.wert));
      if (d.aiy === "wahl") waehlen({ art: d.art as Ziel["art"], k: String(d.k), grundPx: grundPx(d), abschnitt: String(d.abschnitt || "") }, false);
      if (d.aiy === "mass") setWahl(w => (w && w.k === d.k ? { ...w, grundPx: grundPx(d) } : w));
      if (d.aiy === "taste") {
        if (d.name === "speichern") speichern();
        if (d.name === "zurueck") rueckgaengig();
        if (d.name === "vor") wiederholen();
        if (d.name === "esc") setWahl(null);
      }
      if (d.aiy === "befehl") {
        const k = String(d.k), info = abschnitteVon(entwurf).find(a => a.id === k);
        if (d.art === "baustein") {
          aendern(s => {
            if (aktion && !bausteinFinden(s, k)) aktionHolen(s, aktion as Anlass, heute);
            const l = bausteinFinden(s, k)?.liste, i = l ? l.findIndex(b => b.id === k) : -1, um = d.name === "hoch" ? -1 : 1;
            if (!l || i < 0) return;
            if (d.name === "weg") l.splice(i, 1); else if (l[i + um]) [l[i], l[i + um]] = [l[i + um], l[i]];
          });
          if (d.name === "weg") { setBaustein(""); setWahl(null); senden({ aiy: "waehlen", art: null, k: "" }); }
          return;
        }
        if (d.name === "groesse") { const neu = Math.min(300, Math.max(40, (entwurf.stellen?.[k]?.groesse ?? 100) + Number(d.um))); stelle(k, { groesse: neu === 100 ? undefined : neu }); }
        if (d.name === "bild") setBildFuer(d.art === "abschnitt" ? "grund:" + k : k);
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
      if (k === "s") { e.preventDefault(); speichern(); }
      if (k === "z" && !imFeld) { e.preventDefault(); if (e.shiftKey) wiederholen(); else rueckgaengig(); }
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
    if (slot.startsWith("grund:")) { const id = slot.slice(6), z = ((s.grund ??= {})[id] ??= {}); if (z.foto !== pfad) { delete z.fokus; delete z.fokusTablet; delete z.fokusHandy; } if (pfad) z.foto = pfad; else delete z.foto; return; }
    const b = (s.bilder ??= {}); if (pfad) b[slot] = pfad; else delete b[slot];
  });
  const slot = BILDER.find(b => b.slot === bildFuer);
  // Wie gross der Hintergrund eines Abschnitts in der Vorschau ist. Ein feststehendes Foto richtet sich nach dem Fenster.
  const hintergrund = useCallback((id: string) => {
    const doc = rahmen.current?.contentDocument, f = doc?.defaultView;
    const el = id === "leistungen" ? doc?.querySelector(".hero-photo") : doc?.querySelector(`#${CSS.escape(id)} .projekte-bg`) || doc?.getElementById(id);
    if (!f || !el) return null;
    return f.getComputedStyle(el).backgroundAttachment.includes("fixed") ? { b: f.innerWidth, h: f.innerHeight } : { b: el.clientWidth, h: el.clientHeight };
  }, []);
  const aktionAktiv = !!aktionenHeute(rein.aktionen, heute)[0], adresse = recht ? "/" + recht : seite ? "/website/" + seite : "/";
  const offen = g.offen || seiteOffen, laeuft = g.laeuft || seiteLaeuft;

  if (!g.server) return <p className="gst-hinweis">{g.meldung?.text || "Wird geladen…"}</p>;
  return (
    <div className={`gst ${gross ? "gross" : ""}`}>
      <section className="gst-links" aria-label="Vorschau">
        <div className="gst-leiste">
          <div className="gst-wahl schmal" role="radiogroup" aria-label="Gerät">
            {(Object.keys(GERAETE) as Geraet[]).map(k => { const { icon: I, name } = GERAETE[k]; return <button key={k} type="button" role="radio" aria-checked={geraet === k} onClick={() => setGeraet(k)} title={name} aria-label={name}><I size={16} /></button>; })}
          </div>
          <div className="gst-wahl schmal" role="radiogroup" aria-label="Sprache">
            {((bereich === "sprache" ? ["en", "es"] : ["de", "en", "es"]) as Sprache[]).map(s => <button key={s} type="button" role="radio" aria-checked={sprache === s} disabled={!!seite && s !== "de"} onClick={() => setSprache(s)}>{s.toUpperCase()}</button>)}
          </div>
          <select className="gst-feld gst-seitenwahl" value={seite} onChange={e => oeffnen(e.target.value)} aria-label="Seite">
            <option value="">Startseite</option>
            {seiten.map(s => <option key={s.slug} value={s.slug}>{s.titel}{s.sichtbar ? "" : " (unsichtbar)"}</option>)}
            <option value="!impressum">Impressum</option><option value="!datenschutz">Datenschutz</option>
          </select>
          <span className="gst-luft" />
          <a className="gst-knopf nur" href={adresse} target="_blank" rel="noopener noreferrer" title="Website öffnen" aria-label="Website öffnen"><ExternalLink size={16} /></a>
          <button type="button" className="gst-knopf" onClick={() => setGross(!gross)}>{gross ? <><Minimize2 size={15} /> Verkleinern</> : <><Maximize2 size={15} /> Groß</>}</button>
        </div>
        <div className={`gst-flaeche ${geraet}`} ref={setFlaeche}>
          <iframe key={seite} ref={rahmen} src={seite ? adresse : "/?gestalten=1"} title="Vorschau der Website" onLoad={rahmenFertig}
            style={{ width: breite, height: mass.h / faktor, transform: `scale(${faktor})`, left: Math.max(0, (mass.b - breite * faktor) / 2) }} />
        </div>
        {vorschlag && <p className="gst-band">Die Vorschau zeigt den Vorschlag des Assistenten.</p>}
        {!vorschlag && hinweise.length > 0 && <p className="gst-band warnt">{hinweise[0]}{hinweise.length > 1 ? ` (+${hinweise.length - 1})` : ""}</p>}
        <div className="gst-leiste unten">
          <button type="button" className="gst-knopf voll" onClick={speichern} disabled={!offen || laeuft || !!vorschlag}>{laeuft ? "Speichert…" : "Speichern"}</button>
          <button type="button" className="gst-knopf" onClick={() => { if (g.offen) g.verwerfen(); if (gespeichert) setArbeit(frisch(gespeichert)); }} disabled={!offen || laeuft}>Verwerfen</button>
          <button type="button" className="gst-knopf nur" onClick={rueckgaengig} disabled={arbeit ? !arbeit.zurueck.length : !g.kannZurueck} title="Rückgängig" aria-label="Rückgängig"><Undo2 size={16} /></button>
          <button type="button" className="gst-knopf nur" onClick={wiederholen} disabled={arbeit ? !arbeit.vor.length : !g.kannVor} title="Wiederholen" aria-label="Wiederholen"><Redo2 size={16} /></button>
          <span className={`gst-status ${g.meldung?.art === "fehler" ? "fehler" : ""}`} role="status">{offen ? "Nicht gespeichert" : g.meldung?.text || ""}{offen && g.meldung?.art === "fehler" ? ` – ${g.meldung.text}` : ""}
            {g.meldung && (!offen || g.meldung.art === "fehler") && !laeuft && <button type="button" className="meldung-zu" onClick={() => g.setMeldung(null)} title="Meldung schließen" aria-label="Meldung schließen">×</button>}</span>
          <button type="button" className="gst-knopf" onClick={() => setVerlauf(true)}><History size={15} /> Verlauf</button>
        </div>
      </section>

      <section className="gst-rechts" aria-label="Einstellungen">
        <div className="gst-wahl gst-bereiche" role="tablist" aria-label="Bereich">
          {BEREICHE.map(([k, n]) => <button key={k} type="button" role="tab" aria-selected={bereich === k} onClick={() => wechseln(k)}>{n}{k === "aktionen" && aktionAktiv && <i title="Eine Aktion läuft" />}</button>)}
        </div>
        {bereich === "gestalten" && <div className="gst-reiter" role="tablist">
          {REITER.map(([k, n]) => <button key={k} type="button" role="tab" aria-selected={reiter === k} onClick={() => { setReiter(k); senden({ aiy: "waehlen", art: k === "design" || k === "aufbau" ? null : wahl?.art ?? null, k: wahl?.k ?? "" }); }}>{n}</button>)}
        </div>}
        <div className="gst-inhalt" ref={inhaltRef}>
          {/* Der Assistent bleibt eingehaengt, damit eine laufende Antwort nicht verloren geht. */}
          <div hidden={bereich !== "gestalten" || reiter !== "assistent"} className="gst-chat-huelle">
            <Assistent stand={rein} wahl={wahl} verfuegbar={g.server.assistent} zeigen={s => { if (s) oeffnen(""); setVorschlag(s); }}
              uebernehmen={s => { setVorschlag(null); g.setzen(s); }} seiteAnlegen={(name, inhalt) => seiteAnlegen(name, seiteSaeubern(inhalt))} />
          </div>
          {bereich === "aktionen" && <Aktionen stand={entwurf} aendern={aendern} sprache={sprache} text={text} anlass={anlass} setAnlass={setAnlass} offen={baustein} ziele={ziele} effekt={effekt} setEffekt={setEffekt}
            oeffnen={id => { setBaustein(id); senden({ aiy: "waehlen", art: id ? "baustein" : null, k: id }); }} />}
          {bereich === "sprache" && sprache !== "de" && <Sprachen key={sprache} stand={entwurf} sprache={sprache as Zusatz} aendern={aendern} text={text} verfuegbar={g.server.assistent} gewaehlt={sprung}
            springen={k => { setSprung(k); senden({ aiy: "waehlen", art: k.startsWith("b.") ? "baustein" : "text", k: k.startsWith("b.") ? k.split(".")[1] : k }); }} />}
          {bereich === "gestalten" && reiter === "design" && <Design stand={entwurf} aendern={aendern} />}
          {bereich === "gestalten" && reiter === "aufbau" && <Aufbau stand={entwurf} aendern={aendern} waehlen={z => { if (oeffnen("")) waehlen(z); }} abschnittNeu={abschnittNeu} />}
          {bereich === "gestalten" && reiter === "auswahl" && <Auswahl stand={entwurf} aendern={aendern} wahl={wahl} waehlen={waehlen} sprache={sprache} text={text} stelle={stelle} bildWaehlen={setBildFuer} bildSetzen={bildSetzen}
            baustein={baustein} setBaustein={id => { setBaustein(id); if (id) senden({ aiy: "waehlen", art: "baustein", k: id }); }} abschnittWeg={abschnittWeg} ziele={ziele}
            geraet={geraet} setGeraet={setGeraet} flaeche={hintergrund} />}
          {bereich === "gestalten" && reiter === "seiten" && <Seiten seiten={seiten} offen={seite} oeffnen={oeffnen} neu={() => setNeueSeite(true)} arbeit={arbeit?.jetzt || null} bearbeiten={bearbeiten} loeschen={seiteLoeschen}
            stand={entwurf} aendern={aendern} baustein={baustein} setBaustein={setBaustein} ziele={ziele} />}
        </div>
      </section>

      {neueSeite && <NeueSeite seiten={seiten} verfuegbar={g.server.assistent} anlegen={seiteAnlegen} zu={() => setNeueSeite(false)} />}

      {bildFuer && <BildWahl titel={slot ? `${slot.ort}: ${slot.titel}` : "Hintergrundfoto"} form={slot?.form}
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
