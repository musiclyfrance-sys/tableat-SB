import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display, Fraunces } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
  weight: ["400", "600", "700"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
  weight: ["400", "500", "600", "700"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    default: "Tableat · Menu QR & Paiement à Table au Maroc",
    template: "%s | Tableat",
  },
  description:
    "Tableat digitalise votre restaurant : menu QR trilingue (FR/AR/EN), commandes et paiement depuis la table en 30 secondes. Sans application à télécharger. Disponible à Casablanca, Marrakech, Rabat, Agadir.",
  keywords: [
    "menu QR code restaurant Maroc",
    "menu digital restaurant Maroc",
    "tableat",
    "tableat.ma",
    "commande table téléphone Maroc",
    "paiement restaurant sans application",
    "digitalisation restaurant Maroc",
    "logiciel caisse restaurant Maroc",
    "menu numérique Maroc",
    "QR code menu restaurant",
  ],
  authors: [{ name: "Tableat", url: "https://tableat.ma" }],
  creator: "Tableat",
  publisher: "Tableat",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  openGraph: {
    title: "Tableat · Menu QR & Paiement à Table au Maroc",
    description:
      "Vos clients commandent et paient en 30 secondes depuis leur téléphone. Sans application. Menu trilingue FR/AR/EN.",
    url: "https://tableat.ma",
    siteName: "Tableat",
    locale: "fr_MA",
    type: "website",
    images: [
      {
        url: "https://tableat.ma/visuals/pour-vos-clients.jpg",
        width: 1200,
        height: 800,
        alt: "Tableat · Menu QR & Paiement à Table au Maroc",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tableat · Menu QR & Paiement à Table au Maroc",
    description:
      "Vos clients commandent et paient en 30 secondes depuis leur téléphone.",
    images: ["https://tableat.ma/visuals/pour-vos-clients.jpg"],
  },
  alternates: {
    canonical: "https://tableat.ma",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${playfair.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#111828]">
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              "name": "Tableat",
              "url": "https://tableat.ma",
              "logo": "https://tableat.ma/icon.png",
              "description": "Tableat digitalise votre restaurant : menu QR trilingue (FR/AR/EN), commandes et paiement à table au Maroc. Sans application à télécharger.",
              "email": "contact@tableat.ma",
              "areaServed": { "@type": "Country", "name": "Morocco" },
            }),
          }}
        />
      </body>
    </html>
  );
}
