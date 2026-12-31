// Vorschlaege des Assistenten im Browser anwenden – dieselbe Rechnung wie auf
// dem Server. Nur der Adminbereich laedt das.
import * as K from "../../functions/_lib/gestaltungki.js";
import type { Eigener, Stand } from "./gestaltung";
import type { Sprache, Texte } from "./texte";

export type Op = { art: string; ziel: string; eigenschaft: string; wert: string };
export const anwenden = K.anwenden as unknown as (alt: Stand, ops: Op[], T: Record<Sprache, Texte>) => { stand: Stand; zeilen: string[]; abgelehnt: string[] };
export const vorlagenSchrauben = K.vorlagenSchrauben as () => string[];
export const abschnittDazu = K.abschnittDazu as unknown as (s: Stand, e: Eigener) => void;
