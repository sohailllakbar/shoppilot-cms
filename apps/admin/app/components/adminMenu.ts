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
  HelpCircle,
  Home,
  Image,
  Images,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  Megaphone,
  Menu,
  MessageCircle,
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
  Users
} from "lucide-react";
import type { ComponentType } from "react";
import type { AuthUser } from "../lib/auth";

export type MenuLink = { label: string; href: string; icon: ComponentType<{ className?: string }>; staff?: true; owner?: true; manager?: true };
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
      { label: "Courier", href: "/courier", icon: Bike, staff: true },
      { label: "Bags left behind", href: "/left-bags", icon: ShoppingBasket },
      { label: "Returns", href: "/returns", icon: RotateCcw, staff: true },
      { label: "Payments", href: "/payments", icon: CreditCard, staff: true },
      { label: "Invoices", href: "/invoices", icon: Receipt, staff: true }
    ]
  },
  {
    id: "products",
    label: "Products",
    icon: Package,
    links: [
      { label: "Products", href: "/products", icon: Package },
      { label: "Categories", href: "/categories", icon: FolderTree },
      { label: "Collections", href: "/collections", icon: Images },
      { label: "Stock", href: "/inventory", icon: Boxes },
      { label: "Sales", href: "/sales", icon: BadgePercent },
      { label: "Offers", href: "/offers", icon: Gift },
      { label: "Coupons", href: "/coupons", icon: Tag }
    ]
  },
  {
    id: "customers",
    label: "Customers",
    icon: Users,
    links: [
      { label: "Customers", href: "/customers", icon: Users },
      { label: "Messages", href: "/contact", icon: MessageCircle, staff: true },
      { label: "Messages of the day", href: "/day-messages", icon: Send },
      { label: "Reviews", href: "/reviews", icon: Star },
      { label: "Waiting for stock", href: "/waiting-customers", icon: Bell, staff: true },
      { label: "Newsletter list", href: "/newsletter", icon: Mail }
    ]
  },
  {
    id: "website",
    label: "Your website",
    icon: LayoutTemplate,
    links: [
      { label: "Home page", href: "/website-builder", icon: Home },
      { label: "Ready-made designs", href: "/website-builder/designs", icon: Sparkles },
      { label: "Look and colours", href: "/website-builder/look", icon: Palette },
      { label: "Hero", href: "/website-builder/pages/home/sections/hero", icon: Image },
      { label: "Announcement bar", href: "/announcement-bar", icon: Megaphone },
      { label: "Product page", href: "/website-builder/pages/product-detail", icon: Package },
      { label: "Find the right one", href: "/website-builder/finder", icon: Compass },
      { label: "Menu and footer", href: "/navigation", icon: Menu },
      { label: "About, policies and more", href: "/pages", icon: FileText },
      { label: "Questions (FAQs)", href: "/faqs", icon: HelpCircle },
      { label: "Upload photos", href: "/uploads", icon: Images }
    ]
  },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    links: [
      { label: "Store settings", href: "/settings", icon: Settings },
      { label: "Delivery", href: "/shipping", icon: Truck },
      { label: "Tax and charges", href: "/tax", icon: Percent },
      { label: "Your team", href: "/team", icon: Users, owner: true },
      { label: "Your data as files", href: "/files", icon: FileDown, manager: true },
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
