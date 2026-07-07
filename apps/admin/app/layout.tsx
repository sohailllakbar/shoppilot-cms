import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import Script from "next/script";
import { AdminToastProvider } from "./components/AdminToast";
import "./globals.css";

const adminUiFont = Inter({
  subsets: ["latin"],
  variable: "--font-admin-ui",
  display: "swap"
});

const adminHeadingFont = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-admin-heading",
  display: "swap"
});

const adminMonoFont = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-admin-mono",
  display: "swap"
});

export const metadata: Metadata = {
  title: "ShopPilot Admin",
  description: "ShopPilot admin starter app"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${adminUiFont.variable} ${adminHeadingFont.variable} ${adminMonoFont.variable}`} suppressHydrationWarning>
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
      </body>
    </html>
  );
}
