import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HOA Bud",
  description: "AI document search and assistant workflows for HOA managers.",
  icons: {
    icon: "/assets/hoa-bud-logo.png",
    shortcut: "/assets/hoa-bud-logo.png",
    apple: "/assets/hoa-bud-logo.png"
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
