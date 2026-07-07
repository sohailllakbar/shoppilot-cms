"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiBaseUrl } from "../lib/storefront";

type FooterSettings = {
  storeName: string;
  storeTagline: string;
  storeDescription: string;
  logo: string;
  storeEmail: string;
  supportEmail: string;
  storePhone: string;
  storeAddress: string;
  currency: string;
  currencySymbol: string;
  country: string;
  cashOnDeliveryEnabled: boolean;
  onlinePaymentEnabled: boolean;
  bankTransferEnabled: boolean;
  copyrightText: string;
  privacyPolicyUrl: string;
  termsAndConditionsUrl: string;
  returnPolicyUrl: string;
  socialLinks: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    linkedin?: string;
    youtube?: string;
    tiktok?: string;
    whatsapp?: string;
  };
};

const fallbackSettings: FooterSettings = {
  storeName: "Store",
  storeTagline: "Modern fashion essentials",
  storeDescription: "Shop curated clothing, shoes, bags, and accessories with a simple customer experience.",
  logo: "",
  storeEmail: "support@shoppilot.local",
  supportEmail: "support@shoppilot.local",
  storePhone: "",
  storeAddress: "",
  currency: "PKR",
  currencySymbol: "Rs",
  country: "Pakistan",
  cashOnDeliveryEnabled: true,
  onlinePaymentEnabled: false,
  bankTransferEnabled: false,
  copyrightText: "",
  privacyPolicyUrl: "",
  termsAndConditionsUrl: "",
  returnPolicyUrl: "",
  socialLinks: {}
};

const shoppingLinks = [
  { label: "All products", href: "/products" },
  { label: "Categories", href: "/categories" },
  { label: "Search", href: "/search" }
];

const serviceLinks = [
  { label: "Contact", href: "/contact" },
  { label: "FAQs", href: "/faqs" },
  { label: "Wishlist", href: "/wishlist" },
  { label: "Account", href: "/account" }
];

const normalizeSocialHref = (name: string, href: string) => {
  const value = href.trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (name === "whatsapp") {
    const digits = value.replace(/[^\d]/g, "");
    return digits ? `https://wa.me/${digits}` : "";
  }
  return "";
};

const formatSocialLabel = (name: string) => (name === "twitter" ? "X / Twitter" : name.charAt(0).toUpperCase() + name.slice(1));

const cleanCopyright = (value: string, storeName: string, year: number) => {
  const text = value.replace(/Â©/g, "Copyright").replace(/©/g, "Copyright").trim();
  return text || `Copyright ${year} ${storeName}. All rights reserved.`;
};

export function StorefrontFooter() {
  const [settings, setSettings] = useState<FooterSettings>(fallbackSettings);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/api/settings`);
        const payload = await response.json();
        const loadedSettings = payload?.data?.settings;
        if (payload?.success && loadedSettings) {
          setSettings({ ...fallbackSettings, ...loadedSettings, socialLinks: loadedSettings.socialLinks ?? {} });
        }
      } catch {
        setSettings((current) => current);
      }
    };

    void loadSettings();
  }, []);

  const policyLinks = [
    { label: "Privacy Policy", href: settings.privacyPolicyUrl },
    { label: "Terms & Conditions", href: settings.termsAndConditionsUrl },
    { label: "Return Policy", href: settings.returnPolicyUrl }
  ].filter((item) => item.href);

  const socialLinks = Object.entries(settings.socialLinks)
    .map(([name, href]) => ({ name, href: normalizeSocialHref(name, href || "") }))
    .filter((item) => Boolean(item.href));
  const paymentMethods = [
    settings.cashOnDeliveryEnabled ? "Cash on Delivery" : "",
    settings.onlinePaymentEnabled ? "Online Payment" : "",
    settings.bankTransferEnabled ? "Bank Transfer" : ""
  ].filter(Boolean);
  const initials = settings.storeName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase() || "SP";
  const currentYear = new Date().getFullYear();

  return (
    <footer className="overflow-hidden border-t border-slate-200 bg-slate-950 text-white">
      <section className="mx-auto grid max-w-[1440px] gap-9 px-4 py-10 sm:px-6 lg:grid-cols-[1.35fr_0.7fr_0.7fr_1fr] lg:px-10 lg:py-12">
        <div>
          <div className="flex items-center gap-3">
            {settings.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.logo} alt={settings.storeName} className="max-h-12 max-w-[150px] rounded-sm object-contain" />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white text-sm font-black text-slate-950 shadow-[0_18px_42px_rgba(255,255,255,0.08)]">{initials}</span>
            )}
            <div>
              <h2 className="text-lg font-black text-white">{settings.storeName}</h2>
              <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.22em] text-white/50">{settings.storeTagline || "Modern fashion essentials"}</p>
            </div>
          </div>
          {settings.storeDescription ? <p className="mt-5 max-w-md text-sm leading-7 text-white/62">{settings.storeDescription}</p> : null}
          <div className="mt-5 flex flex-wrap gap-2">
            {paymentMethods.length ? paymentMethods.map((method) => (
              <span key={method} className="rounded-full border border-white/10 bg-white/[0.055] px-3 py-1.5 text-xs font-semibold text-white/70">{method}</span>
            )) : <span className="rounded-full border border-white/10 bg-white/[0.055] px-3 py-1.5 text-xs font-semibold text-white/70">Secure checkout</span>}
          </div>
        </div>

        <FooterLinkGroup title="Shop" links={shoppingLinks} />
        <FooterLinkGroup title="Help" links={serviceLinks} />

        <div>
          <h3 className="text-xs font-black uppercase tracking-[0.24em] text-white/50">Customer Care</h3>
          <div className="mt-5 space-y-2.5 text-sm leading-6 text-white/62">
            {settings.storeEmail || settings.supportEmail ? <a href={`mailto:${settings.storeEmail || settings.supportEmail}`} className="block font-semibold text-white/82 transition hover:text-white">{settings.storeEmail || settings.supportEmail}</a> : null}
            {settings.storePhone ? <a href={`tel:${settings.storePhone.replace(/[^\d+]/g, "")}`} className="block transition hover:text-white">{settings.storePhone}</a> : null}
            {settings.storeAddress ? <p className="max-w-xs">{settings.storeAddress}</p> : null}
            {settings.country ? <p>{settings.country}</p> : null}
          </div>
          {socialLinks.length ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {socialLinks.map(({ name, href }) => (
                <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Open ${formatSocialLabel(name)}`} className="rounded-full border border-white/10 bg-white/[0.055] px-3 py-1.5 text-xs font-bold uppercase text-white/62 transition hover:border-white/40 hover:text-white">
                  {formatSocialLabel(name)}
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="border-t border-white/10 bg-black/15">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-4 text-xs font-medium text-white/42 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-10">
          <p>{cleanCopyright(settings.copyrightText, settings.storeName, currentYear)}</p>
          <div className="flex flex-wrap gap-4">
            {policyLinks.map((link) => (
              <Link key={link.label} href={link.href} className="transition hover:text-white">
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </footer>
  );
}

function FooterLinkGroup({ title, links }: { title: string; links: Array<{ label: string; href: string }> }) {
  if (!links.length) return null;

  return (
    <div>
      <h3 className="text-xs font-black uppercase tracking-[0.24em] text-white/50">{title}</h3>
      <nav className="mt-5 space-y-2.5">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="block text-sm font-medium text-white/62 transition hover:text-white">
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
