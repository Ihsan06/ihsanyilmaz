import type { Metadata } from "next";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Demo from "@/components/Demo";
import About from "@/components/About";
import Portfolio from "@/components/Portfolio";
import Instagram from "@/components/Instagram";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import Eigene from "@/components/Eigene";
import Aktion from "@/components/Aktion";
import GestaltenLader from "@/components/GestaltenLader";
import { SpracheProvider } from "@/lib/sprache";
import { TEXTE } from "@/lib/texte";
import { fakten } from "../../functions/_lib/fakten.js";

export const metadata: Metadata = {
  metadataBase: new URL("https://ihsan-yilmaz.de"),
  alternates: { canonical: "/" },
  openGraph: {
    type: "website", url: "/", siteName: "AIY | Ihsan Yilmaz", locale: "de_DE",
    title: "Websites für lokale Betriebe – AIY | Ihsan Yilmaz, Würzburg",
    description: "Schnelle Websites mit Verwaltungsbereich für Autohäuser, Cafés und kleine Unternehmen. Aus Würzburg.",
    images: [{ url: "/og.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
};

export default function Home() {
  return (
    <SpracheProvider>
      <script type="application/ld+json" data-fakten="" dangerouslySetInnerHTML={{ __html: JSON.stringify(fakten(TEXTE.de.daten, {})) }} />
      <Header />
      <main>
        <Hero />
        <Demo />
        <About />
        <Instagram />
        <Portfolio />
        <Contact />
        <Eigene />
      </main>
      <Footer />
      <Aktion />
      <GestaltenLader />
    </SpracheProvider>
  );
}
