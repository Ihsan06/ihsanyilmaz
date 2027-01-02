"use client";
import Logo from "./Logo";
import { InstaZeichen } from "./Instagram";
import { useLink, useSprache } from "@/lib/sprache";

export default function Footer() {
  const { t, seiten } = useSprache();
  const link = useLink();
  const year = new Date().getFullYear();
  const links = [
    ["nav.leistungen", t.nav.leistungen, link("nav.leistungen")], ["nav.ueberMich", t.nav.ueberMich, link("nav.ueberMich")], ["nav.projekte", t.nav.projekte, link("nav.projekte")],
    ["nav.kontakt", t.nav.kontakt, link("nav.kontakt")], ["fuss.impressum", t.fuss.impressum, { href: "/impressum" }], ["fuss.datenschutz", t.fuss.datenschutz, { href: "/datenschutz" }],
  ] as const;
  return (
    <footer className="fuss">
      {/* Aufbau wie bei autohaus-diezmann.de: links Marke mit Anschrift,
          Mitte runde Social-Media-Knoepfe, rechts die Links, darunter das
          Copyright ueber die volle Breite. Unter 1024 px einspaltig, mittig. */}
      <div className="fuss-innen">
        <div className="fuss-marke">
          <div className="text-[var(--fg)]"><Logo size={34} /></div>
          <p className="fuss-anschrift">
            <span data-t="daten.strasse">{t.daten.strasse}</span> · <span data-t="daten.ort">{t.daten.ort}</span><br />
            <a href={`mailto:${t.daten.email}`} data-mail="" data-t="daten.email">{t.daten.email}</a>
          </p>
        </div>

        <div className="fuss-social" aria-label="Social Media">
          <a {...link("instagram")} data-g="instagram.folgen" aria-label="Instagram">
            <InstaZeichen groesse={20} />
          </a>
          <a {...link("linkedin")} data-g="ueber.linkedin" aria-label={t.ueber.linkedinAria}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
          </a>
        </div>

        <nav className="fuss-links">
          {links.map(([k, l, a]) => <a key={k} {...a} data-t={k}>{l}</a>)}
          {/* Selbst angelegte Seiten (Admin → Website → Seiten) */}
          {seiten.map(s => <a key={s.slug} href={`/website/${s.slug}`}>{s.titel}</a>)}
        </nav>

        <p className="fuss-copy">© {year} AIY · Ihsan Yilmaz. <span data-t="fuss.rechte">{t.fuss.rechte}</span></p>
      </div>
    </footer>
  );
}
