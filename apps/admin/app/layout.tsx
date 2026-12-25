import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import { AdminToastProvider } from "./components/AdminToast";
import { AskWindow } from "./components/AskWindow";
import "./globals.css";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/bodoni-moda";
import "@fontsource-variable/inter";
import "@fontsource-variable/montserrat";
import "@fontsource-variable/dm-sans";

const adminUiFont = Inter({
  subsets: ["latin"],
  variable: "--font-admin-ui",
  display: "swap",
});

/*
 * Headings use Inter too, rather than a second family — see `.font-admin-heading`
 * in globals.css, which now points at --font-admin-ui.
 *
 * Space Grotesk was here, and it is a geometric *display* face: its wide, open
 * forms are built for large sizes, and it renders noticeably softer than Inter
 * at the sizes this admin actually uses. Inter is drawn for screens and hinted
 * for exactly this case, which is what matters most on the 1x displays the CMS
 * runs on.
 *
 * Keeping one family and letting weight and size carry the hierarchy is also
 * simply the sharper look — it is what Linear, Vercel and Stripe do — and it
 * removes a whole font download from every page load.
 */

const adminMonoFont = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-admin-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ShopPilot Admin",
    template: "%s · ShopPilot Admin",
  },
  description:
    "A polished fashion commerce CMS for managing products, orders, content, storefront sections, and client-ready settings.",
  applicationName: "ShopPilot CMS",
  appleWebApp: {
    capable: true,
    title: "ShopPilot Admin",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0D031B",
  colorScheme: "dark",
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
        className={`${adminUiFont.variable} ${adminMonoFont.variable} min-h-screen bg-[#0D031B] text-zinc-100`}
        suppressHydrationWarning
      >
        <Script id="clean-extension-hydration-attrs" strategy="beforeInteractive">
          {`
            (() => {
              const clean = (root = document) => {
                const attrs = ["bis_skin_checked", "bis_register", "data-new-gr-c-s-check-loaded", "data-gr-ext-installed"];
                const nodes = [document.documentElement, document.body, ...root.querySelectorAll("*")].filter(Boolean);
                for (const node of nodes) {
                  for (const attr of [...node.getAttributeNames()]) {
                    if (attrs.includes(attr) || attr.startsWith("__processed_")) {
                      node.removeAttribute(attr);
                    }
                  }
                }
              };

              clean();
              new MutationObserver(() => clean()).observe(document.documentElement, {
                attributes: true,
                childList: true,
                subtree: true
              });
            })();
          `}
        </Script>
        <AdminToastProvider>{children}</AdminToastProvider>
        <AskWindow />
      </body>
    </html>
  );
}
