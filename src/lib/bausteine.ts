// Typen und Zugang zum Baukasten (functions/_lib/bausteine.js).
import * as B from "../../functions/_lib/bausteine.js";
import type { Sprache } from "./texte";

export type Art = "titel" | "text" | "bild" | "bilder" | "liste" | "knopf" | "linie" | "abstand" | "zaehler";
export type Lage = "links" | "mitte" | "rechts";
export type Baustein = {
  id: string; art: Art; sp?: "links" | "rechts"; lage?: Lage; farbe?: string; x?: string; g?: string; stil?: string;
  fett?: boolean; kursiv?: boolean; bild?: string; alt?: string; bilder?: { bild: string; alt?: string }[]; ziel?: string; bis?: string; ende?: string;
};
type Wahl = { wert: string; name: string };
type Wiedergabe = { texte?: Record<string, string>; sprache?: Sprache; jahre?: number; entwurf?: boolean };

export const ARTEN = B.ARTEN as { art: Art; name: string; neu: Partial<Baustein> }[];
export const TITEL_GROESSEN = B.TITEL_GROESSEN as Wahl[];
export const TEXT_GROESSEN = B.TEXT_GROESSEN as Wahl[];
export const BILD_GROESSEN = B.BILD_GROESSEN as Wahl[];
export const LISTEN = B.LISTEN as Wahl[];
export const LINIEN = B.LINIEN as Wahl[];
export const SPALTEN = B.SPALTEN as Wahl[];
export const artName = B.artName as (art: string) => string;
export const bausteinMax = B.bausteinMax as (art: string) => number;
export const neueId = B.neueId as () => string;
export const linkSauber = B.linkSauber as (roh: string) => string;
export const ohneMarken = B.ohneMarken as (t: string) => string;
export const textHtml = B.textHtml as (t: string) => string;
export const bausteineHtml = B.bausteineHtml as (l: Baustein[], o?: Wiedergabe) => string;
export const eigenerKlasse = B.eigenerKlasse as string;
export const eigenerInnen = B.eigenerInnen as (e: { breite?: string; bausteine: Baustein[] }, o?: Wiedergabe) => string;
export const zaehlerStarten = B.zaehlerStarten as (wurzel: HTMLElement) => () => void;
export const BAUSTEIN_CSS = B.BAUSTEIN_CSS as string;
