import type { Metadata } from "next";
import "./globals.css";
import { Archivo, Courier_Prime } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["500", "700", "800", "900"],
  variable: "--font-archivo",
  display: "swap"
});

const courierPrime = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-courier-prime",
  display: "swap"
});

export const metadata: Metadata = {
  title: "HOA Bud",
  description: "HOA Bud is your little buddy. Ask it anything about your community's rules.",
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
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={cn("font-sans", archivo.variable, courierPrime.variable)}
      suppressHydrationWarning
    >
      <body className="min-h-svh bg-background font-sans font-medium text-foreground antialiased">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
