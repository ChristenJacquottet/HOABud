import type { Metadata } from "next";
import "./globals.css";
import { Archivo, Courier_Prime } from "next/font/google";
import { CookieBanner } from "@/components/analytics/cookie-banner";
import { PostHogProvider } from "@/components/analytics/posthog-provider";
import { TextSizeProvider } from "@/components/app/text-size-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  JsonLd,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  organizationJsonLd,
  softwareApplicationJsonLd
} from "@/lib/seo/site";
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
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: `${SITE_NAME} — Ask anything about your community's rules`,
    description: SITE_DESCRIPTION
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Ask anything about your community's rules`,
    description: SITE_DESCRIPTION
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
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={softwareApplicationJsonLd()} />
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <TextSizeProvider>
            <PostHogProvider>
              <TooltipProvider>{children}</TooltipProvider>
              <CookieBanner />
              <Toaster closeButton />
            </PostHogProvider>
          </TextSizeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
