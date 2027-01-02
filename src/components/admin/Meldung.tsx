// Eine Meldung, die man wegklicken kann. Ohne Text steht nichts da.
export default function Meldung({ text, zu, className = "mb-5 text-sm", farbe = "#dc2626" }: { text?: string | null; zu: () => void; className?: string; farbe?: string }) {
  if (!text) return null;
  return (
    <p className={`meldung ${className}`} style={farbe ? { color: farbe } : undefined} role="status">
      <span>{text}</span>
      <button type="button" className="meldung-zu" onClick={zu} title="Meldung schließen" aria-label="Meldung schließen">×</button>
    </p>
  );
}
