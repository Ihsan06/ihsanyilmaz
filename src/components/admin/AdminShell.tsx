"use client";
import { useEffect, useState, type ReactNode } from "react";
// Hinweis: lucide-react hat in dieser Version keine Marken-Icons (kein "Instagram") — daher Camera.
import { LayoutDashboard, Inbox, Camera, Euro, FolderOpen, LogOut, Lock, ChartNoAxesColumn, Images, Radar, Palette, ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Bildmarke } from "../Logo";

type Seite = {
  pfad: string;
  titel: string;
  icon: typeof LayoutDashboard;
  unter?: { pfad: string; titel: string }[];
};

// Jeder Punkt trägt sein Zeichen: in einer senkrechten Leiste liest sich eine
// reine Wörterliste wie ein Inhaltsverzeichnis, nicht wie ein Menü.
const SEITEN: Seite[] = [
  { pfad: "/admin", titel: "Übersicht", icon: LayoutDashboard },
  { pfad: "/admin/monitoring", titel: "Monitoring", icon: ChartNoAxesColumn },
  { pfad: "/admin/website", titel: "Website", icon: Palette },
  { pfad: "/admin/galerie", titel: "Galerie", icon: Images },
  {
    pfad: "/admin/instagram",
    titel: "Instagram",
    icon: Camera,
    unter: [
      { pfad: "/admin/content", titel: "Content erstellen" },
      { pfad: "/admin/planen", titel: "Content planen" },
      { pfad: "/admin/entwuerfe", titel: "Entwürfe" },
    ],
  },
  {
    pfad: "/admin/akquise/uebersicht",
    titel: "Vertrieb",
    icon: Radar,
    unter: [
      { pfad: "/admin/akquise/post", titel: "Brief/Post" },
      { pfad: "/admin/akquise", titel: "KFZ" },
      { pfad: "/admin/akquise/gastro", titel: "Gastro" },
    ],
  },
  {
    pfad: "/admin/finanzen",
    titel: "Finanzen",
    icon: Euro,
    unter: [
      { pfad: "/admin/finanzen/api", titel: "API & Verbrauch" },
      { pfad: "/admin/finanzen/steuer", titel: "Steuer" },
    ],
  },
  { pfad: "/admin/dokumente", titel: "Dokumente", icon: FolderOpen },
  { pfad: "/admin/anfragen", titel: "Anfragen", icon: Inbox },
];

// Zugeklappt wird im Browser gemerkt – unter denselben Namen wie in der Leiste
// der Studio-Seiten (public/admin/gemeinsam.js), damit das Menü beim Wechsel
// zwischen den Seiten so bleibt, wie man es verlassen hat.
const LEISTE = "adm-leiste";    // "zu" | "auf"
const GRUPPEN = "adm-gruppen";  // Pfade der zugeklappten Bereiche als JSON-Liste

function gemerkt(name: string) {
  if (typeof window === "undefined") return null; // beim Bauen gibt es keinen Browser
  try { return localStorage.getItem(name); } catch { return null; }
}
function leisteLesen() {
  return gemerkt(LEISTE) === "zu";
}
function gruppenLesen(): string[] {
  try {
    const g = JSON.parse(gemerkt(GRUPPEN) || "[]");
    return Array.isArray(g) ? g.filter(p => typeof p === "string") : [];
  } catch { return []; }
}
function merken(name: string, wert: string) {
  try { localStorage.setItem(name, wert); } catch { /* egal */ }
}

// Kleines "i" mit Erklaerung beim Drueberfahren – oder beim Antippen am
// Telefon (tabIndex macht es fokussierbar, focus-within haelt es offen).
// Mehr als ein title-Text: die Erklaerung darf Zeilen und Hervorhebungen haben.
export function InfoTipp({ children, breite = 330 }: { children: ReactNode; breite?: number }) {
  return (
    <span className="group relative inline-flex align-middle ml-1.5">
      <span
        tabIndex={0}
        aria-label="Erklärung"
        className="inline-flex items-center justify-center cursor-help"
        style={{
          width: 16, height: 16, borderRadius: "50%", fontSize: 10, fontWeight: 700,
          border: "1px solid var(--border)", color: "var(--fg-subtle)", background: "var(--card, #fff)",
        }}
      >
        i
      </span>
      <span
        role="tooltip"
        className="hidden group-hover:block group-focus-within:block absolute left-0 top-full z-40 mt-2 card p-3.5 text-[0.8rem] leading-relaxed text-[var(--fg-muted)]"
        style={{ width: breite, maxWidth: "calc(100vw - 2rem)", boxShadow: "0 10px 30px rgba(7,26,43,0.18)" }}
      >
        {children}
      </span>
    </span>
  );
}

export async function api(pfad: string, options: RequestInit = {}) {
  const res = await fetch(pfad, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const daten = await res.json().catch(() => ({}));
  // Die Studio-Endpunkte melden auf Deutsch ("fehler"), die aelteren auf
  // Englisch ("error"). Wer nur einen der beiden liest, zeigt dem Nutzer
  // statt "Kein Zugang zum Modell hinterlegt." nur "Es ist ein Fehler
  // aufgetreten." – und der Grund geht verloren.
  if (!res.ok || daten?.ok === false) {
    throw new Error(daten?.fehler || daten?.error || "Es ist ein Fehler aufgetreten.");
  }
  return daten;
}

export function euro(cent: number) {
  return (cent / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
}

export function datum(wert?: string | null) {
  if (!wert) return "—";
  // Drei Formate kommen aus der Datenbank: "2026-08-18" (nur Tag),
  // "2026-08-18 01:15:45" (SQLite datetime, Leerzeichen, ohne Zone) und
  // "2026-08-18T01:15:45.768Z" (ISO aus JavaScript, mit Z).
  //
  // Frueher wurde an alles mit T oder Leerzeichen ein "Z" angehaengt – bei
  // der dritten Form entstand dadurch "…768ZZ", ein ungueltiges Datum, und
  // die Funktion gab den rohen Zeitstempel zurueck. Zu sehen war das in der
  // Galerie und im Monitoring.
  const roh = wert.trim();
  const hatZone = /(Z|[+-]\d{2}:?\d{2})$/.test(roh);
  const text = roh.includes(" ") ? roh.replace(" ", "T") : roh;
  const d = new Date(hatZone || !text.includes("T") ? text : text + "Z");
  if (isNaN(d.getTime())) return wert;
  return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function Login({ onErfolg }: { onErfolg: () => void }) {
  const [passwort, setPasswort] = useState("");
  const [fehler, setFehler] = useState("");
  const [laedt, setLaedt] = useState(false);

  const absenden = async (e: React.FormEvent) => {
    e.preventDefault();
    setLaedt(true);
    setFehler("");
    try {
      await api("/api/admin/login", { method: "POST", body: JSON.stringify({ passwort }) });
      onErfolg();
    } catch (err) {
      setFehler(err instanceof Error ? err.message : "Anmeldung fehlgeschlagen.");
    } finally {
      setLaedt(false);
    }
  };

  return (
    <div className="admin-theme min-h-screen flex items-center justify-center px-6"
      style={{ background: "var(--tief)" }}>
      <form onSubmit={absenden} className="card w-full max-w-sm p-8">
        <div className="flex items-center gap-3 mb-5">
          <Bildmarke size={34} className="shrink-0 text-[var(--accent)]" />
          <div className="icon-tile w-9 h-9 ml-auto"><Lock size={17} /></div>
        </div>
        <h1 className="display-h text-2xl font-semibold text-[var(--fg)] mb-1">Adminbereich</h1>
        <p className="text-[var(--fg-muted)] text-sm mb-6">AIY · Ihsan Yilmaz</p>

        <label className="block text-sm text-[var(--fg-muted)] mb-1.5">Passwort</label>
        <input
          type="password" value={passwort} onChange={e => setPasswort(e.target.value)}
          autoFocus required className="field px-4 py-3 text-sm"
        />

        {fehler && <p className="mt-3 text-sm" style={{ color: "#ef4444" }}>{fehler}</p>}

        <button type="submit" disabled={laedt} className="btn-primary w-full mt-5 px-5 py-2.5 text-sm disabled:opacity-60">
          {laedt ? "Anmelden…" : "Anmelden"}
        </button>
      </form>
    </div>
  );
}

export default function AdminShell({
  titel, eyebrow, lead, children,
}: {
  titel: string; eyebrow?: string; lead?: ReactNode; children: ReactNode;
}) {
  const [status, setStatus] = useState<"pruefe" | "aus" | "an">("pruefe");
  const [pfad, setPfad] = useState("");
  // Gezeichnet wird die Leiste erst nach der Anmeldeprüfung, also nie auf dem
  // Server – deshalb darf der Anfangswert direkt aus dem Browser kommen.
  const [leisteZu, setLeisteZu] = useState(leisteLesen);
  const [gruppenZu, setGruppenZu] = useState<string[]>(gruppenLesen);

  const leisteKlappen = () => {
    setLeisteZu(!leisteZu);
    merken(LEISTE, leisteZu ? "auf" : "zu");
  };
  const gruppeKlappen = (p: string) => {
    const neu = gruppenZu.includes(p) ? gruppenZu.filter(g => g !== p) : [...gruppenZu, p];
    setGruppenZu(neu);
    merken(GRUPPEN, JSON.stringify(neu));
  };

  useEffect(() => {
    setPfad(window.location.pathname.replace(/\/$/, "") || "/admin");
    api("/api/admin/me")
      .then(d => setStatus(d.angemeldet ? "an" : "aus"))
      .catch(() => setStatus("aus"));
  }, []);

  const abmelden = async () => {
    await api("/api/admin/logout", { method: "POST" }).catch(() => {});
    setStatus("aus");
  };

  if (status === "pruefe") {
    return (
      <div className="admin-theme min-h-screen flex items-center justify-center">
        <p className="text-[var(--fg-subtle)] text-sm">Wird geladen…</p>
      </div>
    );
  }

  if (status === "aus") return <Login onErfolg={() => setStatus("an")} />;

  // Ein Punkt gilt auch als aktiv, wenn eine seiner Unterseiten offen ist.
  const istAktiv = (s: Seite) =>
    pfad === s.pfad || (s.pfad !== "/admin" && pfad.startsWith(s.pfad + "/")) || !!s.unter?.some(u => u.pfad === pfad);

  // Für die Handy-Ansicht: die Unterpunkte des gerade offenen Bereichs
  const aktiveUnter = SEITEN.find(s => istAktiv(s) && s.unter)?.unter;

  const jahr = new Date().getFullYear();

  return (
    <div className={`admin-theme min-h-screen flex flex-col ${leisteZu ? "leiste-zu" : ""}`}>
      <aside className="admin-leiste">
        <div className="leiste-kopf flex items-center">
        <a href="/admin" className="leiste-marke flex items-center gap-2.5 px-6 py-5 no-underline" style={{ color: "#fff" }}>
          <Bildmarke size={30} className="shrink-0" />
          <span className="leiste-wort flex flex-col leading-none">
            <span className="font-display text-xl font-bold tracking-tight">AIY</span>
            <span className="text-[0.62rem] font-semibold uppercase tracking-[0.1em] mt-1"
              style={{ color: "rgba(255,255,255,0.6)" }}>
              Verwaltung
            </span>
          </span>
        </a>
        {/* Am Handy ist die Leiste ein Kopfblock – Abmelden steht dort neben der Marke */}
        <button
          onClick={abmelden}
          className="lg:hidden ml-auto mr-4 inline-flex items-center gap-2 px-3 py-2 rounded-[9px] text-sm"
        >
          <LogOut size={16} /> Abmelden
        </button>
        <button
          type="button"
          onClick={leisteKlappen}
          className="leiste-klapp"
          aria-expanded={!leisteZu}
          aria-label={leisteZu ? "Menü ausklappen" : "Menü einklappen"}
          title={leisteZu ? "Menü ausklappen" : "Menü einklappen"}
        >
          {leisteZu ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
        </div>

        <nav className="flex lg:flex-col gap-1 px-3 pb-4 overflow-x-auto lg:overflow-x-visible"
          aria-label="Bereiche">
          {SEITEN.map(s => {
            const aktiv = istAktiv(s);
            const zu = gruppenZu.includes(s.pfad);
            const id = "unter" + s.pfad.replaceAll("/", "-");
            return (
              <div key={s.pfad} className={`leiste-gruppe ${zu ? "zu" : ""}`}>
                <a
                  href={s.pfad}
                  aria-current={aktiv ? "page" : undefined}
                  title={leisteZu && !s.unter ? s.titel : undefined}
                  className={`leiste-punkt flex items-center gap-3 px-3.5 py-2.5 rounded-[9px] text-sm font-medium whitespace-nowrap no-underline transition-colors ${aktiv ? "aktiv" : ""}`}
                >
                  <s.icon size={18} className="shrink-0" />
                  <span className="leiste-wort">{s.titel}</span>
                </a>

                {s.unter && (
                  <button
                    type="button"
                    onClick={() => gruppeKlappen(s.pfad)}
                    className="leiste-pfeil"
                    aria-expanded={!zu}
                    aria-controls={id}
                    aria-label={`Unterseiten von ${s.titel} ${zu ? "ausklappen" : "einklappen"}`}
                  >
                    <ChevronDown size={16} />
                  </button>
                )}

                {/* Eingeklappt erscheinen die Unterpunkte neben dem Zeichen,
                    mit dem Bereich als Überschrift. */}
                {s.unter && (
                  <div className="leiste-unter" id={id}><div>
                    <p className="leiste-unter-titel">{s.titel}</p>
                    {s.unter.map(u => (
                      <a
                        key={u.pfad}
                        href={u.pfad}
                        className={`px-2.5 py-1.5 rounded-[7px] text-[0.83rem] no-underline transition-colors ${pfad === u.pfad ? "unter-aktiv" : ""}`}
                        style={pfad === u.pfad ? { background: "rgba(255,255,255,0.10)" } : undefined}
                      >
                        {u.titel}
                      </a>
                    ))}
                  </div></div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Handy: Unterpunkte des offenen Bereichs als zweite Zeile */}
        {aktiveUnter && (
          <div className="flex lg:hidden gap-1.5 px-3 pb-3 pt-2.5 overflow-x-auto"
            style={{ borderTop: "1px solid rgba(255,255,255,0.09)" }}>
            {aktiveUnter.map(u => (
              <a
                key={u.pfad}
                href={u.pfad}
                className="px-3 py-1.5 rounded-full text-[0.8rem] whitespace-nowrap no-underline transition-colors"
                style={pfad === u.pfad
                  ? { background: "var(--accent)", color: "#fff" }
                  : { background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.75)" }}
              >
                {u.titel}
              </a>
            ))}
          </div>
        )}

        {/* Rechner: Abmelden ganz unten in der Leiste, wie auf den Studio-Seiten */}
        <div className="hidden lg:flex mt-auto flex-col px-3 pt-4 pb-5"
          style={{ borderTop: "1px solid rgba(255,255,255,0.09)" }}>
          <button
            onClick={abmelden}
            aria-label="Abmelden"
            title={leisteZu ? "Abmelden" : undefined}
            className="flex items-center justify-center gap-3 px-3.5 py-2.5 rounded-[9px] text-sm font-medium whitespace-nowrap"
          >
            <LogOut size={18} className="shrink-0" /> <span className="leiste-wort">Abmelden</span>
          </button>
        </div>
      </aside>

      <div className="admin-inhalt flex-1 flex flex-col">
        <main className="admin-haupt flex-1 px-6 lg:px-8 pt-7 lg:pt-10 pb-12 w-full min-w-0">
          <div className="mb-8">
            {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
            <h1 className="display-h text-3xl font-semibold text-[var(--fg)]">{titel}</h1>
            {lead && <p className="text-[var(--fg-muted)] mt-2">{lead}</p>}
          </div>
          {children}
        </main>

        <footer className="admin-haupt border-t border-[var(--border)] px-6 lg:px-8 py-4">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-[var(--fg-subtle)]">
            <span>© {jahr} AIY · Ihsan Yilmaz — Verwaltung</span>
            <nav className="flex flex-wrap gap-5">
              <a href="/" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--accent)] transition-colors">Website ansehen ↗</a>
              <a href="/impressum" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--accent)] transition-colors">Impressum</a>
              <a href="/datenschutz" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--accent)] transition-colors">Datenschutz</a>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
