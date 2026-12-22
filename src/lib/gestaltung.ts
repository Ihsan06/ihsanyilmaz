// Typen und Zugang zur gemeinsamen Gestaltungs-Rechnung (functions/_lib/
// gestaltung.js). Server, Website und Gestalter benutzen dieselbe Datei.
import * as G from "../../functions/_lib/gestaltung.js";
import type { Sprache, Texte } from "./texte";

export type Stelle = { groesse?: number; farbe?: string; fett?: boolean; kursiv?: boolean; lage?: "links" | "mitte" | "rechts"; breite?: number; umbruch?: boolean; aus?: boolean };
export type Grund = { oben?: number; unten?: number; farbe?: string; foto?: string; schleier?: number; fokus?: [number, number] };
export type Aktion = { an: boolean; art: "fenster" | "leiste"; von: string; bis: string; ziel: string; bild: string };
export type Stand = {
  texte?: Partial<Record<Sprache, Record<string, string>>>;
  werte?: Record<string, string | number>;
  stellen?: Record<string, Stelle>;
  abschnitte?: { reihenfolge?: string[]; aus?: string[] };
  grund?: Record<string, Grund>;
  bilder?: Record<string, string>;
  links?: Record<string, string>;
  aktion?: Aktion;
};
export type Schraube = {
  k: string; gruppe: string; titel: string; art: "prozent" | "wahl" | "farbe" | "zahl"; standard: string | number; hinweis?: string;
  px?: number; min?: number; max?: number; schritt?: number; einheit?: string; werte?: { wert: string; name: string }[];
};
export type AbschnittInfo = { id: string; titel: string; rem?: number; fest?: boolean; oben?: boolean; foto?: string };
export type BildSlot = { slot: string; titel: string; ort: string; bild: string; form: number };
export type SeitenLink = { slug: string; titel: string };

export const ABSCHNITTE = G.ABSCHNITTE as AbschnittInfo[];
export const SCHRAUBEN = G.SCHRAUBEN as Schraube[];
export const VORLAGEN = G.VORLAGEN as { id: string; name: string; werte: Record<string, string> }[];
export const GRUENDE = G.GRUENDE as { wert: string; name: string; css: string }[];
export const BILDER = G.BILDER as BildSlot[];
export const LINKS = G.LINKS as { id: string; titel: string; standard: string }[];
export const AKTION_ARTEN = G.AKTION_ARTEN as { wert: Aktion["art"]; name: string }[];
export const AKTION_STANDARD = G.AKTION_STANDARD as Aktion;
export const ABSTAND_MAX = G.ABSTAND_MAX as number;
export const stelleName = G.stelleName as (pfad: string) => { gruppe: string; name: string };
export const flach = G.flach as (o: object) => Record<string, string>;
export const maxLaenge = G.maxLaenge as (gebaut: string) => number;
export const linkSauber = G.linkSauber as (roh: string) => string;
export const wertText = G.wertText as (k: string, v?: string | number) => string;
export const warnungen = G.warnungen as (s: Stand) => string[];
export const gestaltungCss = G.gestaltungCss as (s: Stand, o?: { entwurf?: boolean }) => string;
export const aktionLaeuft = G.aktionLaeuft as (a: Aktion | undefined, heute: string) => boolean;
export const heuteBerlin = G.heuteBerlin as () => string;
export const unterschiede = G.unterschiede as unknown as (a: Stand, b: Stand, T: Record<Sprache, Texte>) => string[];
export const saeubern = G.saeubern as unknown as (roh: unknown, T: Record<Sprache, Texte>) => { stand: Stand; abgelehnt: string[] };
export const textMischen = G.textMischen as unknown as (t: Texte, eigene?: Record<string, string>) => Texte;
