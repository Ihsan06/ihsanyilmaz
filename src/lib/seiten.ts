// Typen und Zugang zu den eigenen Seiten und den Rechtstexten – nur fuer den Gestalter.
import * as S from "../../functions/_lib/gestaltungseiten.js";
import * as H from "../../functions/_lib/rechtseite.js";
import * as R from "../../functions/_lib/recht.js";
import type { Baustein } from "./bausteine";
import type { RechtArt } from "./gestaltung";

export type Teil = { id: string; breite: "schmal" | "normal" | "breit"; heller: boolean; bausteine: Baustein[] };
export type Inhalt = {
  eyebrow: string; titel: string; lead: string; bild: string; knopf: string; ziel: string; menue: boolean;
  teile: Teil[]; fragen: { frage: string; antwort: string }[]; seo_titel: string; seo_text: string;
};
export type Seite = { slug: string; titel: string; inhalt: Inhalt; sichtbar: boolean; geaendert: string };

export const MAX_MENUE = S.MAX_MENUE as number;
export const seiteSaeubern = S.seiteSaeubern as unknown as (roh: unknown) => Inhalt;
export const seiteHtml = S.seiteHtml as unknown as (i: Inhalt, o?: { entwurf?: boolean }) => string;
export const slugAus = S.slugAus as (t: string) => string;
export const RECHT = R.RECHT as unknown as Record<RechtArt, { titel: string; bausteine: Baustein[] }>;
export const rechtHtml = H.rechtHtml as unknown as (art: RechtArt, bausteine?: Baustein[], o?: { entwurf?: boolean }) => string;
