// Was auch die Website selbst vom Gestalter braucht (functions/_lib/oeffentlich.js).
import * as O from "../../functions/_lib/oeffentlich.js";
import type { BildSlot } from "./gestaltung";
import type { Texte } from "./texte";

export const BILDER = O.BILDER as BildSlot[];
export const LINKS = O.LINKS as { id: string; titel: string; standard: string }[];
export const textMischen = O.textMischen as unknown as (t: Texte, eigene?: Record<string, string>) => Texte;
export const heuteBerlin = O.heuteBerlin as () => string;
