import { say } from "@shoppilot/shared";
import {
  BadgePercent,
  BarChart3,
  Bell,
  Bike,
  Boxes,
  Building2,
  Compass,
  CreditCard,
  FileDown,
  FileText,
  FolderTree,
  Gift,
  Globe,
  HelpCircle,
  Home,
  Image,
  Images,
  Languages,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  Megaphone,
  Menu,
  MessageCircle,
  Newspaper,
  Package,
  Palette,
  Percent,
  Receipt,
  RotateCcw,
  Send,
  Settings,
  Shield,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  Star,
  Tag,
  Truck,
  Users,
  Wallet,
  WalletCards
} from "lucide-react";
import type { ComponentType } from "react";
import type { AuthUser } from "../lib/auth";

export type MenuLink = { label: string; href: string; icon: ComponentType<{ className?: string }>; staff?: true; owner?: true; manager?: true; /** What people may call it, for the search. */ words?: string };
export type MenuGroup = { id: string; label: string; icon: ComponentType<{ className?: string }>; links: MenuLink[] };
export type MenuEntry = MenuLink | MenuGroup;

/**
 * The shop owner's menu. Every name is what the page really does, and every page is here once.
 * `staff` marks what a helper with the Staff level may open, `owner` what only an owner may open, `manager` what is not for somebody who may only look. The API refuses them the rest.
 */
const storeMenu: MenuEntry[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, staff: true },
  {
    id: "orders",
    label: "Orders",
    icon: ShoppingBag,
    links: [
      { label: "Orders", href: "/orders", icon: ShoppingBag, staff: true },
      { get label() { return say("Courier"); }, href: "/courier", icon: Bike, words: "shipping parcel package courier carrier", staff: true },
      { label: "Bags left behind", href: "/left-bags", icon: ShoppingBasket, words: "abandoned cart basket" },
      { label: "Returns", href: "/returns", icon: RotateCcw, words: "refund exchange", staff: true },
      { label: "Payments", href: "/payments", icon: CreditCard, words: "money bank paid", staff: true },
      { label: "Invoices", href: "/invoices", icon: Receipt, staff: true }
    ]
  },
  {
    id: "products",
    label: "Products",
    icon: Package,
    links: [
      { label: "Products", href: "/products", icon: Package, words: "items add import move" },
      { label: "Categories", href: "/categories", icon: FolderTree },
      { label: "Collections", href: "/collections", icon: Images },
      { label: "Stock", href: "/inventory", icon: Boxes, words: "inventory quantity" },
      { label: "Sales", href: "/sales", icon: BadgePercent, words: "discount" },
      { label: "Offers", href: "/offers", icon: Gift, words: "discount bundle free gift" },
      { label: "Coupons", href: "/coupons", icon: Tag, words: "discount code voucher" },
      { label: "Gift cards and credit", href: "/gift-cards", icon: WalletCards, words: "voucher present store credit balance refund" }
    ]
  },
  {
    id: "customers",
    label: "Customers",
    icon: Users,
    links: [
      { label: "Customers", href: "/customers", icon: Users },
      { label: "Messages", href: "/contact", icon: MessageCircle, words: "inbox contact", staff: true },
      { label: "Messages of the day", href: "/day-messages", icon: Send, words: "whatsapp reminder" },
      { label: "Reviews", href: "/reviews", icon: Star },
      { label: "Waiting for stock", href: "/waiting-customers", icon: Bell, words: "back in stock", staff: true },
      { label: "Newsletter list", href: "/newsletter", icon: Mail, words: "email subscribers" }
    ]
  },
  {
    id: "website",
    label: "Your website",
    icon: LayoutTemplate,
    links: [
      { label: "Home page", href: "/website-builder", icon: Home },
      { label: "Ready-made designs", href: "/website-builder/designs", icon: Sparkles, words: "theme template" },
      { get label() { return say("Look and colours"); }, href: "/website-builder/look", icon: Palette, words: "theme logo font color" },
      { label: "Hero", href: "/website-builder/pages/home/sections/hero", icon: Image, words: "banner slider" },
      { label: "Announcement bar", href: "/announcement-bar", icon: Megaphone, words: "top bar" },
      { label: "Product page", href: "/website-builder/pages/product-detail", icon: Package },
      { label: "Find the right one", href: "/website-builder/finder", icon: Compass },
      { label: "Menu and footer", href: "/navigation", icon: Menu, words: "header links" },
      { label: "About, policies and more", href: "/pages", icon: FileText, words: "privacy terms contact" },
      { label: "Questions (FAQs)", href: "/faqs", icon: HelpCircle },
      { label: "Journal", href: "/journal", icon: Newspaper, words: "blog articles news stories google" },
      { label: "Second language", href: "/translations", icon: Languages, words: "translate translation urdu arabic english" },
      { label: "Upload photos", href: "/uploads", icon: Images, words: "images pictures" }
    ]
  },
  { label: "What you earn", href: "/earnings", icon: Wallet, words: "profit margin cost money expenses adverts ads rent earnings" },
  { label: "Analytics", href: "/analytics", icon: BarChart3, words: "reports statistics" },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    links: [
      { label: "Store settings", href: "/settings", icon: Settings, words: "bank whatsapp currency social email close" },
      { label: "Web address", href: "/web-address", icon: Globe, words: "domain url link dns https", manager: true },
      { label: "Delivery", href: "/shipping", icon: Truck, words: "shipping city free" },
      { label: "Tax and charges", href: "/tax", icon: Percent },
      { label: "Your team", href: "/team", icon: Users, words: "staff users helper", owner: true },
      { label: "Your data as files", href: "/files", icon: FileDown, words: "excel csv export download backup spreadsheet accountant", manager: true },
      { label: "Notifications", href: "/notifications", icon: Bell, staff: true }
    ]
  }
];

const platformMenu: MenuEntry[] = [
  { label: "Client stores", href: "/platform/stores", icon: Building2 },
  { label: "Activity log", href: "/platform/audit-log", icon: Shield }
];

/** The menu for this person. A helper only gets the pages they may open. */
export const menuFor = (user: AuthUser | null): MenuEntry[] => {
  if (user?.role === "platform_admin") return platformMenu;
  const tier = user?.staffTier ?? "owner";
  if (tier === "owner") return storeMenu;
  const mayOpen = (link: MenuLink) => (tier === "staff" ? link.staff : !link.owner && !(link.manager && tier === "viewer"));
  return storeMenu.flatMap((entry): MenuEntry[] => {
    if (!("links" in entry)) return mayOpen(entry) ? [entry] : [];
    const links = entry.links.filter(mayOpen);
    return links.length ? [{ ...entry, links }] : [];
  });
};

/** The one menu link for the page that is open: the longest address that fits. */
export const activeHref = (menu: MenuEntry[], pathname: string) =>
  menu
    .flatMap((entry) => ("links" in entry ? entry.links : [entry]))
    .map((link) => link.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((left, right) => right.length - left.length)[0];
