// Typen und Zugang zur gemeinsamen Gestaltungs-Rechnung (functions/_lib/
// gestaltung.js). Server, Website und Gestalter benutzen dieselbe Datei.
import * as G from "../../functions/_lib/gestaltung.js";
import type { Aktionen } from "./aktionen";
import type { Baustein } from "./bausteine";
import type { Sprache, Texte } from "./texte";

export type Stelle = { groesse?: number; farbe?: string; fett?: boolean; kursiv?: boolean; lage?: "links" | "mitte" | "rechts"; breite?: number; umbruch?: boolean; aus?: boolean };
export type Punkt = [number, number];      // Ausschnitt in Prozent
export type Geraet = "rechner" | "tablet" | "handy";
export type Grund = { oben?: number; unten?: number; farbe?: string; foto?: string; schleier?: number; fokus?: Punkt; fokusTablet?: Punkt; fokusHandy?: Punkt };
export type Eigener = { id: string; name: string; breite?: "schmal" | "breit"; bausteine: Baustein[] };
export type RechtArt = "impressum" | "datenschutz";
export type Zusatz = "en" | "es";
export type Stand = {
  texte?: Partial<Record<Sprache, Record<string, string>>>;
  werte?: Record<string, string | number>;
  stellen?: Record<string, Stelle>;
  abschnitte?: { reihenfolge?: string[]; aus?: string[] };
  grund?: Record<string, Grund>;
  bilder?: Record<string, string>;
  links?: Record<string, string>;
  eigene?: Eigener[];
  geloescht?: Eigener[];
  aktionen?: Aktionen;
  recht?: Partial<Record<RechtArt, { bausteine: Baustein[] }>>;
  basis?: Partial<Record<Zusatz, Record<string, string>>>;
};
export type Schraube = {
  k: string; gruppe: string; titel: string; art: "prozent" | "wahl" | "farbe" | "zahl"; standard: string | number; hinweis?: string;
  px?: number; min?: number; max?: number; schritt?: number; einheit?: string; werte?: { wert: string; name: string }[];
};
export type AbschnittInfo = { id: string; titel: string; rem?: number; fest?: boolean; oben?: boolean; foto?: string; eigen?: boolean };
export type BildSlot = { slot: string; titel: string; ort: string; bild: string; form: number };
export type SeitenLink = { slug: string; titel: string; menue?: boolean };
export type Uebersetzung = { k: string; gruppe: string; name: string; de: string; wort: string; status: "gebaut" | "ok" | "fehlt" | "veraltet"; hand: boolean; max: number; unsichtbar: boolean };
export type Fundort = { b: Baustein; liste: Baustein[]; art: "abschnitt" | "aktion"; id: string; titel: string };

export const ABSCHNITTE = G.ABSCHNITTE as AbschnittInfo[];
export const SCHRAUBEN = G.SCHRAUBEN as Schraube[];
export const VORLAGEN = G.VORLAGEN as { id: string; name: string; werte: Record<string, string> }[];
export const GRUENDE = G.GRUENDE as { wert: string; name: string; css: string }[];
export { BILDER, LINKS, heuteBerlin, datenVon, istDaten, linkZiel, mitMarken } from "./oeffentlich";
export const ABSTAND_MAX = G.ABSTAND_MAX as number;
export const stelleName = G.stelleName as (pfad: string) => { gruppe: string; name: string };
export const flach = G.flach as (o: object) => Record<string, string>;
export const maxLaenge = G.maxLaenge as (gebaut: string, pfad?: string) => number;
export const datenFehler = G.datenFehler as (pfad: string, wort: string) => string;
export const unfertig = G.unfertig as (s: Stand) => string;
export const fokusVon = G.fokusVon as (e: Grund | undefined, geraet?: Geraet) => Punkt;
export const linkSauber = G.linkSauber as (roh: string) => string;
export const wertText = G.wertText as (k: string, v?: string | number) => string;
export const warnungen = G.warnungen as (s: Stand) => string[];
export const gestaltungCss = G.gestaltungCss as (s: Stand, o?: { entwurf?: boolean }) => string;
export const unterschiede = G.unterschiede as unknown as (a: Stand, b: Stand, T: Record<Sprache, Texte>) => string[];
export const saeubern = G.saeubern as unknown as (roh: unknown, T: Record<Sprache, Texte>) => { stand: Stand; abgelehnt: string[] };
export const MAX_EIGENE = G.MAX_EIGENE as number;
export const UNSICHTBAR = G.UNSICHTBAR as RegExp;
export const istEigen = G.istEigen as (id: string) => boolean;
export const abschnitteVon = G.abschnitteVon as (s: Stand) => AbschnittInfo[];
export const reihenfolgeVon = G.reihenfolgeVon as (s: Stand) => string[];
export const bausteinFinden = G.bausteinFinden as (s: Stand, id: string) => Fundort | null;
export const uebersetzungen = G.uebersetzungen as unknown as (s: Stand, T: Record<Sprache, Texte>, sp: Zusatz) => Uebersetzung[];
export const uebersetzungSetzen = G.uebersetzungSetzen as unknown as (s: Stand, sp: Zusatz, k: string, wort: string, T: Record<Sprache, Texte>, hand?: boolean) => void;
export const textSetzen = G.textSetzen as unknown as (s: Stand, sp: Sprache, k: string, wort: string, T: Record<Sprache, Texte>, hand?: boolean) => void;
