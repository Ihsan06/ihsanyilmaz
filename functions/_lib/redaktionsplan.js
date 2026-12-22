// Der Redaktionsplan: vorbereitete Beitraege, die von selbst erscheinen –
// aber erst, wenn der Plan in "Content planen" eingeschaltet ist.
//
// Seine Eintraege liegen in studio_warteschlange (plan = 1). Ausgeschaltet
// tragen sie den Status 'plan', den der Planer nicht anfasst; beim Einschalten
// werden sie 'geplant', beim Anhalten wieder 'plan'.
//
// Zwei Sorten:
//   bis = NULL   geht immer. Ist der Termin beim Einschalten schon vorbei,
//                ruecken der Beitrag und die folgenden nach, nur so weit wie
//                noetig und in derselben Reihenfolge.
//   bis gesetzt  haengt an einem Anlass. Rueckt hoechstens bis dahin nach,
//                danach entfaellt er.
//
// Hier steht nur die Rechnung, ohne Datenbank – geprueft in
// worker/planer/pruefung/redaktionsplan.mjs.

const ZONE = 'Europe/Berlin';
// Wochentag (0 = Sonntag) und Uhrzeit, deutsche Zeit.
export const TERMINE = [{ tag: 2, stunde: 18 }, { tag: 4, stunde: 12 }];
const VORLAUF = 15 * 60000;   // naeher als eine Viertelstunde geht nichts raus
const STUNDE = 3600000;

const teile = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
});
// Was die Uhr in Deutschland zu diesem Zeitpunkt zeigt.
function ort(ms) {
  const t = Object.fromEntries(teile.formatToParts(new Date(ms)).map(p => [p.type, p.value]));
  return { tag: `${t.year}-${t.month}-${t.day}`, stunde: Number(t.hour), minute: Number(t.minute) };
}
export const tagVon = zeitpunkt => ort(new Date(zeitpunkt).getTime()).tag;

// "2027-03-30", 18 -> Zeitpunkt in UTC. Zweimal rechnen reicht fuer die
// Umstellung zwischen Sommer- und Winterzeit.
export function zeitpunktAus(tag, stunde) {
  const soll = Date.parse(`${tag}T${String(stunde).padStart(2, '0')}:00:00Z`);
  let ms = soll;
  for (let i = 0; i < 2; i++) {
    const o = ort(ms);
    ms += soll - Date.parse(`${o.tag}T${String(o.stunde).padStart(2, '0')}:${String(o.minute).padStart(2, '0')}:00Z`);
  }
  return ms;
}
const naechsterTag = tag => new Date(Date.parse(tag + 'T12:00:00Z') + 24 * STUNDE).toISOString().slice(0, 10);

// Der naechste Dienstag 18 Uhr oder Donnerstag 12 Uhr nach `ab`, dessen Tag
// noch frei ist.
function freierTermin(ab, belegt) {
  let tag = ort(ab).tag;
  for (let i = 0; i < 800; i++, tag = naechsterTag(tag)) {
    if (belegt.has(tag)) continue;
    const wochentag = new Date(tag + 'T12:00:00Z').getUTCDay();
    const t = TERMINE.find(x => x.tag === wochentag);
    if (!t) continue;
    const ms = zeitpunktAus(tag, t.stunde);
    if (ms > ab) return ms;
  }
  return null;
}

// Fuer Anlaesse: die naechste volle Stunde zwischen 9 und 19 Uhr an einem
// freien Tag, solange sie vor `bis` liegt.
function baldigerTermin(ab, bis, belegt) {
  for (let ms = Math.ceil(ab / STUNDE) * STUNDE; ms <= bis; ms += STUNDE) {
    const o = ort(ms);
    if (o.stunde >= 9 && o.stunde <= 19 && !belegt.has(o.tag)) return ms;
  }
  return null;
}

// eintraege: [{ id, zeitpunkt, bis }], belegteTage: Tage, an denen schon ein
// anderer Beitrag eingeplant ist.
// -> { termine: [{ id, zeitpunkt, verschoben }], entfallen: [id] }
export function einsortieren(eintraege, belegteTage = [], jetzt = Date.now()) {
  const ab = jetzt + VORLAUF;
  const belegt = new Set(belegteTage);
  const termine = [], entfallen = [];
  const nehmen = (e, ms) => {
    belegt.add(ort(ms).tag);
    const neu = new Date(ms).toISOString();
    termine.push({ id: e.id, zeitpunkt: neu, verschoben: ms !== new Date(e.zeitpunkt).getTime() });
  };
  const sortiert = [...eintraege].sort((a, b) => new Date(a.zeitpunkt) - new Date(b.zeitpunkt));

  // Zuerst alles, was an einem Anlass haengt: diese Tage sind vergeben.
  const verpasst = [];
  for (const e of sortiert.filter(x => x.bis)) {
    const ms = new Date(e.zeitpunkt).getTime();
    if (ms >= ab) nehmen(e, ms); else verpasst.push(e);
  }
  for (const e of verpasst) {
    const ms = baldigerTermin(ab, new Date(e.bis).getTime(), belegt);
    if (ms) nehmen(e, ms); else entfallen.push(e.id);
  }

  // Dann der Rest der Reihe nach. Wer noch nicht dran war und hinter seinem
  // Vorgaenger liegt, behaelt seinen Termin – auch einen von Hand gesetzten.
  let zuletzt = ab;
  for (const e of sortiert.filter(x => !x.bis)) {
    const eigen = new Date(e.zeitpunkt).getTime();
    const ms = eigen >= zuletzt && !belegt.has(ort(eigen).tag) ? eigen : freierTermin(Math.max(zuletzt, eigen < ab ? ab : eigen - 24 * STUNDE), belegt);
    if (!ms) { entfallen.push(e.id); continue; }
    nehmen(e, ms);
    zuletzt = ms;
  }

  termine.sort((a, b) => a.zeitpunkt.localeCompare(b.zeitpunkt));
  return { termine, entfallen };
}
