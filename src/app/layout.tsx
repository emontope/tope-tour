import type { Metadata, Viewport } from "next";
import { Inter, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import ThemeApplier from "@/components/ThemeApplier";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tope Tour — Free Fire Tournament Platform",
  description:
    "Tope Tour is the ultimate Free Fire tournament platform for Bangladesh. Join tournaments, win prizes, manage your wallet, and climb the leaderboard.",
  keywords: [
    "Tope Tour",
    "Free Fire",
    "Tournament",
    "Bangladesh",
    "bKash",
    "Nagad",
    "Gaming",
  ],
  authors: [{ name: "Tope Tour" }],
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
  openGraph: {
    title: "Tope Tour — Free Fire Tournament Platform",
    description:
      "Join Free Fire tournaments, win prizes, and compete with the best in Bangladesh.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tope Tour",
    description: "Free Fire Tournament Platform",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#7D0D0D",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${geistSans.variable} ${geistMono.variable} antialiased`}
        style={{ background: "var(--theme-bg)", color: "var(--theme-text)" }}
      >
        <ThemeApplier />
        {children}
        <Toaster />
        <SonnerToaster position="top-center" richColors />
      </body>
    </html>
  );
}
