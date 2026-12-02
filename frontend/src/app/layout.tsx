import type { Metadata } from "next";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://jawa-market.duckdns.org";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Multi-Vendor Marketplace — Electronics from independent stores",
    template: "%s | Multi-Vendor Marketplace",
  },
  description: "Cameras, audio, phones and gear from independent electronics stores. One bag, one checkout.",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "Multi-Vendor Marketplace",
    title: "Multi-Vendor Marketplace — Electronics from independent stores",
    description: "Cameras, audio, phones and gear from independent electronics stores. One bag, one checkout.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Multi-Vendor Marketplace",
    description: "Cameras, audio, phones and gear from independent electronics stores. One bag, one checkout.",
  },
  icons: {
    icon: "/favicon-icon.png?v=2",
    shortcut: "/favicon-icon.png?v=2",
    apple: "/favicon-icon.png?v=2",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans antialiased text-slate-900 bg-slate-50" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
