// Typen und Zugang zu den Aktionen (functions/_lib/aktionen.js).
import type { CSSProperties } from "react";
import * as A from "../../functions/_lib/aktionen.js";
import type { Baustein } from "./bausteine";
import type { Stand } from "./gestaltung";

export type Anlass = "silvester" | "weihnachten" | "ostern" | "weinfest" | "sonstiges";
export type Effekt = "" | "feuerwerk" | "schnee" | "ostern" | "weinfest";
export type Aktion = {
  an: boolean; art: "fenster" | "leiste" | "effekt"; von: string; bis: string; jaehrlich: boolean; haeufigkeit: "einmal" | "besuch" | "immer";
  breite: "schmal" | "normal" | "breit"; grund: "karte" | "farbe" | "verlauf" | "bild"; f1: string; f2: string; bild: string; schleier: number;
  ton: "auto" | "hell" | "dunkel"; akzent: string; effekt: Effekt; staerke: number; dauer: number; bausteine: Baustein[];
};
export type Aktionen = Partial<Record<Anlass, Aktion>>;
type Wahl = { wert: string; name: string };
type Fassungen = { en: Record<string, string>; es: Record<string, string> };

export const ANLAESSE = A.ANLAESSE as { id: Anlass; name: string }[];
export const AKTION_ARTEN = A.AKTION_ARTEN as Wahl[];
export const HAEUFIGKEIT = A.HAEUFIGKEIT as Wahl[];
export const BREITEN = A.BREITEN as Wahl[];
export const GRUND_ARTEN = A.GRUND_ARTEN as Wahl[];
export const TOENE = A.TOENE as Wahl[];
export const EFFEKTE = A.EFFEKTE as Wahl[];
export const aktionVorlage = A.aktionVorlage as unknown as (id: Anlass, heute: string) => { aktion: Aktion; texte: Fassungen; basis: Fassungen };
export const aktionZeit = A.aktionZeit as (a: Aktion, heute: string) => { von: string; bis: string; jahre: number };
export const aktionLaeuft = A.aktionLaeuft as (a: Aktion | undefined, heute: string) => boolean;
export const aktionenHeute = A.aktionenHeute as (a: Aktionen | undefined, heute: string) => Anlass[];
export const aktionStil = A.aktionStil as (a: Aktion) => CSSProperties;
export const leisteTeile = A.leisteTeile as (a: Aktion) => { titel?: Baustein; text?: Baustein; knopf?: Baustein; zaehler?: Baustein };
export const aktionHolen = A.aktionHolen as unknown as (s: Stand, id: Anlass, heute: string) => Aktion;
