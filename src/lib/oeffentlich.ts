// Was auch die Website selbst vom Gestalter braucht (functions/_lib/oeffentlich.js).
import * as O from "../../functions/_lib/oeffentlich.js";
import type { BildSlot, Stand } from "./gestaltung";
import type { Sprache, Texte } from "./texte";

export type Daten = Texte["daten"];
export type TextTeil = { t: string; fett?: boolean; href?: string; fremd?: boolean };

export const BILDER = O.BILDER as BildSlot[];
export const LINKS = O.LINKS as { id: string; titel: string; standard: string; stelle?: string; profil?: boolean }[];
export const textMischen = O.textMischen as unknown as (t: Texte, eigene?: Record<string, string>) => Texte;
export const heuteBerlin = O.heuteBerlin as () => string;
export const istDaten = O.istDaten as (pfad: string) => boolean;
export const eigeneTexte = O.eigeneTexte as unknown as (s: Stand, sprache: Sprache) => Record<string, string> | undefined;
export const datenVon = O.datenVon as unknown as (gebaut: Texte, s: Stand) => Daten;
export const linkZiel = O.linkZiel as unknown as (id: string, eigene: Record<string, string> | undefined, daten: Daten) => string;
export const linkTeile = O.linkTeile as unknown as (id: string, eigene: Record<string, string> | undefined, daten: Daten) => { href: string; target?: string; rel?: string };
export const kartenBild = O.kartenBild as (punkt: string) => string;
export const textTeile = O.textTeile as (text: string) => TextTeil[];
export const mitMarken = O.mitMarken as (pfad: string) => boolean;
