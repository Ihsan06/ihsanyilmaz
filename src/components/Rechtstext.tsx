import { rechtHtml } from "../../functions/_lib/rechtseite.js";
import { BAUSTEIN_CSS } from "../../functions/_lib/bausteine.js";

// Impressum und Datenschutz: der gebaute Text aus functions/_lib/recht.js. Eine
// eigene Fassung setzt der Server beim Ausliefern in [data-recht] ein.
export default function Rechtstext({ art }: { art: "impressum" | "datenschutz" }) {
  return (
    <main className="surface-base min-h-screen pt-24 pb-16 recht">
      <style dangerouslySetInnerHTML={{ __html: BAUSTEIN_CSS }} />
      <div className="max-w-3xl mx-auto px-6 lg:px-8">
        <div data-recht={art} dangerouslySetInnerHTML={{ __html: rechtHtml(art) }} />
        <div className="mt-12">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="text-sm transition-colors hover:opacity-80" style={{ color: "var(--accent)" }}>← Zurück zur Startseite</a>
        </div>
      </div>
    </main>
  );
}
