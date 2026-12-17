import type { Metadata } from "next";
import { headers } from "next/headers";
import { Outfit, Playfair_Display } from "next/font/google";
import { ChatAssistant } from "@/components/chat-assistant";
import { chatTicketSecret, signChatTicket } from "@/lib/chat-ticket";
import { visitorIp } from "@/lib/rate-limit";
import { Toaster } from "@/components/ui/toaster";
import { SiteShell } from "@/components/layout/site-shell";
import { InstallCapture } from "@/components/layout/install-capture";
import { ThemeScript } from "@/components/theme/theme-script";
import { HOME_DESCRIPTION } from "@/lib/seo-copy";
import { resolveSiteUrl } from "@/lib/site-url";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-outfit",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  preload: false,
});

const googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION;
const siteUrl = resolveSiteUrl({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  VERCEL_URL: process.env.VERCEL_URL,
});
const shareImage = `${siteUrl}/images/og-share.jpg`;

export const metadata: Metadata = {
  description: HOME_DESCRIPTION,
  metadataBase: new URL(siteUrl),
  title: {
    default: "EllzLuxe Fragranz",
    template: "%s · EllzLuxe Fragranz",
  },
  ...(googleSiteVerification ? { verification: { google: googleSiteVerification } } : {}),
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  openGraph: {
    title: "EllzLuxe Fragranz",
    description: HOME_DESCRIPTION,
    siteName: "EllzLuxe Fragranz",
    type: "website",
    images: [
      {
        url: shareImage,
        width: 1200,
        height: 630,
        alt: "EllzLuxe Fragranz perfume bottles lined up at the boutique",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: [
      {
        url: shareImage,
        width: 1200,
        height: 630,
        alt: "EllzLuxe Fragranz perfume bottles lined up at the boutique",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    title: "EllzLuxe",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const hdrs = await headers();
  const nonce = hdrs.get("x-nonce") ?? undefined;
  const chatTicket = signChatTicket(chatTicketSecret(), visitorIp(hdrs));
  return (
    <html lang="en" suppressHydrationWarning className={`${outfit.variable} ${playfair.variable} h-full`}>
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <InstallCapture nonce={nonce} />
        <ThemeScript nonce={nonce} />
      </head>
      <body className="flex min-h-full flex-col bg-ivory text-espresso antialiased">
        <SiteShell>{children}</SiteShell>
        <ChatAssistant ticket={chatTicket} />
        <Toaster />
      </body>
    </html>
  );
}
