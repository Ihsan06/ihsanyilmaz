// Dateien des Content-Studios: Bilder und fertige Videos.
//
// Ein Video-Beitrag (Reel) ist eine Liste aus dem Video und, wenn vorhanden,
// seinem Titelbild: ["/bilder/….mp4", "/bilder/….jpg"]. Eigene Spalten braucht
// es dafuer nicht. worker/planer/planer.js hat dieselben Regeln als Kopie.

export const STUDIO_DATEI = /^[a-f0-9]{24}\.(jpg|png|webp|mp4)$/;

export const istVideo = u => /\.mp4$/.test(String(u || ''));

// Liefert den Fehlersatz oder null.
export function videoFehler(bilder, format) {
  if (!bilder.some(istVideo)) return null;
  if (format === 'story') return 'Videos gehen nur als Beitrag raus, nicht als Story.';
  const passt = istVideo(bilder[0]) && bilder.length <= 2 && !bilder.slice(1).some(istVideo);
  return passt ? null : 'Ein Video-Beitrag besteht aus einem Video und höchstens einem Titelbild.';
}

// Wird eine Datei noch von einem Entwurf oder einem offenen Eintrag gebraucht?
// Bilder werden beim Einplanen neu gerechnet, Videos nicht: der geplante
// Beitrag und sein Entwurf zeigen auf dieselbe Datei.
export async function nochGebraucht(db, schluessel) {
  const muster = '%' + schluessel + '%';
  const [entwurf, offen] = await Promise.all([
    db.prepare('SELECT 1 FROM studio_entwuerfe WHERE bilder LIKE ?').bind(muster).first(),
    db.prepare("SELECT 1 FROM studio_warteschlange WHERE bilder LIKE ? AND status IN ('plan', 'geplant', 'laeuft', 'fehler')")
      .bind(muster).first()
  ]);
  return !!(entwurf || offen);
}
