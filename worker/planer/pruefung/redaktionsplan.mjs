// node worker/planer/pruefung/redaktionsplan.mjs
import assert from 'node:assert/strict';
import { einsortieren, zeitpunktAus, tagVon } from '../../../functions/_lib/redaktionsplan.js';
const iso = (tag, h) => new Date(zeitpunktAus(tag, h)).toISOString();
const e = (id, tag, h, bis) => ({ id, zeitpunkt: iso(tag, h), bis: bis ? iso(...bis) : null });
const zeig = r => r.termine.map(t => `${t.id}@${t.zeitpunkt}`);

// Sommer- und Winterzeit
assert.equal(iso('2027-01-05', 18), '2027-01-05T17:00:00.000Z');
assert.equal(iso('2027-03-30', 18), '2027-03-30T16:00:00.000Z');
assert.equal(iso('2027-03-28', 12), '2027-03-28T10:00:00.000Z');
assert.equal(tagVon('2027-01-05T23:30:00.000Z'), '2027-01-06');

const plan = [e(1, '2026-12-23', 11, ['2026-12-25', 12]), e(2, '2026-12-28', 18, ['2026-12-31', 12]),
  e(3, '2027-01-05', 18), e(4, '2027-01-07', 12), e(5, '2027-01-12', 18), e(6, '2027-01-14', 12, ['2027-01-20', 12]), e(7, '2027-01-19', 18)];

// Rechtzeitig eingeschaltet: nichts bewegt sich.
let r = einsortieren(plan, [], zeitpunktAus('2026-12-22', 20));
assert.deepEqual(r.entfallen, []); assert.ok(r.termine.every(t => !t.verschoben)); assert.equal(r.termine.length, 7);

// Am 23. um 13 Uhr: Weihnachten geht noch am selben Tag.
r = einsortieren(plan, [], zeitpunktAus('2026-12-23', 13));
assert.equal(r.termine[0].zeitpunkt, iso('2026-12-23', 14)); assert.equal(r.termine.filter(t => t.verschoben).length, 1);

// Am 24. abends: naechster freier Vormittag, noch vor der Frist.
r = einsortieren(plan, [], zeitpunktAus('2026-12-24', 21));
assert.equal(r.termine[0].zeitpunkt, iso('2026-12-25', 9));

// Am 27.: Weihnachten entfaellt.
r = einsortieren(plan, [], zeitpunktAus('2026-12-27', 10));
assert.deepEqual(r.entfallen, [1]);

// Erst am 8. Januar: 3 und 4 ruecken nach, 5 und 7 nur so weit wie noetig, 6 bleibt an seinem Tag.
r = einsortieren(plan, [], zeitpunktAus('2027-01-08', 9));
assert.deepEqual(r.entfallen, [1, 2]);
assert.deepEqual(zeig(r), [`3@${iso('2027-01-12', 18)}`, `6@${iso('2027-01-14', 12)}`, `4@${iso('2027-01-19', 18)}`, `5@${iso('2027-01-21', 12)}`, `7@${iso('2027-01-26', 18)}`]);

// Schon belegte Tage bleiben frei.
r = einsortieren([e(1, '2027-01-05', 18)], ['2027-01-05', '2027-01-07'], zeitpunktAus('2027-01-02', 9));
assert.equal(r.termine[0].zeitpunkt, iso('2027-01-12', 18));

// Von Hand gesetzter Termin (Samstag 10 Uhr) bleibt stehen.
r = einsortieren([e(1, '2027-01-09', 10), e(2, '2027-01-12', 18)], [], zeitpunktAus('2027-01-02', 9));
assert.ok(r.termine.every(t => !t.verschoben));

// Ganz knapp: in 5 Minuten faellig gilt als vorbei.
r = einsortieren([e(1, '2027-01-05', 18)], [], zeitpunktAus('2027-01-05', 18) - 5 * 60000);
assert.equal(r.termine[0].zeitpunkt, iso('2027-01-07', 12));

// Zwei Monate Pause, 30 Beitraege: alle da, Reihenfolge gleich, kein Tag doppelt, nur Dienstag 18 / Donnerstag 12.
const viele = Array.from({ length: 30 }, (_, i) => ({ id: i, zeitpunkt: new Date(zeitpunktAus(i % 2 ? '2027-01-07' : '2027-01-05', i % 2 ? 12 : 18) + Math.floor(i / 2) * 7 * 86400000).toISOString(), bis: null }));
r = einsortieren(viele, [], zeitpunktAus('2027-03-10', 9));
assert.deepEqual(r.termine.map(t => t.id), viele.map(v => v.id));
assert.equal(new Set(r.termine.map(t => tagVon(t.zeitpunkt))).size, 30);
for (const t of r.termine) assert.match(new Date(t.zeitpunkt).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', weekday: 'short', hour: '2-digit' }), /Di.*18|Do.*12/);
assert.deepEqual(einsortieren([], [], Date.now()), { termine: [], entfallen: [] });
console.log('ok  Redaktionsplan: Termine, Nachruecken, Anlaesse, Sommerzeit');
