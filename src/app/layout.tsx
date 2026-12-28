import type { Metadata } from "next";
import { Nunito_Sans, Oswald } from "next/font/google";
import LenisProvider from "@/components/LenisProvider";
import Shell from "@/components/Shell";
import "./globals.css";

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito-sans",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "The Days We Keep · 2026",
  description:
    "Rekap kenangan akhir tahun 2026 dalam 12 halaman cerita bulanan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${oswald.variable} ${nunitoSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-paper text-ink font-sans">
        <LenisProvider>
          <Shell>{children}</Shell>
        </LenisProvider>
      </body>
    </html>
  );
}
