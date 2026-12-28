import type { Metadata } from "next";
import { Instrument_Sans, Bebas_Neue } from "next/font/google";
import Footer from "@/components/ui/Footer";
import MotionProvider from "@/components/ui/MotionProvider";
import { siteUrl } from "./site";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body",
});

const bebasNeue = Bebas_Neue({
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
  variable: "--font-marquee",
});

const title = "MovieAsUFeel: películas para tu estado de ánimo";
const description = "Dinos cómo te sientes y te proponemos qué ver esta noche, a partir de tu Letterboxd o de tus películas favoritas.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: "%s | MovieAsUFeel" },
  description,
  openGraph: { type: "website", siteName: "MovieAsUFeel", locale: "es_ES", title, description },
  twitter: { card: "summary_large_image" },
  keywords: ["películas", "recomendaciones", "letterboxd", "estado de ánimo", "cine"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${instrumentSans.variable} ${bebasNeue.variable}`} suppressHydrationWarning>
      <body className="font-sans film-grain" suppressHydrationWarning>
        <MotionProvider>{children}</MotionProvider>
        <Footer />
      </body>
    </html>
  );
}
