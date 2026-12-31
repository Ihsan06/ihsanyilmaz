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

// Dieselben Fakten, die auf der Seite stehen, in der Form, die Google und
// KI-Dienste lesen. Bewusst nichts, was dort nicht auch zu sehen ist.
const FAKTEN = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfessionalService", "@id": "https://ihsan-yilmaz.de/#betrieb", name: "AIY | Ihsan Yilmaz", url: "https://ihsan-yilmaz.de/",
      description: "Websites mit Verwaltungsbereich für lokale Betriebe: Autohäuser, Cafés und Restaurants, kleine Unternehmen.",
      email: "kontakt@ihsan-yilmaz.de", image: "https://ihsan-yilmaz.de/og.jpg",
      address: { "@type": "PostalAddress", streetAddress: "Oberer Mainkai 9", postalCode: "97070", addressLocality: "Würzburg", addressCountry: "DE" },
      areaServed: ["Würzburg", "Unterfranken", "Deutschland"], knowsLanguage: ["de", "en", "es"],
      founder: { "@type": "Person", name: "Ihsan Yilmaz", jobTitle: "Wirtschaftsinformatiker (M.Sc.)", sameAs: ["https://www.linkedin.com/in/ihsan-yilmaz-3a634713a/"] },
      sameAs: ["https://www.instagram.com/aiy.web/", "https://www.linkedin.com/in/ihsan-yilmaz-3a634713a/"],
    },
    { "@type": "WebSite", "@id": "https://ihsan-yilmaz.de/#website", url: "https://ihsan-yilmaz.de/", name: "AIY | Ihsan Yilmaz", inLanguage: ["de", "en", "es"], publisher: { "@id": "https://ihsan-yilmaz.de/#betrieb" } },
  ],
};

export default function Home() {
  return (
    <SpracheProvider>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAKTEN) }} />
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
