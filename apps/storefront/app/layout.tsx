import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SilkSlich Fashion Store",
  description: "Shop curated fashion collections for women, men, kids, shoes, bags, and accessories."
};

export const viewport: Viewport = {
  themeColor: "#f6f7f9",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-[#f6f7f9] antialiased">{children}</body>
    </html>
  );
}
