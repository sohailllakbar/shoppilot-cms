import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import { themeScript } from "./lib/adminTheme";
import { AdminToastProvider } from "./components/AdminToast";
import { AppHelper } from "./components/AppHelper";
import { AskWindow } from "./components/AskWindow";
import "./globals.css";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/bodoni-moda";
import "@fontsource-variable/inter";
import "@fontsource-variable/montserrat";
import "@fontsource-variable/dm-sans";

/** One family for everything, also for headings: it is drawn for screens and stays sharp when it is small. */
const adminUiFont = Inter({
  subsets: ["latin"],
  variable: "--font-admin-ui",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ShopPilot Admin",
    template: "%s · ShopPilot Admin",
  },
  description:
    "Products, orders and the website of your shop in one place.",
  applicationName: "ShopPilot",
  appleWebApp: {
    capable: true,
    title: "ShopPilot",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0D031B",
  colorScheme: "dark light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        // No `antialiased` here on purpose. That utility is
        // `-webkit-font-smoothing: antialiased` unconditionally, which turns off
        // subpixel rendering (ClearType) on the 1x Windows displays this admin
        // mostly runs on and makes every glyph thinner and softer. globals.css
        // opts into it only at 2x and above, where it genuinely looks better.
        className={`${adminUiFont.variable} min-h-screen bg-page text-zinc-200`}
        suppressHydrationWarning
      >
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Some browser extensions write on every element before React wakes up, and React then complains.
            Only what they touch is cleaned, and only while the page starts. */}
        <Script id="clean-extension-hydration-attrs" strategy="beforeInteractive">
          {`
            (() => {
              const theirs = (name) => ["bis_skin_checked", "bis_register", "data-new-gr-c-s-check-loaded", "data-gr-ext-installed"].includes(name) || name.startsWith("__processed_");
              const clean = (node) => node.getAttributeNames && node.getAttributeNames().filter(theirs).forEach((name) => node.removeAttribute(name));
              document.querySelectorAll("*").forEach(clean);
              const watch = new MutationObserver((changes) => changes.forEach(({ target }) => clean(target)));
              watch.observe(document.documentElement, { attributes: true, subtree: true });
              window.addEventListener("load", () => setTimeout(() => watch.disconnect(), 5000));
            })();
          `}
        </Script>
        <AdminToastProvider>{children}</AdminToastProvider>
        <AskWindow />
        <AppHelper />
      </body>
    </html>
  );
}
