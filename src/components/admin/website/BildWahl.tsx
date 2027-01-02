"use client";
import { useEffect, useRef, useState } from "react";
import { RotateCw, Upload } from "lucide-react";
import { api } from "../AdminShell";
import { BILDER } from "@/lib/gestaltung";
import Meldung from "../Meldung";
import { Fenster, Wahl } from "./bausteine";

// Bild aussuchen und zuschneiden. Quellen: Galerie (nur freigegebene), die
// Bilder der Website, eigener Upload. Heraus kommt immer eine eigene Kopie
// unter /bilder/website/… (api/admin/gestaltung/bild).

type Eintrag = { pfad: string; titel: string };
type Vorrat = { schluessel: string; beschreibung?: string; freigabe: number };

export async function hochladen(blob: Blob): Promise<string> {
  const f = new FormData();
  f.append("datei", blob, "bild.jpg");
  const r = await fetch("/api/admin/gestaltung/bild", { method: "POST", body: f });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.ok) throw new Error(d.error || "Das Bild konnte nicht gespeichert werden.");
  return d.pfad;
}

const FORMATE = [{ wert: "0", name: "Original" }, { wert: String(16 / 9), name: "16:9" }, { wert: String(16 / 10), name: "16:10" }, { wert: String(4 / 3), name: "4:3" }, { wert: "1", name: "Quadrat" }, { wert: String(4 / 5), name: "Hoch 4:5" }];

export default function BildWahl({ titel, form, start, fertig, zu, ohneZuschnitt, formate }: {
  formate?: boolean;      // das Seitenverhaeltnis laesst sich waehlen, „form“ ist nur der Anfang
  titel: string; form?: number; start?: string; fertig: (pfad: string) => void; zu: () => void; ohneZuschnitt?: boolean;
}) {
  const [quelle, setQuelle] = useState<"galerie" | "website">("galerie");
  const [galerie, setGalerie] = useState<Eintrag[] | null>(null);
  const [bild, setBild] = useState<string | null>(start || null);
  const [fehler, setFehler] = useState("");
  const [laedt, setLaedt] = useState(false);

  useEffect(() => {
    api("/api/studio/vorrat")
      .then(d => setGalerie((d.bilder as Vorrat[]).filter(b => b.freigabe).map(b => ({ pfad: "/bilder/" + b.schluessel, titel: b.beschreibung || "" }))))
      .catch(e => { setGalerie([]); setFehler(e.message); });
  }, []);

  const nehmen = async (pfad: string) => {
    if (!ohneZuschnitt) { setBild(pfad); return; }
    if (pfad.startsWith("/leistungen/")) { fertig(pfad); return; }
    setLaedt(true); setFehler("");
    try { fertig((await api("/api/admin/gestaltung/bild", { method: "POST", body: JSON.stringify({ aus: pfad }) })).pfad); }
    catch (e) { setFehler(e instanceof Error ? e.message : "Das hat nicht geklappt."); setLaedt(false); }
  };
  const datei = (f?: File) => {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(f.type)) { setFehler("Nur JPG, PNG oder WebP."); return; }
    setFehler(""); setBild(URL.createObjectURL(f));
  };

  const liste = quelle === "galerie" ? galerie : [...new Map(BILDER.map(b => [b.bild, { pfad: b.bild, titel: b.titel }])).values()];
  return (
    <Fenster titel={titel} zu={zu} breit>
      {bild
        ? <Zuschnitt key={bild} src={bild} form={form} formate={formate} abbrechen={() => setBild(null)} fertig={fertig} />
        : <>
          <div className="gst-reihe">
            <div className="gst-wahl schmal">
              <button type="button" aria-checked={quelle === "galerie"} role="radio" onClick={() => setQuelle("galerie")}>Galerie</button>
              <button type="button" aria-checked={quelle === "website"} role="radio" onClick={() => setQuelle("website")}>Bilder der Website</button>
            </div>
            <label className="gst-knopf"><Upload size={15} /> Hochladen<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => datei(e.target.files?.[0])} /></label>
          </div>
          <Meldung text={fehler} zu={() => setFehler("")} className="gst-fehler" farbe="" />
          {!liste && <p className="gst-hinweis">Wird geladen…</p>}
          {liste && liste.length === 0 && !fehler && <p className="gst-hinweis">Keine freigegebenen Bilder in der Galerie.</p>}
          <div className="gst-bilder" aria-busy={laedt}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {liste?.map(b => <button key={b.pfad} type="button" disabled={laedt} title={b.titel} onClick={() => nehmen(b.pfad)}><img src={b.pfad} alt={b.titel} loading="lazy" /></button>)}
          </div>
        </>}
    </Fenster>
  );
}

// Ausschnitt ziehen, vergroessern, drehen, Licht. Gerechnet wird im Browser,
// gespeichert das fertige Bild. Der Lichtfilter rechnet beim Speichern selbst
// (canvas.filter fehlt in Safari) – mit denselben Formeln wie die CSS-Filter.
function Zuschnitt({ src, form: anfang, formate, abbrechen, fertig }: { src: string; form?: number; formate?: boolean; abbrechen: () => void; fertig: (pfad: string) => void }) {
  const cv = useRef<HTMLCanvasElement>(null), zug = useRef<{ x: number; y: number } | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null), [form, setForm] = useState(anfang || 0);
  const [v, setV] = useState({ zoom: 1, x: 0.5, y: 0.5, dreh: 0, hell: 100, kontrast: 100, farbe: 100 });
  const [status, setStatus] = useState<"" | "speichert">(""), [fehler, setFehler] = useState("");

  useEffect(() => {
    const i = new Image();
    i.onload = () => setImg(i);
    i.onerror = () => setFehler("Das Bild lässt sich nicht öffnen.");
    i.src = src;
  }, [src]);

  const quer = v.dreh % 180 !== 0;
  const bw = img ? (quer ? img.naturalHeight : img.naturalWidth) : 1, bh = img ? (quer ? img.naturalWidth : img.naturalHeight) : 1;
  const f = form || bw / bh;
  // Ausschnitt im gedrehten Bild
  const sw = Math.min(bw, bh * f) / v.zoom, sh = sw / f;
  const sx = (bw - sw) * v.x, sy = (bh - sh) * v.y;

  const malen = (c: HTMLCanvasElement, breite: number) => {
    const g = c.getContext("2d");
    if (!g || !img) return;
    c.width = Math.round(breite); c.height = Math.round(breite / f);
    const m = c.width / sw;
    g.imageSmoothingQuality = "high";
    g.setTransform(m, 0, 0, m, -sx * m, -sy * m);
    g.translate(bw / 2, bh / 2); g.rotate(v.dreh * Math.PI / 180);
    g.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
  useEffect(() => { if (cv.current && img) malen(cv.current, f >= 1 ? 1000 : 520); });

  const ziehen = (e: React.PointerEvent) => {
    if (!zug.current) return;
    const r = e.currentTarget.getBoundingClientRect(), dx = (e.clientX - zug.current.x) / r.width * sw, dy = (e.clientY - zug.current.y) / r.height * sh;
    zug.current = { x: e.clientX, y: e.clientY };
    const klemm = (n: number) => Math.min(1, Math.max(0, n));
    setV(a => ({ ...a, x: bw > sw ? klemm(a.x - dx / (bw - sw)) : a.x, y: bh > sh ? klemm(a.y - dy / (bh - sh)) : a.y }));
  };
  const speichern = async () => {
    setStatus("speichert"); setFehler("");
    try {
      const c = document.createElement("canvas");
      malen(c, Math.min(f >= 1 ? 1920 : 1000, Math.max(sw, 320)));
      if (v.hell !== 100 || v.kontrast !== 100 || v.farbe !== 100) {
        const g = c.getContext("2d")!, d = g.getImageData(0, 0, c.width, c.height), p = d.data, h = v.hell / 100, k = v.kontrast / 100, s = v.farbe / 100;
        for (let i = 0; i < p.length; i += 4) {
          const [r, gr, b] = [p[i], p[i + 1], p[i + 2]].map(x => (x * h - 127.5) * k + 127.5), l = 0.213 * r + 0.715 * gr + 0.072 * b;
          p[i] = l + (r - l) * s; p[i + 1] = l + (gr - l) * s; p[i + 2] = l + (b - l) * s;
        }
        g.putImageData(d, 0, 0);
      }
      const blob = await new Promise<Blob | null>(r => c.toBlob(r, "image/jpeg", 0.88));
      if (!blob) throw new Error("Das Bild konnte nicht berechnet werden.");
      fertig(await hochladen(blob));
    } catch (e) { setFehler(e instanceof Error ? e.message : "Das hat nicht geklappt."); setStatus(""); }
  };
  const regler = (k: "zoom" | "hell" | "kontrast" | "farbe", titel: string, min: number, max: number, schritt: number, einheit: string) => (
    <label className="gst-mini"><span>{titel}</span><input type="range" min={min} max={max} step={schritt} value={v[k]} onChange={e => setV({ ...v, [k]: Number(e.target.value) })} /><b>{k === "zoom" ? v.zoom.toFixed(1).replace(".", ",") : v[k]}{einheit}</b></label>
  );

  return (
    <div className="gst-zuschnitt">
      <div className="gst-buehne">
        <canvas ref={cv} style={{ filter: `brightness(${v.hell}%) contrast(${v.kontrast}%) saturate(${v.farbe}%)`, aspectRatio: String(f) }}
          onPointerDown={e => { zug.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={ziehen} onPointerUp={() => { zug.current = null; }} onPointerCancel={() => { zug.current = null; }} />
      </div>
      <div className="gst-zuschnitt-leiste">
        <p className="gst-hinweis">Ziehen verschiebt den Ausschnitt.</p>
        {formate && <Wahl titel="Format" wert={String(form)} werte={FORMATE} aendern={f => setForm(Number(f))} />}
        {regler("zoom", "Vergrößern", 1, 5, 0.1, "×")}
        {regler("hell", "Helligkeit", 50, 160, 1, " %")}
        {regler("kontrast", "Kontrast", 50, 160, 1, " %")}
        {regler("farbe", "Farbkraft", 0, 200, 1, " %")}
        <button type="button" className="gst-knopf" onClick={() => setV({ ...v, dreh: (v.dreh + 90) % 360 })}><RotateCw size={15} /> Drehen</button>
        <Meldung text={fehler} zu={() => setFehler("")} className="gst-fehler" farbe="" />
        <div className="gst-reihe unten">
          <button type="button" className="gst-knopf" onClick={abbrechen}>Anderes Bild</button>
          <button type="button" className="gst-knopf voll" onClick={speichern} disabled={!img || status === "speichert"}>{status === "speichert" ? "Wird übernommen…" : "Übernehmen"}</button>
        </div>
      </div>
    </div>
  );
}
