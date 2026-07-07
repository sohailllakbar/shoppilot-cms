import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SilkSlich Fashion Store",
  description: "Shop curated fashion collections for women, men, kids, shoes, bags, and accessories."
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
