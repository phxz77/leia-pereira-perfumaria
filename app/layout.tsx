import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Montserrat } from "next/font/google";
import { Toaster } from "sonner";
import { siteUrl } from "@/lib/env";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Leia Pereira Perfumaria | Perfumes nacionais, importados e árabes",
    template: "%s | Leia Pereira Perfumaria",
  },
  description:
    "Descubra fragrâncias que revelam sua personalidade. Perfumes nacionais e importados, com destaque para fragrâncias árabes, e atendimento personalizado pelo WhatsApp.",
  applicationName: "Leia Pereira Perfumaria",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Leia Pereira Perfumaria",
    images: [{ url: "/logo/leia-pereira-og.jpg", width: 1200, height: 1200, alt: "Leia Pereira Perfumaria" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#35090F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${cormorant.variable} ${montserrat.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            classNames: {
              toast: "!font-sans !rounded-md !border-linha",
              title: "!text-sm",
            },
          }}
          richColors
          closeButton
        />
      </body>
    </html>
  );
}
