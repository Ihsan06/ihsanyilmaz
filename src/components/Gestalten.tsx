"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSprache } from "@/lib/sprache";
import type { SeitenLink, Stand } from "@/lib/gestaltung";
import type { Sprache } from "@/lib/texte";

// Die Vorschau-Seite des Gestalters (Admin → Website). Laeuft nur im Rahmen
// dort, nie bei Besuchern (GestaltenLader.tsx).
//
// Von der Verwaltung kommen Entwurf, CSS und Sprache; zurueck gehen Klicks:
// welcher Text, welches Bild, welcher Abschnitt gemeint ist – und was in der
// kleinen Leiste am Element gedrueckt wurde. Entschieden und gespeichert wird
// drueben. Die Rahmen um Elemente sind eigene Ebenen ueber der Seite: die
// Elemente selbst gehoeren React und bleiben unberuehrt.

type Art = "text" | "bild" | "abschnitt" | "baustein";
type Ziel = { art: Art; k: string; el: HTMLElement };
type VonDrueben =
  | { aiy: "stand"; stand: Stand; css: string; sprache: Sprache; aktion: string; effekt: boolean; seiten: SeitenLink[] }
  | { aiy: "waehlen"; art: Art | null; k: string }
  | { aiy: "namen"; namen: Record<string, string>; titel: string };

const senden = (d: object) => window.parent.postMessage(d, window.location.origin);
const px = (el: Element) => Math.round(parseFloat(getComputedStyle(el).fontSize) * ((el as Element & { currentCSSZoom?: number }).currentCSSZoom || 1));

function sichtbar(el: Element) {
  const s = getComputedStyle(el), r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && s.visibility !== "hidden";
}
// Dieselbe Stelle kann mehrfach stehen (Menue und Fusszeile) – die sichtbare,
// am naechsten zur Mitte des Fensters.
function finden(art: Art, k: string): HTMLElement | null {
  const wahl = art === "abschnitt" ? `#${CSS.escape(k)}` : art === "baustein" ? `[data-b="${CSS.escape(k)}"]` : art === "bild" ? `[data-bild="${CSS.escape(k)}"]` : `[data-t="${CSS.escape(k)}"],[data-g="${CSS.escape(k)}"]`;
  const alle = [...document.querySelectorAll<HTMLElement>(wahl)].filter(sichtbar), mitte = window.innerHeight / 2;
  return alle.sort((a, b) => Math.abs(a.getBoundingClientRect().top - mitte) - Math.abs(b.getBoundingClientRect().top - mitte))[0] || null;
}

// Steht die Stelle auf einer verdeckten Folie, diese nach vorn holen.
function aufklappen(art: Art, k: string) {
  const el = document.querySelector<HTMLElement>(art === "bild" ? `[data-bild="${CSS.escape(k)}"]` : `[data-t="${CSS.escape(k)}"],[data-g="${CSS.escape(k)}"]`);
  const folie = el?.closest(".slider-folie");
  if (!el || !folie) return false;
  const nr = (e: Element) => [...e.parentElement!.children].filter(x => x.className.split(" ")[0] === e.className.split(" ")[0]).indexOf(e);
  if (!folie.classList.contains("aktiv")) document.querySelector<HTMLElement>(`[data-kapitel="${nr(folie)}"]`)?.click();
  const ansicht = el.closest(".ansicht");
  if (ansicht) setTimeout(() => folie.querySelectorAll<HTMLElement>(".ansicht-wahl [role=tab]")[nr(ansicht)]?.click(), 60);
  return true;
}

function zielVon(e: Element | null): Ziel | null {
  if (!e || e.closest(".g-ebene")) return null;
  const baustein = e.closest<HTMLElement>("[data-b]");
  if (baustein) return { art: "baustein", k: baustein.dataset.b!, el: baustein };
  const bild = e.closest<HTMLElement>("[data-bild]");
  if (bild) return { art: "bild", k: bild.dataset.bild!, el: bild };
  // Neben der Schrift getroffen (Zeichen, Rand des Knopfs): gemeint ist seine Aufschrift.
  const text = e.closest<HTMLElement>("[data-t],[data-g]"), knopf = e.closest("a,button")?.querySelector<HTMLElement>("[data-t]");
  const el = knopf && !text?.matches("a,button,a *,button *") ? knopf : text;
  if (el) return { art: "text", k: (el.dataset.t || el.dataset.g)!, el };
  const ab = e.closest<HTMLElement>("main > section[id]");
  return ab ? { art: "abschnitt", k: ab.id, el: ab } : null;
}

// Der Text, den „Text ändern“ meint: die Stelle selbst oder der Text im Baustein.
function textIn(z: Ziel): { el: HTMLElement; k: string } | null {
  const el = z.art === "baustein" ? (z.el.matches("[data-t]") ? z.el : z.el.querySelector<HTMLElement>("[data-t]")) : z.art === "text" ? z.el : null;
  return el?.dataset.t ? { el, k: el.dataset.t } : null;
}

export default function Gestalten() {
  const { setStand, setSpracheNur, setAktion, setHalten, setEffekt, setSeiten } = useGestalterZugang();
  const [namen, setNamen] = useState<Record<string, string>>({});
  const [wahl, setWahl] = useState<{ art: Art; k: string } | null>(null);
  const [zeiger, setZeiger] = useState<Ziel | null>(null);
  const [schreibt, setSchreibt] = useState(false);
  const rahmenWahl = useRef<HTMLDivElement>(null), rahmenZeiger = useRef<HTMLDivElement>(null), leiste = useRef<HTMLDivElement>(null);
  const jetzt = useRef({ wahl, zeiger, schreibt });
  useEffect(() => { jetzt.current = { wahl, zeiger, schreibt }; });

  // Verwaltung → Vorschau
  useEffect(() => {
    setHalten(true);
    const stil = document.getElementById("gestaltung") || document.head.appendChild(Object.assign(document.createElement("style"), { id: "gestaltung" }));
    const hoeren = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent || !e.data?.aiy) return;
      const d = e.data as VonDrueben;
      if (d.aiy === "stand") {
        document.head.append(stil);                    // immer zuletzt, damit es gewinnt
        stil.textContent = d.css;
        setStand(d.stand); setSpracheNur(d.sprache); setAktion(d.aktion); setEffekt(d.effekt); setSeiten(d.seiten);
        requestAnimationFrame(() => window.dispatchEvent(new Event("aiy:gestaltung")));
      }
      if (d.aiy === "namen") setNamen(d.namen);
      if (d.aiy === "waehlen") {
        if (!d.art) { setWahl(null); return; }
        setWahl({ art: d.art, k: d.k });
        const hin = () => {
          const el = finden(d.art!, d.k), r = el?.getBoundingClientRect();
          if (el && d.art === "text") senden({ aiy: "mass", k: d.k, px: px(el) });
          if (el && r && (r.bottom < 80 || r.top > window.innerHeight - 80)) el.scrollIntoView({ behavior: "smooth", block: d.art === "abschnitt" ? "start" : "center" });
        };
        if (finden(d.art, d.k)) hin(); else { aufklappen(d.art, d.k); setTimeout(hin, 750); }      // oder es entsteht gerade erst
      }
    };
    window.addEventListener("message", hoeren);
    senden({ aiy: "bereit" });
    return () => window.removeEventListener("message", hoeren);
  }, [setStand, setSpracheNur, setAktion, setHalten, setEffekt, setSeiten]);

  // Klicken, Zeigen, Schreiben
  useEffect(() => {
    let bearbeitet: { el: HTMLElement; k: string; knoten: Node[]; alt: string } | null = null;

    const fertig = (uebernehmen: boolean) => {
      const b = bearbeitet;
      if (!b) return;
      bearbeitet = null;
      const neu = b.el.innerText.replace(/\u00a0/g, " ").replace(/\n+$/, "");
      // Die urspruenglichen Knoten zuruecklegen: React haelt daran fest und
      // setzt den neuen Wortlaut gleich selbst ein.
      b.el.removeAttribute("contenteditable");
      b.el.style.removeProperty("cursor");
      b.el.replaceChildren(...b.knoten);
      setSchreibt(false);
      if (uebernehmen && neu !== b.alt) senden({ aiy: "text", k: b.k, wert: neu });
    };
    const schreiben = (ziel: Ziel) => {
      const z = textIn(ziel);
      if (!z || z.el.querySelector("[data-t],svg,img,input")) return;
      fertig(true);
      bearbeitet = { el: z.el, k: z.k, knoten: [...z.el.childNodes], alt: z.el.innerText };
      // Bausteine zeigen beim Schreiben ihre Rohfassung – mit [Wort](Adresse) statt fertigem Link.
      if (z.el.dataset.roh !== undefined) { z.el.replaceChildren(document.createTextNode(z.el.dataset.roh)); bearbeitet.alt = z.el.innerText; }
      z.el.setAttribute("contenteditable", "plaintext-only");
      z.el.style.cursor = "text";
      z.el.focus();
      const s = window.getSelection(); if (s) { s.selectAllChildren(z.el); }
      setSchreibt(true);
    };
    const waehlen = (z: Ziel) => {
      setWahl({ art: z.art, k: z.k });
      const ab = z.el.closest("main > section[id],[data-anlass]");
      senden({ aiy: "wahl", art: z.art, k: z.k, px: px(z.el), abschnitt: ab?.id || "", breite: Math.round(z.el.getBoundingClientRect().width) });
    };

    const klick = (e: MouseEvent) => {
      const el = e.target as Element;
      if (el.closest(".g-ebene")) return;
      if (bearbeitet) { if (bearbeitet.el.contains(el)) { e.preventDefault(); e.stopPropagation(); return; } fertig(true); }
      const reiter = el.closest('[role="tab"],[role="radio"],.slider-pfeil,.ansicht-pfeil,.sprachwahl,.aktion-zu,[aria-label="Menü"]');
      if (el.closest("a")) e.preventDefault();
      const z = zielVon(el);
      if (!reiter) { e.preventDefault(); e.stopPropagation(); }        // Umschalter bleiben, was sie sind
      if (z && !(reiter && !el.closest("[data-t]"))) waehlen(z);
    };
    const doppelt = (e: MouseEvent) => { const z = zielVon(e.target as Element); if (z?.art === "text" || z?.art === "baustein") { e.preventDefault(); schreiben(z); } };
    const zeigen = (e: MouseEvent) => {
      const z = bearbeitet ? null : zielVon(e.target as Element);
      if ((e.target as Element).closest?.(".g-ebene")) return;
      setZeiger(v => (v?.el === z?.el ? v : z));
    };
    const taste = (e: KeyboardEvent) => {
      if (bearbeitet) {
        if (e.key === "Escape") { e.preventDefault(); fertig(false); }
        if (e.key === "Enter" && !e.shiftKey && !bearbeitet.el.classList.contains("bs-text")) { e.preventDefault(); fertig(true); }
        e.stopPropagation();
        return;
      }
      const m = e.metaKey || e.ctrlKey, t = e.key.toLowerCase();
      if (m && (t === "z" || t === "y" || t === "s")) { e.preventDefault(); senden({ aiy: "taste", name: t === "s" ? "speichern" : t === "y" || e.shiftKey ? "vor" : "zurueck" }); }
      if (e.key === "Escape") { setWahl(null); senden({ aiy: "taste", name: "esc" }); }
    };
    const raus = (e: FocusEvent) => { if (bearbeitet && e.target === bearbeitet.el) fertig(true); };
    const nichtSenden = (e: Event) => { e.preventDefault(); e.stopPropagation(); };
    const befehl = (e: Event) => { const w = jetzt.current.wahl; const el = w && finden(w.art, w.k); if (el && (e as CustomEvent).detail === "schreiben") schreiben({ ...w!, el }); };

    document.addEventListener("click", klick, true);
    document.addEventListener("dblclick", doppelt, true);
    document.addEventListener("mouseover", zeigen, true);
    document.addEventListener("keydown", taste, true);
    document.addEventListener("focusout", raus, true);
    document.addEventListener("submit", nichtSenden, true);
    window.addEventListener("aiy:befehl", befehl);
    return () => {
      fertig(true);
      document.removeEventListener("click", klick, true); document.removeEventListener("dblclick", doppelt, true);
      document.removeEventListener("mouseover", zeigen, true); document.removeEventListener("keydown", taste, true);
      document.removeEventListener("focusout", raus, true); document.removeEventListener("submit", nichtSenden, true);
      window.removeEventListener("aiy:befehl", befehl);
    };
  }, []);

  // Die Rahmen laufen mit – auch waehrend die Seite rollt oder sich aendert.
  useEffect(() => {
    let raf = 0;
    const legen = (kasten: HTMLElement | null, el: HTMLElement | null, rand: number) => {
      if (!kasten) return;
      if (!el || !el.isConnected || !sichtbar(el)) { kasten.style.display = "none"; return; }
      const r = el.getBoundingClientRect();
      kasten.style.cssText = `--g-zoom:${kasten.style.getPropertyValue("--g-zoom") || 1};display:block;left:${r.left - rand}px;top:${r.top - rand}px;width:${r.width + rand * 2}px;height:${r.height + rand * 2}px`;
    };
    const lauf = () => {
      raf = requestAnimationFrame(lauf);
      // Die Vorschau ist verkleinert – Leiste und Schild bleiben lesbar gross.
      const rahmen = window.frameElement, f = rahmen ? Math.min(2.2, window.innerWidth / Math.max(1, rahmen.getBoundingClientRect().width)) : 1;
      leiste.current?.style.setProperty("zoom", String(f * 0.92));
      rahmenZeiger.current?.style.setProperty("--g-zoom", String(f * 0.92));
      const { wahl: w, zeiger: z, schreibt: s } = jetzt.current;
      const el = w ? finden(w.art, w.k) : null;
      legen(rahmenWahl.current, el, w?.art === "abschnitt" ? -2 : 4);
      legen(rahmenZeiger.current, z && z.el !== el && !s ? z.el : null, z?.art === "abschnitt" ? -2 : 3);
      const l = leiste.current;
      if (l) {
        if (!el || s || !sichtbar(el)) l.style.display = "none";
        else {
          l.style.display = "flex";
          const textlich = w!.art === "text" || w!.art === "baustein", r = el.getBoundingClientRect(), z = f * 0.92, h = l.offsetHeight * z, b = l.offsetWidth * z;
          let oben = textlich ? r.top - h - 12 : Math.max(r.top, 64) + 12;
          if (textlich && oben < 68) oben = r.bottom + 12;
          const links = textlich ? r.left - 4 : r.right - b - 14;
          l.style.top = `${Math.min(oben, window.innerHeight - h - 8) / z}px`;
          l.style.left = `${Math.max(8, Math.min(links, window.innerWidth - b - 8)) / z}px`;
        }
      }
    };
    raf = requestAnimationFrame(lauf);
    return () => cancelAnimationFrame(raf);
  }, []);

  const tun = (name: string, extra: object = {}) => () => senden({ aiy: "befehl", name, ...wahl, ...extra });
  const el = wahl?.art === "text" || wahl?.art === "baustein" ? finden(wahl.art, wahl.k) : null;
  const tippbar = !!el && !!textIn({ ...wahl!, el }) && (wahl!.art === "baustein" || !el.querySelector("[data-t],svg,img"));
  const schreibknopf = tippbar && <button onClick={() => window.dispatchEvent(new CustomEvent("aiy:befehl", { detail: "schreiben" }))} title="Text direkt hier ändern (oder Doppelklick)">Text ändern</button>;

  return createPortal(
    <div className="g-ebene">
      <style>{STIL}</style>
      <div ref={rahmenZeiger} className="g-rahmen zeigt"><span>{zeiger ? namen[`${zeiger.art}:${zeiger.k}`] : ""}</span></div>
      <div ref={rahmenWahl} className={`g-rahmen gewaehlt ${schreibt ? "schreibt" : ""}`} />
      <div ref={leiste} className="g-leiste" role="toolbar">
        {wahl?.art === "text" && <>
          {schreibknopf}
          <button onClick={tun("groesse", { um: -5 })} title="Kleiner">A−</button>
          <button onClick={tun("groesse", { um: 5 })} title="Größer">A+</button>
          <button onClick={tun("aus")} title="Ausblenden oder wieder zeigen">Aus/An</button>
        </>}
        {wahl?.art === "baustein" && <>
          {schreibknopf}
          <button onClick={tun("hoch")} title="Nach oben">▲</button>
          <button onClick={tun("runter")} title="Nach unten">▼</button>
          <button onClick={tun("weg")} title="Baustein entfernen">Entfernen</button>
        </>}
        {wahl?.art === "bild" && <button onClick={tun("bild")} title="Anderes Bild wählen oder zuschneiden">Bild ändern</button>}
        {wahl?.art === "abschnitt" && <>
          <b>{namen[`abschnitt:${wahl.k}`]}</b>
          {wahl.k !== "leistungen" && <>
            <button onClick={tun("hoch")} title="Nach oben">▲</button>
            <button onClick={tun("runter")} title="Nach unten">▼</button>
          </>}
          <button onClick={tun("bild")} title="Foto hinter den Abschnitt legen oder austauschen">Hintergrundfoto</button>
          {!["leistungen", "kontakt"].includes(wahl.k) && <button onClick={tun("aus")} title="Abschnitt ausblenden">Ausblenden</button>}
        </>}
      </div>
    </div>,
    document.body,
  );
}

// Sprache setzen, ohne sie im Browser zu merken – die Vorschau soll die
// eigene Einstellung auf der Website nicht umstellen.
function useGestalterZugang() {
  const { setStand, setSprache, setAktion, setHalten, setEffekt, setSeiten } = useSprache();
  const nur = useRef(setSprache);
  useEffect(() => { nur.current = setSprache; });
  const [setSpracheNur] = useState(() => (s: Sprache) => {
    let alt: string | null = null;
    try { alt = localStorage.getItem("aiy-sprache"); } catch {}
    nur.current(s);
    try { if (alt === null) localStorage.removeItem("aiy-sprache"); else localStorage.setItem("aiy-sprache", alt); } catch {}
  });
  return { setStand, setSpracheNur, setAktion, setHalten, setEffekt, setSeiten };
}

const STIL = `
.g-ebene{position:fixed;inset:0;z-index:2147483000;pointer-events:none;font-family:system-ui,sans-serif}
.g-rahmen{position:fixed;display:none;border-radius:6px;pointer-events:none}
.g-rahmen.zeigt{border:1.5px dashed rgba(255,196,87,.9)}
.g-rahmen.zeigt span{position:absolute;left:-1px;bottom:100%;margin-bottom:3px;zoom:var(--g-zoom,1);background:#FFC457;color:#1a1205;font-size:11px;font-weight:600;line-height:1;padding:4px 7px;border-radius:5px;white-space:nowrap}
.g-rahmen.zeigt span:empty{display:none}
.g-rahmen.gewaehlt{border:2px solid #FF6B57;box-shadow:0 0 0 3px rgba(255,107,87,.22)}
.g-rahmen.schreibt{border-color:#3DD68C;box-shadow:0 0 0 3px rgba(61,214,140,.25)}
.g-leiste{position:fixed;display:none;align-items:center;gap:2px;padding:4px;border-radius:10px;background:#10181f;border:1px solid rgba(255,255,255,.16);box-shadow:0 12px 34px rgba(0,0,0,.55);pointer-events:auto;white-space:nowrap}
.g-leiste b{color:#fff;font-size:12px;padding:0 8px}
.g-leiste button{all:unset;cursor:pointer;color:#fff;font-size:12.5px;font-weight:600;padding:7px 10px;border-radius:7px}
.g-leiste button:hover{background:rgba(255,255,255,.14)}
[contenteditable]{outline:none}
iframe{pointer-events:none}
html{scroll-behavior:auto!important}
`;
