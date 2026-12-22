"use client";
import { Smile, Clock, Euro, CheckCircle } from "lucide-react";
import { useLink, useSichtbar, useSprache } from "@/lib/sprache";

const ICONS = [Smile, Clock, Euro];

export default function About() {
  const { t } = useSprache();
  const link = useLink(), sichtbar = useSichtbar();
  const u = t.ueber;
  if (!sichtbar("ueber-mich")) return null;
  return (
    <section id="ueber-mich" className="relative surface-alt py-24 overflow-hidden">
      {/* Der lokale Bezug: Wuerzburg am Main als stiller Hintergrund */}
      <div className="projekte-bg" aria-hidden="true" />
      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <span className="eyebrow inline-block mb-3" data-t="ueber.eyebrow">{u.eyebrow}</span>
            <h2 className="display-h text-4xl md:text-5xl text-[var(--fg)] mb-8 leading-tight">
              <span data-t="ueber.titel1">{u.titel1}</span><br />
              <span className="accent-text" data-t="ueber.titel2">{u.titel2}</span>
            </h2>

            <div className="mb-8">
              <p className="text-[var(--fg-muted)] text-lg leading-relaxed" data-t="ueber.text">{u.text}</p>
              <a
                href={link("linkedin")} data-link="linkedin"
                target="_blank" rel="noopener noreferrer" aria-label={u.linkedinAria}
                className="inline-flex items-center gap-2 mt-5 text-sm font-medium hover:opacity-80 transition-opacity"
                style={{ color: "var(--accent)" }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
                <span data-t="ueber.linkedin">{u.linkedin}</span>
              </a>
            </div>

            <ul className="space-y-3">
              {u.werte.map((v, i) => (
                <li key={i} className="flex items-start gap-3">
                  <CheckCircle size={18} className="mt-0.5 shrink-0" style={{ color: "var(--accent)" }} />
                  <span className="text-[var(--fg)] text-sm" data-t={`ueber.werte.${i}`}>{v}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-6">
            {u.vorteile.map((h, i) => {
              const Icon = ICONS[i];
              return (
                <div key={i} className="card flex gap-4 p-6" data-t={`ueber.vorteile.${i}`}>
                  <div className="icon-tile flex-shrink-0 w-10 h-10"><Icon size={20} /></div>
                  <div>
                    <h4 className="display-h font-semibold text-[var(--fg)] mb-1" data-t={`ueber.vorteile.${i}.titel`}>{h.titel}</h4>
                    <p className="text-[var(--fg-muted)] text-sm leading-relaxed" data-t={`ueber.vorteile.${i}.text`}>{h.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
