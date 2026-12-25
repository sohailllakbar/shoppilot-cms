import { whatsappLink } from "@shoppilot/shared";
import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { fetchStorefrontApi, paymentOptions } from "../lib/storefront";
import { NewsletterSignup } from "./NewsletterSignup";
import { loadNavigation, navHref } from "../lib/navigation";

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
  bankTransferEnabled: boolean;
  bankTransferDetails?: string;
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

type FooterLink = { label: string; href: string; opensInNewTab?: boolean };

// Contact details start empty so a placeholder address never flashes before the store's own settings load.
const fallbackSettings: FooterSettings = {
  storeName: "Store",
  storeTagline: "Modern fashion essentials",
  storeDescription: "",
  logo: "",
  storeEmail: "",
  supportEmail: "",
  storePhone: "",
  storeAddress: "",
  currency: "PKR",
  currencySymbol: "Rs",
  country: "",
  cashOnDeliveryEnabled: false,
  bankTransferEnabled: false,
  copyrightText: "",
  privacyPolicyUrl: "",
  termsAndConditionsUrl: "",
  returnPolicyUrl: "",
  socialLinks: {}
};

const helpLinks: FooterLink[] = [
  { label: "Track your order", href: "/track-order" },
  { label: "Contact us", href: "/contact" },
  { label: "FAQs", href: "/faqs" },
  { label: "My account", href: "/account" },
  { label: "Wishlist", href: "/wishlist" }
];

const socialIconPaths: Record<string, ReactNode> = {
  facebook: <path d="M14 8h2.5V4.5H14c-2.200 0-4 1.8-4 4V11H7.5v3.500H10V21h3.5v-6.5H16l.5-3.500h-3V8.8c0-.5.300-.8.500-.8Z" fill="currentColor" stroke="none" />,
  instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17" cy="7" r="1" fill="currentColor" stroke="none" /></>,
  youtube: <><rect x="2.5" y="5.500" width="19" height="13" rx="4" /><path d="m10 9 5 3-5 3Z" fill="currentColor" stroke="none" /></>,
  whatsapp: <><path d="M4 20l1.200-3.800A8 8 0 1 1 8 18.900Z" /><path d="M9 8.800c0 3.200 3 6.200 6.200 6.200l1-1.600-2.200-1-1 1c-1.200-.5-2-1.300-2.400-2.400l1-1-1-2.200Z" /></>,
  tiktok: <path d="M14 4v10.500a3.500 3.500 0 1 1-3.500-3.500M14 4c.400 2.600 2.200 4.300 4.800 4.500" />,
  twitter: <path d="M4 4l16 16M20 4 4 20" />,
  linkedin: <><path d="M6 10v9M6 6v.010M11 19v-9M11 13.500c0-2 1.300-3.500 3.200-3.500S18 11.300 18 14v5" /></>
};

const normalizeSocialHref = (name: string, href: string, currency: string) => {
  const value = href.trim();
  if (!value) return "";
  if (name === "whatsapp") return whatsappLink(value, { currency });
  if (/^https?:\/\//i.test(value)) return value;
  return "";
};

const formatSocialLabel = (name: string) => (name === "twitter" ? "X / Twitter" : name.charAt(0).toUpperCase() + name.slice(1));

const cleanCopyright = (value: string, storeName: string, year: number) => {
  const text = value.replace(/Â©/g, "©").trim();
  return text || `© ${year} ${storeName}. All rights reserved.`;
};

export function StorefrontFooter() {
  const [settings, setSettings] = useState<FooterSettings>(fallbackSettings);
  const [categories, setCategories] = useState<FooterLink[]>([]);
  const [ownLinks, setOwnLinks] = useState<FooterLink[]>([]);
  const { pathname } = useLocation();

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const payload = await fetchStorefrontApi<{ settings?: FooterSettings }>("/api/settings", {}, 0);
        const loadedSettings = payload?.settings;
        if (loadedSettings) {
          setSettings({ ...fallbackSettings, ...loadedSettings, socialLinks: loadedSettings.socialLinks ?? {} });
        }
      } catch {
        setSettings((current) => current);
      }
    };

    const loadCategories = async () => {
      try {
        const payload = await fetchStorefrontApi<{ items: Array<{ name: string; slug: string }> }>("/api/categories?page=1&limit=6&isActive=true", { items: [] });
        setCategories((payload?.items ?? []).map((category) => ({ label: category.name, href: `/categories/${category.slug}` })));
      } catch {
        setCategories([]);
      }
    };

    void loadSettings();
    void loadCategories();
    loadNavigation("footer")
      .then((links) => setOwnLinks((links ?? []).filter((link) => link.linkType !== "dropdown").map((link) => ({ label: link.label, href: navHref(link), opensInNewTab: link.opensInNewTab }))))
      .catch(() => setOwnLinks([]));
  }, []);

  const policyLinks = [
    { label: "Privacy policy", href: settings.privacyPolicyUrl },
    { label: "Returns & exchanges", href: settings.returnPolicyUrl },
    { label: "Terms of service", href: settings.termsAndConditionsUrl }
  ].filter((item) => item.href);

  const socialLinks = Object.entries(settings.socialLinks)
    .map(([name, href]) => ({ name, href: normalizeSocialHref(name, href || "", settings.currency) }))
    .filter((item) => Boolean(item.href));
  const paymentMethods = paymentOptions(settings).map((method) => method.label);
  const email = settings.supportEmail || settings.storeEmail;
  const address = [settings.storeAddress, settings.country].filter(Boolean).join(", ");
  const shopLinks: FooterLink[] = [{ label: "All products", href: "/products" }, ...categories];
  // A link the owner made replaces the standard one to the same page.
  const isNotOwn = (link: FooterLink) => !ownLinks.some((own) => own.href === link.href);
  const informationLinks = [...helpLinks.filter(isNotOwn), ...ownLinks, ...policyLinks.filter(isNotOwn)];
  // The home page has its own newsletter section, so the footer does not repeat it there.
  const showSignup = pathname !== "/";

  return (
    <footer className="bg-[#0b0b0d] text-white">
      <div className={`mx-auto grid max-w-[1440px] grid-cols-2 gap-x-6 gap-y-10 px-5 py-12 sm:px-8 lg:gap-x-10 lg:px-10 lg:py-16 ${showSignup ? "lg:grid-cols-[1.3fr_0.8fr_0.8fr_1.3fr]" : "lg:grid-cols-[1.6fr_1fr_1fr]"}`}>
        <div className="col-span-2 lg:col-span-1">
          {settings.logo ? (
            <img src={settings.logo} alt={settings.storeName} loading="lazy" className="max-h-12 max-w-[180px] object-contain" />
          ) : (
            <p className="text-xl font-semibold tracking-tight">{settings.storeName}</p>
          )}
          {settings.storeTagline ? <p className="mt-2 text-sm text-white/60">{settings.storeTagline}</p> : null}

          <ul className="mt-6 space-y-1 text-sm text-white/80">
            {address ? <ContactRow icon={<><path d="M12 21s7-5.800 7-11a7 7 0 1 0-14 0c0 5.200 7 11 7 11Z" /><circle cx="12" cy="10" r="2.500" /></>}>{address}</ContactRow> : null}
            {email ? <ContactRow icon={<><rect x="3" y="5" width="18" height="14" rx="1.500" /><path d="m3.500 6.500 8.500 6.500 8.500-6.500" /></>}><a href={`mailto:${email}`} className="break-all transition hover:text-white">{email}</a></ContactRow> : null}
            {settings.storePhone ? <ContactRow icon={<path d="M5 4h3.500l1.500 4.500-2 1.500a11 11 0 0 0 6 6l1.500-2 4.500 1.500V19a1.500 1.500 0 0 1-1.500 1.500C10.500 20.500 3.500 13.500 3.500 5.500A1.500 1.500 0 0 1 5 4Z" />}><a href={`tel:${settings.storePhone.replace(/[^\d+]/g, "")}`} className="transition hover:text-white">{settings.storePhone}</a></ContactRow> : null}
          </ul>

          {socialLinks.length ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {socialLinks.map(({ name, href }) => (
                <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Open ${formatSocialLabel(name)}`} className="grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white/80 transition hover:border-white hover:bg-white hover:text-black">
                  <FooterIcon className="h-5 w-5">{socialIconPaths[name]}</FooterIcon>
                </a>
              ))}
            </div>
          ) : null}
        </div>

        <FooterLinkGroup title="Shop" links={shopLinks} />
        <FooterLinkGroup title="Information" links={informationLinks} />

        {showSignup ? (
          <div className="col-span-2 lg:col-span-1">
            <h2 className="text-base font-semibold">Stay in the loop</h2>
            <p className="mb-4 mt-3 text-sm leading-6 text-white/65">Be the first to see new collections, latest arrivals and exclusive offers.</p>
            <NewsletterSignup source="website_footer" tags={["storefront", "footer"]} tone="light" stacked />
          </div>
        ) : null}
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-4 px-5 py-5 text-xs text-white/55 sm:px-8 md:flex-row md:justify-between lg:px-10">
          <p className="text-center">{cleanCopyright(settings.copyrightText, settings.storeName, new Date().getFullYear())}</p>
          {paymentMethods.length ? (
            <ul aria-label="Accepted payment methods" className="flex flex-wrap justify-center gap-2">
              {paymentMethods.map((method) => (
                <li key={method} className="rounded border border-white/20 px-2.5 py-1 font-medium text-white/80">{method}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </footer>
  );
}

function FooterIcon({ children, className }: { children: ReactNode; className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

function ContactRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex min-h-10 items-center gap-3">
      <FooterIcon className="h-5 w-5 shrink-0 text-white/60">{icon}</FooterIcon>
      <span className="min-w-0">{children}</span>
    </li>
  );
}

function FooterLinkGroup({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-base font-semibold">{title}</h2>
      <ul className="mt-3">
        {links.map((link) => {
          const newTab = link.opensInNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {};
          const className = "flex min-h-11 items-center text-sm text-white/65 transition hover:text-white sm:min-h-9";
          return (
            <li key={`${link.label}-${link.href}`}>
              {/^https?:\/\//i.test(link.href) ? (
                <a href={link.href} {...newTab} className={className}>{link.label}</a>
              ) : (
                <Link to={link.href} {...newTab} className={className}>{link.label}</Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
