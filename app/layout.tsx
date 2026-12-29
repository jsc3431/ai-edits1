import type React from "react";
import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { AppWrapper } from "@/components/app-wrapper";
import "./globals.css";

export const metadata: Metadata = {
  title: "Made with App Studio",
  description: "Jsc343 AI Edits - numbered-notation, twelve-track music editor",
    generator: 'v0.app'
};

export const viewport: Viewport = {
  themeColor: "#1b1d2b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant" className="bg-background">
      <head>
        <style>{`
html {
  --font-geist-sans: ${GeistSans.style.fontFamily};
  --font-geist-mono: ${GeistMono.style.fontFamily};
}
        `}</style>
      </head>
      <body>
        <AppWrapper>{children}</AppWrapper>
      </body>
    </html>
  );
}
