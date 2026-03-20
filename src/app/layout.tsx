import type { Metadata } from "next";
import { Orbitron, Share_Tech_Mono, Exo_2 } from "next/font/google";
import { I18nProvider } from "@/i18n/I18nContext";
import "./globals.css";

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
  display: "swap",
});

const shareTechMono = Share_Tech_Mono({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-share-tech",
  display: "swap",
});

const exo2 = Exo_2({
  subsets: ["latin"],
  variable: "--font-exo2",
  display: "swap",
});

export const metadata: Metadata = {
  title: "WATTOUAT — Électrique vs Thermique",
  description:
    "Comparez le coût réel au kilomètre entre véhicule électrique et thermique. Simulez le break-even et les économies.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fr"
      className={`${orbitron.variable} ${shareTechMono.variable} ${exo2.variable}`}
    >
      <body className="font-[family-name:var(--font-body)]">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
