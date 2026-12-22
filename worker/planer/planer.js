// aiy-planer – der Cron-Worker hinter "Content planen".
//
// Laeuft alle fuenf Minuten (siehe wrangler.jsonc), nimmt sich die faelligen
// Eintraege der studio_warteschlange und reicht sie bei Instagram ein.
// Die Bilder wurden beim Einplanen schon zugeschnitten und liegen in R2;
// Instagram laedt sie ueber die oeffentliche Adresse https://ihsan-yilmaz.de
// herunter. Nach dem Posten werden die Zwischenkopien weggeraeumt.
//
// Der Instagram-Teil ist bewusst dieselbe Logik wie in
// functions/api/studio/veroeffentlichen.js – ein Worker kann Pages-Functions
// nicht importieren, deshalb liegt hier eine Kopie des Kerns. Wer dort etwas
// aendert, aendert es auch hier.

const BASIS = 'https://graph.instagram.com';
const DOMAIN = 'https://ihsan-yilmaz.de';
// Gleiche Abstufung wie in functions/api/studio/veroeffentlichen.js – die
// beiden Dateien teilen sich diesen Ablauf, weil ein Worker keine
// Pages-Function importieren kann.
const ABSTAENDE = [250, 400, 650, 900, 1300, 1800, 2400, 3000, 3500];
// Videos brauchen laenger als Bilder. Meta raet zu hoechstens fuenf Minuten
// Nachfragen; wenige, groessere Abstaende halten die Zahl der Anfragen je Lauf
// klein.
const ABSTAENDE_VIDEO = [5, 10, 15, 20, 30, 40, 60, 60, 60].map(s => s * 1000);
const JE_LAUF = 3;        // mehr als drei je Lauf waere kein Zeitplan, sondern ein Schwall

// Fuer Beitraege aus dem Redaktionsplan (plan = 1). Den schaut niemand taeglich
// an, deshalb hilft er sich bei Stoerungen selbst.
const VERSUCHE = 3;                          // so oft wird es probiert
const PAUSEN = [0, 20 * 60000, 2 * 3600000]; // Wartezeit vor dem naechsten Anlauf
const HAENGT = 20 * 60000;                   // so lange braucht kein Lauf
const ENDE_IN = 14 * 86400000;               // so frueh kommt der Hinweis, dass der Plan auslaeuft

export default {
  async scheduled(ereignis, env, ctx) {
    ctx.waitUntil(Promise.allSettled([faelligesPosten(env), taeglich(env), planPruefen(env)]));
  }
};

// Einmal am Tag: Follower-Stand festhalten und den Instagram-Zugang
// verlaengern. Beides geschah frueher nur, wenn jemand die Instagram-Seite im
// Adminbereich oeffnete – blieb der Besuch 60 Tage aus, waere der Zugang
// abgelaufen und nichts mehr gepostet worden.
const ERNEUERN_AB_TAGEN = 7;

async function taeglich(env) {
  const db = env.DB;
  const heute = new Date().toISOString().slice(0, 10);
  const schon = await db.prepare(
    "SELECT id FROM studio_instagram WHERE substr(zeitpunkt, 1, 10) = ? AND quelle = 'api'"
  ).bind(heute).first();
  if (schon) return;
  const token = await tokenHolen(db, env);
  if (!token) return;

  const p = await fragen(`${BASIS}/me?fields=followers_count,media_count&access_token=${enc(token)}`);
  if (p.followers_count != null) {
    await db.prepare(
      "INSERT INTO studio_instagram (zeitpunkt, follower, beitraege, quelle) VALUES (?, ?, ?, 'api')"
    ).bind(new Date().toISOString(), p.followers_count, p.media_count ?? null).run();
  }

  const z = await db.prepare("SELECT erneuert FROM studio_zugaenge WHERE name = 'instagram'").first();
  const alter = z && z.erneuert ? (Date.now() - new Date(z.erneuert)) / 86400000 : Infinity;
  if (alter < ERNEUERN_AB_TAGEN) return;
  const d = await fragen(`${BASIS}/refresh_access_token?grant_type=ig_refresh_token&access_token=${enc(token)}`);
  if (!d.access_token) return;
  await db.prepare(
    `INSERT INTO studio_zugaenge (name, wert, erneuert) VALUES ('instagram', ?, ?)
     ON CONFLICT(name) DO UPDATE SET wert = excluded.wert, erneuert = excluded.erneuert`
  ).bind(d.access_token, new Date().toISOString()).run();
  console.log('Instagram-Zugang verlaengert');
}

async function faelligesPosten(env) {
  const db = env.DB;
  await haengendesLoesen(db, env);
  const jetzt = new Date();

  // Etwas mehr holen als noetig: Plan-Eintraege in der Pause zwischen zwei
  // Anlaeufen sollen andere faellige Beitraege nicht blockieren.
  const { results } = await db.prepare(
    `SELECT id, zeitpunkt, format, text, bilder, plan, bis, entwurf_id, alt, versuche, versucht_am
       FROM studio_warteschlange
      WHERE status = 'geplant' AND zeitpunkt <= ?
      ORDER BY zeitpunkt LIMIT ?`
  ).bind(jetzt.toISOString(), JE_LAUF * 5).all();

  let dran = 0;
  for (const zeile of results || []) {
    if (dran >= JE_LAUF) break;
    if (zeile.plan && !(await planDarf(db, zeile, jetzt))) continue;
    dran++;

    // Erst beanspruchen (geplant -> laeuft): laeuft ein zweiter Lauf oder der
    // "Jetzt veröffentlichen"-Knopf zeitgleich, nimmt nur einer den Eintrag.
    // Wird der Redaktionsplan in diesem Moment angehalten, greift das auch.
    const claim = await db.prepare(
      `UPDATE studio_warteschlange SET status = 'laeuft', versucht_am = ? WHERE id = ? AND status = 'geplant'`
    ).bind(new Date().toISOString(), zeile.id).run();
    if (!claim.meta.changes) continue;

    const pfade = JSON.parse(zeile.bilder || '[]');
    try {
      const { id, weg } = (zeile.versuche ? await schonDraussen(db, env, zeile.text) : null)
        || await beitragPosten(db, env, {
          bilder: pfade.map(p => DOMAIN + p),
          text: zeile.text || '',
          story: zeile.format === 'story',
          alt: altTexte(zeile.alt)
        });
      await db.prepare(
        `UPDATE studio_warteschlange
            SET status = 'gepostet', beitrag_id = ?, weg = ?, fehler = NULL,
                gepostet_am = datetime('now')
          WHERE id = ?`
      ).bind(id, weg, zeile.id).run();
      if (zeile.entwurf_id) {
        await db.prepare("UPDATE studio_entwuerfe SET verwendet = 'gepostet', verwendet_am = ? WHERE id = ?")
          .bind(new Date().toISOString(), zeile.entwurf_id).run();
      }
      await aufraeumen(db, env, pfade);
      console.log(`Eintrag ${zeile.id} gepostet: ${id}`);
    } catch (err) {
      console.error(`Eintrag ${zeile.id} gescheitert:`, err);
      await gescheitert(db, env, zeile, String(err && err.message || err));
    }
  }
}

// Darf dieser Beitrag aus dem Redaktionsplan jetzt raus?
async function planDarf(db, zeile, jetzt) {
  // Der Anlass ist vorbei – ein Weihnachtsgruss im Januar hilft niemandem.
  if (zeile.bis && zeile.bis < jetzt.toISOString()) {
    await db.prepare(
      "UPDATE studio_warteschlange SET status = 'fehler', fehler = ? WHERE id = ? AND status = 'geplant'"
    ).bind('Nicht mehr gepostet: Der Anlass ist vorbei.', zeile.id).run();
    return false;
  }
  const pause = PAUSEN[Math.min(zeile.versuche, PAUSEN.length - 1)];
  if (zeile.versucht_am && jetzt - new Date(zeile.versucht_am) < pause) return false;
  // Nach einem Ausfall liegt ein Stapel da. Der geht einzeln raus, einer am Tag.
  if (jetzt - new Date(zeile.zeitpunkt) > 86400000) {
    const eben = await db.prepare(
      `SELECT 1 FROM studio_warteschlange WHERE plan = 1 AND status = 'gepostet'
          AND gepostet_am > datetime('now', '-20 hours') LIMIT 1`
    ).first();
    if (eben) return false;
  }
  return true;
}

// Die Bilder bleiben liegen. Eigene Beitraege warten auf "Noch einmal
// versuchen", Beitraege aus dem Redaktionsplan kommen von selbst wieder dran.
async function gescheitert(db, env, zeile, fehler) {
  const versuche = (zeile.versuche || 0) + 1;
  const weiter = zeile.plan && versuche < VERSUCHE;
  await db.prepare(
    'UPDATE studio_warteschlange SET status = ?, fehler = ?, versuche = ? WHERE id = ?'
  ).bind(weiter ? 'geplant' : 'fehler', fehler, versuche, zeile.id).run();
  if (zeile.plan && !weiter) await melden(db, 'fehler', zeile.id);
}

// Bricht ein Lauf mittendrin ab, bliebe der Eintrag fuer immer auf 'laeuft'.
async function haengendesLoesen(db, env) {
  const { results } = await db.prepare(
    `SELECT id, plan, versuche FROM studio_warteschlange
      WHERE plan = 1 AND status = 'laeuft' AND versucht_am < ?`
  ).bind(new Date(Date.now() - HAENGT).toISOString()).all();
  for (const z of results || []) await gescheitert(db, env, z, 'Der Vorgang ist abgebrochen.');
}

// Vor jedem weiteren Anlauf nachsehen, ob der Beitrag nicht doch schon steht:
// die Antwort von Instagram kann verloren gehen, nachdem er veroeffentlicht
// wurde. Sonst stuende er zweimal im Profil.
async function schonDraussen(db, env, text) {
  const glatt = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (!glatt(text)) return null;
  const token = await tokenHolen(db, env);
  if (!token) return null;
  const d = await fragen(`${BASIS}/me/media?fields=id,caption,permalink,timestamp&limit=6&access_token=${enc(token)}`);
  const m = (d.data || []).find(x =>
    glatt(x.caption) === glatt(text) && Date.now() - new Date(x.timestamp) < 3 * 86400000);
  return m ? { id: m.id, weg: m.permalink || '' } : null;
}

// Laeuft der Redaktionsplan bald aus? Einmal Bescheid geben, je letztem Termin.
async function planPruefen(env) {
  const db = env.DB;
  const z = await db.prepare(
    "SELECT MAX(zeitpunkt) AS letzter FROM studio_warteschlange WHERE plan = 1 AND status = 'geplant'"
  ).first();
  if (!z || !z.letzter || new Date(z.letzter) - Date.now() > ENDE_IN) return;
  const neu = await db.prepare(
    `INSERT INTO studio_zugaenge (name, wert, erneuert) VALUES ('plan_ende_gemeldet', ?1, ?2)
     ON CONFLICT(name) DO UPDATE SET wert = ?1, erneuert = ?2 WHERE wert IS NOT ?1`
  ).bind(z.letzter, new Date().toISOString()).run();
  if (neu.meta.changes) await melden(db, 'ende', 0);
}

// Nachricht an mich. Mails kann nur die Website verschicken, dort liegen die
// Zugaenge. Der Planer legt deshalb einen Einmal-Schluessel in die gemeinsame
// Datenbank und ruft functions/api/planer-meldung.js damit auf; was in der
// Mail steht, liest die Website selbst aus der Datenbank.
async function melden(db, art, id) {
  try {
    await db.prepare("DELETE FROM studio_zugaenge WHERE name LIKE 'meldung:%' AND erneuert < ?")
      .bind(new Date(Date.now() - 86400000).toISOString()).run();
    const schluessel = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
    await db.prepare(
      `INSERT INTO studio_zugaenge (name, wert, erneuert) VALUES (?, ?, ?)
       ON CONFLICT(name) DO UPDATE SET wert = excluded.wert, erneuert = excluded.erneuert`
    ).bind('meldung:' + schluessel, JSON.stringify({ art, id }), new Date().toISOString()).run();
    const a = await fetch(DOMAIN + '/api/planer-meldung', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ schluessel })
    });
    if (!a.ok) console.error('Meldung:', a.status);
  } catch (err) { console.error('Meldung:', err); }
}

function altTexte(roh) {
  try { const a = JSON.parse(roh || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}

// ─── Instagram (Kern wie in veroeffentlichen.js) ───

async function beitragPosten(db, env, { bilder, text, story, alt = [] }) {
  const token = await tokenHolen(db, env);
  if (!token) throw new Error('Kein Zugriffstoken hinterlegt.');

  const id = await kontoId(token);
  const video = istVideo(bilder[0]);
  const container = video
    ? await reel(id, token, bilder, text)
    : story
      ? await anlegen(id, token, { image_url: bilder[0], media_type: 'STORIES' })
      : (bilder.length === 1
        ? await bildAnlegen(id, token, { image_url: bilder[0], caption: text }, alt[0])
        : await galerie(id, token, bilder, text, alt));

  await fertig(container, token, video ? ABSTAENDE_VIDEO : ABSTAENDE);
  const beitrag = await freigeben(id, container, token);
  if (!beitrag || !beitrag.id) throw new Error('Instagram hat keine Beitrags-ID zurückgegeben.');

  let weg = '';
  try {
    const m = await fragen(`${BASIS}/${beitrag.id}?fields=permalink&access_token=${enc(token)}`);
    weg = m.permalink || '';
  } catch { /* der Beitrag steht trotzdem */ }

  return { id: beitrag.id, weg };
}

async function anlegen(id, token, felder) {
  const teile = Object.entries(felder).map(([k, v]) => `${k}=${enc(v)}`).join('&');
  const d = await fragen(`${BASIS}/${id}/media?${teile}&access_token=${enc(token)}`, 'POST');
  if (!d || !d.id) throw new Error('Instagram hat keinen Container angelegt.');
  return d.id;
}

// Bildbeschreibung fuer Vorlesegeraete und Suche. Nimmt Instagram sie nicht
// an, geht das Bild ohne raus – daran soll kein Beitrag scheitern.
async function bildAnlegen(id, token, felder, alt) {
  if (!alt) return anlegen(id, token, felder);
  try {
    return await anlegen(id, token, { ...felder, alt_text: String(alt).slice(0, 1000) });
  } catch (err) {
    console.error('Bild mit Beschreibung:', err);
    return anlegen(id, token, felder);
  }
}

async function galerie(id, token, bilder, text, alt = []) {
  // Nebeneinander statt nacheinander; Promise.all haelt die Reihenfolge, und
  // die bestimmt, wie die Galerie durchgeblaettert wird.
  const kinder = await Promise.all(
    bilder.map((u, i) => bildAnlegen(id, token, { image_url: u, is_carousel_item: 'true' }, alt[i]))
  );
  return anlegen(id, token, {
    media_type: 'CAROUSEL',
    children: kinder.join(','),
    caption: text
  });
}

// Ein Video-Beitrag: [Video, Titelbild]. Er steht unter Reels und im Profil.
// Klappt das Anlegen mit Titelbild nicht, geht er ohne raus – dann nimmt
// Instagram das erste Bild des Videos.
async function reel(id, token, [video, titelbild], text) {
  const felder = { media_type: 'REELS', video_url: video, caption: text, share_to_feed: 'true' };
  if (!titelbild) return anlegen(id, token, felder);
  try {
    return await anlegen(id, token, { ...felder, cover_url: titelbild });
  } catch (err) {
    console.error('Reel mit Titelbild:', err);
    return anlegen(id, token, felder);
  }
}

async function fertig(container, token, abstaende) {
  for (let i = 0; i <= abstaende.length; i++) {
    const d = await fragen(
      `${BASIS}/${container}?fields=status_code,status&access_token=${enc(token)}`
    );
    if (d.status_code === 'FINISHED') return;
    if (d.status_code === 'ERROR' || d.status_code === 'EXPIRED') {
      throw new Error(d.status || `Instagram konnte die Datei nicht verarbeiten (${d.status_code}).`);
    }
    if (i < abstaende.length) await new Promise(r => setTimeout(r, abstaende[i]));
  }
  throw new Error('Instagram hat die Datei nicht rechtzeitig verarbeitet.');
}

// "FINISHED" heisst bei Instagram nicht immer sofort veroeffentlichbar: am
// 21.11.2026 blieben zwei Stories mit "The media is not ready to be published"
// haengen, obwohl der Container fertig gemeldet war. Genau diesen Fall noch
// ein paar Mal versuchen, alles andere sofort durchreichen.
const NOCH_NICHT = /not ready|is not available|try again|noch nicht/i;
const PUBLIZIEREN = [2000, 4000, 6000, 8000];
async function freigeben(id, container, token) {
  for (let i = 0; ; i++) {
    try {
      return await fragen(
        `${BASIS}/${id}/media_publish?creation_id=${enc(container)}&access_token=${enc(token)}`,
        'POST'
      );
    } catch (err) {
      if (i >= PUBLIZIEREN.length || !NOCH_NICHT.test(String(err && err.message))) throw err;
      await new Promise(r => setTimeout(r, PUBLIZIEREN[i]));
    }
  }
}

async function kontoId(token) {
  const d = await fragen(`${BASIS}/me?fields=user_id&access_token=${enc(token)}`);
  const id = d.user_id || d.id;
  if (!id) throw new Error('Das Konto ließ sich nicht bestimmen.');
  return id;
}

async function fragen(url, methode = 'GET') {
  const a = await fetch(url, { method: methode, headers: { Accept: 'application/json' } });
  const d = await a.json().catch(() => null);
  if (!a.ok || (d && d.error)) {
    const e = d && d.error;
    const teile = [e && e.error_user_msg, e && e.message].filter(Boolean);
    throw new Error(teile.join(' · ') || `Instagram antwortete mit ${a.status}.`);
  }
  return d || {};
}

// Frischester Token gewinnt: die Profil-Seite verlaengert ihn still und legt
// ihn unter einstellungen/ig_token ab. Das Secret ist nur die Erst-Einrichtung.
async function tokenHolen(db, env) {
  try {
    const z = await db.prepare('SELECT wert FROM studio_zugaenge WHERE name = ?')
      .bind('instagram').first();
    if (z && z.wert) return z.wert;
  } catch { /* Tabelle kann fehlen */ }
  try {
    const e = await db.prepare('SELECT wert FROM einstellungen WHERE schluessel = ?')
      .bind('ig_token').first();
    if (e && e.wert) return e.wert;
  } catch { /* Tabelle kann fehlen */ }
  return env.INSTAGRAM_TOKEN || null;
}

const istVideo = u => /\.mp4$/.test(String(u || ''));

// Zwischenkopien wegwerfen: R2-Objekt und Speicherstand-Zeile. Was ein Entwurf
// oder ein offener Eintrag noch braucht, bleibt (Videos teilen sich beide).
async function aufraeumen(db, env, pfade) {
  for (const pfad of pfade) {
    const schluessel = String(pfad).replace(/^\/bilder\//, '');
    if (!/^[a-f0-9]{24}\.(jpg|png|webp|mp4)$/.test(schluessel)) continue;
    try {
      const muster = '%' + schluessel + '%';
      const gebraucht = await db.prepare(
        `SELECT 1 FROM studio_entwuerfe WHERE bilder LIKE ?1
         UNION ALL
         SELECT 1 FROM studio_warteschlange
          WHERE bilder LIKE ?1 AND status IN ('plan', 'geplant', 'laeuft', 'fehler') LIMIT 1`
      ).bind(muster).first();
      if (gebraucht) continue;
      if (env.BILDER) await env.BILDER.delete(schluessel);
      await db.prepare('DELETE FROM studio_bilder WHERE schluessel = ?').bind(schluessel).run();
    } catch (err) {
      console.error('Aufraeumen:', err);
    }
  }
}

const enc = encodeURIComponent;
