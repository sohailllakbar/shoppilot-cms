// "use client";

// import {
//   BarChart3,
//   Bell,
//   Boxes,
//   ChevronRight,
//   CreditCard,
//   FileText,
//   Home,
//   Image,
//   LayoutDashboard,
//   LayoutTemplate,
//   Mail,
//   MapPin,
//   Menu,
//   MessageCircle,
//   Newspaper,
//   Package,
//   Receipt,
//   RotateCcw,
//   Search,
//   Settings,
//   Shield,
//   ShoppingBag,
//   SlidersHorizontal,
//   Star,
//   Tags,
//   Truck,
//   UserCog,
//   Users,
//   Wallet,
//   X
// } from "lucide-react";
// import Link from "next/link";
// import { usePathname, useSearchParams } from "next/navigation";
// import { useEffect, useMemo, useState } from "react";
// import type { ComponentType, ReactNode } from "react";
// import { getStoredUser, logout } from "../lib/auth";

// type SidebarNode = {
//   id: string;
//   label: string;
//   href?: string;
//   icon?: ComponentType<{ className?: string }>;
//   description?: string;
//   children?: SidebarNode[];
// };

// const sidebarItems: SidebarNode[] = [
//   {
//     id: "dashboard",
//     label: "Dashboard",
//     icon: LayoutDashboard,
//     children: [{ id: "dashboard-home", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }]
//   },
//   {
//     id: "commerce",
//     label: "Commerce",
//     icon: ShoppingBag,
//     children: [
//       { id: "products", label: "Products", href: "/products", icon: Package },
//       { id: "categories", label: "Categories", href: "/categories", icon: Tags },
//       { id: "orders", label: "Orders", href: "/orders", icon: Receipt },
//       { id: "customers", label: "Customers", href: "/customers", icon: Users },
//       { id: "inventory", label: "Inventory", href: "/inventory", icon: Boxes },
//       { id: "coupons", label: "Coupons", href: "/coupons", icon: Tags },
//       { id: "reviews", label: "Reviews", href: "/reviews", icon: Star }
//     ]
//   },
//   {
//     id: "website-builder",
//     label: "Website Builder",
//     icon: LayoutTemplate,
//     children: [
//       {
//         id: "builder-pages",
//         label: "Pages",
//         icon: FileText,
//         children: [
//           {
//             id: "builder-home",
//             label: "Home",
//             icon: Home,
//             children: [
//               { id: "home-announcement-bar", label: "Announcement Bar", href: "/announcement-bar", icon: Bell },
//               { id: "home-hero", label: "Hero Section", href: "/website-builder/pages/home/sections/hero", icon: Image },
//               { id: "home-featured-collections", label: "Featured Collections", href: "/website-builder/pages/home/sections/collections", icon: LayoutTemplate },
//               { id: "home-new-arrivals", label: "New Arrivals", href: "/website-builder/pages/home/sections/product-rows?section=new-arrivals", icon: Package },
//               { id: "home-trending-products", label: "Trending Products", href: "/website-builder/pages/home/sections/product-rows?section=trending-products", icon: BarChart3 },
//               { id: "home-shop-by-category", label: "Shop by Category", href: "/website-builder/pages/home/sections/categories", icon: Tags },
//               { id: "home-promotional-banner", label: "Promotional Banner", href: "/website-builder/pages/home/sections/promotional-banner", icon: Image },
//               { id: "home-testimonials", label: "Testimonials", href: "/website-builder/pages/home/sections/testimonials", icon: MessageCircle },
//               { id: "home-newsletter", label: "Newsletter Section", href: "/website-builder/pages/home/sections/newsletter", icon: Mail }
//             ]
//           },
//           {
//             id: "builder-about",
//             label: "About",
//             icon: FileText,
//             children: [
//               { id: "about-hero", label: "About Hero", href: "/pages?slug=about&section=hero" },
//               { id: "about-brand-story", label: "Brand Story", href: "/pages?slug=about&section=brand-story" },
//               { id: "about-mission", label: "Mission Section", href: "/pages?slug=about&section=mission" },
//               { id: "about-team", label: "Team Section", href: "/pages?slug=about&section=team" }
//             ]
//           },
//           {
//             id: "builder-contact",
//             label: "Contact",
//             icon: MapPin,
//             children: [
//               { id: "contact-hero", label: "Contact Hero", href: "/contact?section=hero" },
//               { id: "contact-form", label: "Contact Form", href: "/contact?section=form" },
//               { id: "contact-store-location", label: "Store Location", href: "/settings?section=store-location" },
//               { id: "contact-faq", label: "FAQ Section", href: "/faqs" }
//             ]
//           },
//           {
//             id: "builder-product-detail",
//             label: "Product Detail",
//             href: "/website-builder/pages/product-detail",
//             icon: Package
//           }
//         ]
//       }
//     ]
//   },
//   {
//     id: "marketing",
//     label: "Marketing",
//     icon: Newspaper,
//     children: [
//       { id: "banners", label: "Banners", href: "/banners", icon: Image },
//       { id: "newsletter", label: "Newsletter Subscribers", href: "/newsletter", icon: Mail },
//       { id: "contact", label: "Contact Messages", href: "/contact", icon: MessageCircle },
//       { id: "faqs", label: "FAQs", href: "/faqs", icon: Search }
//     ]
//   },
//   {
//     id: "payments",
//     label: "Payments",
//     icon: Wallet,
//     children: [
//       { id: "payments-list", label: "Payments", href: "/payments", icon: CreditCard },
//       { id: "invoices", label: "Invoices", href: "/invoices", icon: Receipt },
//       { id: "returns", label: "Returns / Refunds", href: "/returns", icon: RotateCcw }
//     ]
//   },
//   {
//     id: "store-setup",
//     label: "Store Setup",
//     icon: SlidersHorizontal,
//     children: [
//       { id: "settings", label: "Store Settings", href: "/settings", icon: Settings },
//       { id: "shipping", label: "Shipping", href: "/shipping", icon: Truck },
//       { id: "tax", label: "Tax", href: "/tax", icon: Receipt },
//       { id: "navigation", label: "Navigation Menu", href: "/navigation", icon: LayoutTemplate },
//       { id: "footer", label: "Footer Builder", href: "/settings?section=footer", icon: LayoutTemplate },
//       { id: "uploads", label: "Uploads", href: "/uploads", icon: Image }
//     ]
//   },
//   {
//     id: "system",
//     label: "System",
//     icon: Shield,
//     children: [
//       { id: "admin-users", label: "Admin Users", href: "/customers?role=admin", icon: UserCog },
//       { id: "roles", label: "Roles & Permissions", href: "/settings?section=roles", icon: Shield },
//       { id: "notifications", label: "Notifications", href: "/notifications", icon: Bell },
//       { id: "analytics", label: "Analytics", href: "/analytics", icon: BarChart3 },
//       { id: "general-settings", label: "General Settings", href: "/settings", icon: Settings }
//     ]
//   }
// ];

// const storageKey = "shoppilot_admin_sidebar_open_groups";

// const splitUrl = (value: string) => {
//   const [path = "", query = ""] = value.split("?");
//   return { path, query };
// };

// const isHrefActive = (href: string | undefined, currentUrl: string) => {
//   if (!href) return false;
//   const current = splitUrl(currentUrl);
//   const target = splitUrl(href);

//   if (target.query) return currentUrl === href;
//   return current.path === target.path || current.path.startsWith(`${target.path}/`);
// };

// const isHrefExact = (href: string | undefined, currentUrl: string) => {
//   if (!href) return false;
//   const current = splitUrl(currentUrl);
//   const target = splitUrl(href);
//   return target.query ? currentUrl === href : current.path === target.path && !current.query;
// };

// const isNodeActive = (node: SidebarNode, currentUrl: string): boolean => {
//   const selfActive = isHrefActive(node.href, currentUrl);
//   return selfActive || Boolean(node.children?.some((child) => isNodeActive(child, currentUrl)));
// };

// const collectActiveIds = (nodes: SidebarNode[], currentUrl: string, ids = new Set<string>()) => {
//   nodes.forEach((node) => {
//     if (isNodeActive(node, currentUrl)) {
//       ids.add(node.id);
//       if (node.children) collectActiveIds(node.children, currentUrl, ids);
//     }
//   });
//   return ids;
// };

// const defaultOpenGroups = (currentUrl: string) => {
//   const activeIds = collectActiveIds(sidebarItems, currentUrl);
//   return new Set<string>(["dashboard", "commerce", "website-builder", ...activeIds]);
// };

// export function AdminLayout({ children }: { children: ReactNode }) {
//   const pathname = usePathname();
//   const searchParams = useSearchParams();
//   const queryString = searchParams.toString();
//   const currentUrl = queryString ? `${pathname}?${queryString}` : pathname;
//   const [isSidebarOpen, setIsSidebarOpen] = useState(false);
//   const [openGroups, setOpenGroups] = useState<Set<string>>(() => defaultOpenGroups(currentUrl));
//   const user = getStoredUser();

//   useEffect(() => {
//     try {
//       const saved = window.localStorage.getItem(storageKey);
//       if (saved) {
//         setOpenGroups(new Set([...JSON.parse(saved), ...defaultOpenGroups(currentUrl)]));
//       } else {
//         setOpenGroups(defaultOpenGroups(currentUrl));
//       }
//     } catch {
//       setOpenGroups(defaultOpenGroups(currentUrl));
//     }
//   }, [currentUrl]);

//   const toggleGroup = (id: string) => {
//     setOpenGroups((current) => {
//       const next = new Set(current);
//       if (next.has(id)) {
//         next.delete(id);
//       } else {
//         next.add(id);
//       }
//       try {
//         window.localStorage.setItem(storageKey, JSON.stringify(Array.from(next)));
//       } catch {
//         // ignore
//       }
//       return next;
//     });
//   };

//   const sidebar = (
//     <aside
//       className={`fixed inset-y-0 left-0 z-40 w-[304px] border-r border-slate-200 bg-[#0D031B] transition-transform duration-200 lg:translate-x-0 ${
//         isSidebarOpen ? "translate-x-0" : "-translate-x-full"
//       }`}
//     >
//       <div className="flex h-[76px] items-center justify-between border-b border-slate-200 px-5">
//         <div className="flex items-center gap-3">
//           <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-950 text-sm font-black text-white shadow-sm ring-2 ring-slate-100">
//             SP
//           </div>
//           <div>
//             <p className="text-[15px] font-black leading-none tracking-tight text-slate-200">ShopPilot CMS</p>
//             <p className="mt-1 text-xs font-medium text-slate-300">Fashion admin suite</p>
//           </div>
//         </div>
//         <button type="button" aria-label="Close sidebar" onClick={() => setIsSidebarOpen(false)} className="rounded-lg border border-slate-200 p-2 text-slate-500 lg:hidden">
//           <X className="h-4 w-4" />
//         </button>
//       </div>

//       <nav className="h-[calc(100vh-76px)] overflow-y-auto px-3 py-4 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]">
//         <div className="space-y-2">
//           {sidebarItems.map((node) => (
//             <SidebarNodeItem
//               key={node.id}
//               node={node}
//               depth={0}
//               currentUrl={currentUrl}
//               openGroups={openGroups}
//               onToggle={toggleGroup}
//               onNavigate={() => setIsSidebarOpen(false)}
//             />
//           ))}
//         </div>
//       </nav>
//     </aside>
//   );

//   return (
//     <div className="min-h-screen overflow-x-hidden  bg-[#0D031B] text-slate-950">
//       {sidebar}

//       {isSidebarOpen ? (
//         <button
//           type="button"
//           aria-label="Close sidebar"
//           className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
//           onClick={() => setIsSidebarOpen(false)}
//         />
//       ) : null}

//       <div className="min-w-0 lg:pl-[304px] ">
//         <header className="sticky top-0 z-20  flex min-h-[76px] flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 shadow-[0_1px_0_rgba(15,23,42,0.03)] backdrop-blur sm:flex-nowrap lg:px-6">
//           <div className="flex min-w-0 items-center gap-3  ">
//             <button
//               type="button"
//               className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm lg:hidden"
//               onClick={() => setIsSidebarOpen(true)}
//             >
//               <Menu className="h-4 w-4" />
//               Menu
//             </button>
//             <div className="min-w-0">
//               <p className="text-[15px] font-black leading-none tracking-tight text-slate-950">Admin Workspace</p>
//               <p className="mt-1 hidden text-xs font-medium text-slate-500 sm:block">Manage ecommerce content and operations</p>
//             </div>
//           </div>

//           <div className="flex min-w-0 flex-wrap items-center justify-end gap-2 sm:flex-nowrap sm:gap-3">
//             <div className="hidden items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 shadow-sm sm:flex">
//               <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950 text-xs font-black text-white">
//                 {(user?.name ?? "A").slice(0, 1)}
//               </div>
//               <div className="min-w-0 text-right">
//                 <p className="max-w-40 truncate text-sm font-bold leading-none text-slate-950">{user?.name ?? "Admin"}</p>
//                 <p className="mt-1 max-w-40 truncate text-xs font-medium text-slate-500">{user?.role ?? "admin"}</p>
//               </div>
//             </div>
//             <button
//               type="button"
//               onClick={logout}
//               className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50"
//             >
//               Logout
//             </button>
//           </div>
//         </header>
//         <main className="min-w-0 overflow-x-hidden px-4 py-6 lg:px-6 xl:px-8">{children}</main>
//       </div>
//     </div>
//   );
// }

// function SidebarNodeItem({
//   node,
//   depth,
//   currentUrl,
//   openGroups,
//   onToggle,
//   onNavigate
// }: {
//   node: SidebarNode;
//   depth: number;
//   currentUrl: string;
//   openGroups: Set<string>;
//   onToggle: (id: string) => void;
//   onNavigate: () => void;
// }) {
//   const hasChildren = Boolean(node.children?.length);
//   const isOpen = openGroups.has(node.id);
//   const isActive = isNodeActive(node, currentUrl);
//   const exactActive = isHrefExact(node.href, currentUrl);
//   const Icon = node.icon;
//   const childIndent = depth > 0 ? "ml-4 border-l border-slate-200/80 pl-2" : "";
//   const buttonClass = useMemo(() => {
//     if (exactActive) return "bg-slate-950 text-white shadow-sm";
//     if (isActive) return depth === 0 ? "bg-slate-100 text-slate-950" : "bg-slate-50 text-slate-950";
//     return depth === 0 ? "text-slate-600 hover:bg-slate-100 hover:text-slate-950" : "text-slate-500 hover:bg-slate-50 hover:text-slate-950";
//   }, [depth, exactActive, isActive]);
//   const rowHeight = depth === 0 ? "min-h-11" : depth === 1 ? "min-h-10" : "min-h-9";
//   const iconClass = exactActive
//     ? "bg-white/15 text-white"
//     : isActive
//       ? "bg-white text-slate-800 ring-1 ring-slate-200"
//       : "bg-white text-slate-500 ring-1 ring-slate-200 group-hover:text-slate-700";

//   const content = (
//     <span className={`group relative flex ${rowHeight} w-full items-center gap-3 rounded-xl px-3 text-sm font-bold transition ${buttonClass}`}>
//       {exactActive ? <span className="absolute left-0 top-2 h-6 w-1 rounded-r-full bg-indigo-400" aria-hidden="true" /> : null}
//       {Icon ? (
//         <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${iconClass}`}>
//           <Icon className="h-4 w-4" />
//         </span>
//       ) : depth > 1 ? (
//         <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${exactActive ? "bg-white" : "bg-slate-300"}`} aria-hidden="true" />
//       ) : null}
//       <span className="min-w-0 flex-1 truncate text-left">{node.label}</span>
//       {hasChildren ? (
//         <ChevronRight className={`h-4 w-4 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`} />
//       ) : null}
//     </span>
//   );

//   return (
//     <div className={depth === 0 ? "rounded-xl" : childIndent}>
//       {node.href && !hasChildren ? (
//         <div className="flex items-center gap-1">
//           <Link href={node.href} onClick={onNavigate} className="min-w-0 flex-1">
//             {content}
//           </Link>
//         </div>
//       ) : (
//         <button type="button" aria-expanded={hasChildren ? isOpen : undefined} onClick={() => hasChildren ? onToggle(node.id) : undefined} className="w-full">
//           {content}
//         </button>
//       )}

//       {hasChildren ? (
//         <div className={`grid transition-[grid-template-rows,opacity] duration-200 ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
//           <div className="min-h-0 overflow-hidden">
//             <div className={`${depth === 0 ? "mt-1 space-y-1" : "mt-1 space-y-1"}`}>
//               {node.children?.map((child) => (
//                 <SidebarNodeItem
//                   key={child.id}
//                   node={child}
//                   depth={depth + 1}
//                   currentUrl={currentUrl}
//                   openGroups={openGroups}
//                   onToggle={onToggle}
//                   onNavigate={onNavigate}
//                 />
//               ))}
//             </div>
//           </div>
//         </div>
//       ) : null}
//     </div>
//   );
// }


// -- above are original --//



"use client";

import {
  BarChart3,
  Bell,
  Boxes,
  ChevronRight,
  CreditCard,
  FileText,
  Home,
  Image,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Newspaper,
  Package,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Tags,
  Truck,
  UserCog,
  Users,
  Wallet,
  X
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { getStoredUser, logout } from "../lib/auth";

type SidebarNode = {
  id: string;
  label: string;
  href?: string;
  icon?: ComponentType<{ className?: string }>;
  description?: string;
  children?: SidebarNode[];
};

const sidebarItems: SidebarNode[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    children: [{ id: "dashboard-home", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }]
  },
  {
    id: "commerce",
    label: "Commerce",
    icon: ShoppingBag,
    children: [
      { id: "products", label: "Products", href: "/products", icon: Package },
      { id: "categories", label: "Categories", href: "/categories", icon: Tags },
      { id: "orders", label: "Orders", href: "/orders", icon: Receipt },
      { id: "customers", label: "Customers", href: "/customers", icon: Users },
      { id: "inventory", label: "Inventory", href: "/inventory", icon: Boxes },
      { id: "coupons", label: "Coupons", href: "/coupons", icon: Tags },
      { id: "reviews", label: "Reviews", href: "/reviews", icon: Star }
    ]
  },
  {
    id: "website-builder",
    label: "Website Builder",
    icon: LayoutTemplate,
    children: [
      {
        id: "builder-pages",
        label: "Pages",
        icon: FileText,
        children: [
          { id: "builder-overview", label: "Builder Overview", href: "/website-builder", icon: LayoutTemplate },
          {
            id: "builder-home",
            label: "Home",
            icon: Home,
            children: [
              { id: "home-announcement-bar", label: "Announcement Bar", href: "/announcement-bar", icon: Bell },
              { id: "home-hero", label: "Hero Section", href: "/website-builder/pages/home/sections/hero", icon: Image },
              { id: "home-featured-collections", label: "Featured Collections", href: "/website-builder/pages/home/sections/collections", icon: LayoutTemplate },
              { id: "home-new-arrivals", label: "New Arrivals", href: "/website-builder/pages/home/sections/product-rows?section=new-arrivals", icon: Package },
              { id: "home-trending-products", label: "Trending Products", href: "/website-builder/pages/home/sections/product-rows?section=trending-products", icon: BarChart3 },
              { id: "home-shop-by-category", label: "Shop by Category", href: "/website-builder/pages/home/sections/categories", icon: Tags },
              { id: "home-promotional-banner", label: "Promotional Banner", href: "/website-builder/pages/home/sections/promotional-banner", icon: Image },
              { id: "home-testimonials", label: "Testimonials", href: "/website-builder/pages/home/sections/testimonials", icon: MessageCircle },
              { id: "home-newsletter", label: "Newsletter Section", href: "/website-builder/pages/home/sections/newsletter", icon: Mail }
            ]
          },
          {
            id: "builder-about",
            label: "About",
            icon: FileText,
            children: [
              { id: "about-hero", label: "About Hero", href: "/pages?slug=about&section=hero" },
              { id: "about-brand-story", label: "Brand Story", href: "/pages?slug=about&section=brand-story" },
              { id: "about-mission", label: "Mission Section", href: "/pages?slug=about&section=mission" },
              { id: "about-team", label: "Team Section", href: "/pages?slug=about&section=team" }
            ]
          },
          {
            id: "builder-contact",
            label: "Contact",
            icon: MapPin,
            children: [
              { id: "contact-hero", label: "Contact Hero", href: "/contact?section=hero" },
              { id: "contact-form", label: "Contact Form", href: "/contact?section=form" },
              { id: "contact-store-location", label: "Store Location", href: "/settings?section=store-location" },
              { id: "contact-faq", label: "FAQ Section", href: "/faqs" }
            ]
          },
          {
            id: "builder-product-detail",
            label: "Product Detail",
            href: "/website-builder/pages/product-detail",
            icon: Package
          }
        ]
      }
    ]
  },
  {
    id: "marketing",
    label: "Marketing",
    icon: Newspaper,
    children: [
      { id: "banners", label: "Banners", href: "/banners", icon: Image },
      { id: "newsletter", label: "Newsletter Subscribers", href: "/newsletter", icon: Mail },
      { id: "contact", label: "Contact Messages", href: "/contact", icon: MessageCircle },
      { id: "faqs", label: "FAQs", href: "/faqs", icon: Search }
    ]
  },
  {
    id: "payments",
    label: "Payments",
    icon: Wallet,
    children: [
      { id: "payments-list", label: "Payments", href: "/payments", icon: CreditCard },
      { id: "invoices", label: "Invoices", href: "/invoices", icon: Receipt },
      { id: "returns", label: "Returns / Refunds", href: "/returns", icon: RotateCcw }
    ]
  },
  {
    id: "store-setup",
    label: "Store Setup",
    icon: SlidersHorizontal,
    children: [
      { id: "settings", label: "Store Settings", href: "/settings", icon: Settings },
      { id: "shipping", label: "Shipping", href: "/shipping", icon: Truck },
      { id: "tax", label: "Tax", href: "/tax", icon: Receipt },
      { id: "navigation", label: "Navigation Menu", href: "/navigation", icon: LayoutTemplate },
      { id: "footer", label: "Footer Builder", href: "/settings?section=footer", icon: LayoutTemplate },
      { id: "uploads", label: "Uploads", href: "/uploads", icon: Image }
    ]
  },
  {
    id: "system",
    label: "System",
    icon: Shield,
    children: [
      { id: "admin-users", label: "Admin Users", href: "/customers?role=admin", icon: UserCog },
      { id: "roles", label: "Roles & Permissions", href: "/settings?section=roles", icon: Shield },
      { id: "notifications", label: "Notifications", href: "/notifications", icon: Bell },
      { id: "analytics", label: "Analytics", href: "/analytics", icon: BarChart3 },
      { id: "general-settings", label: "General Settings", href: "/settings", icon: Settings }
    ]
  }
];

const storageKey = "shoppilot_admin_sidebar_open_groups";

const splitUrl = (value: string) => {
  const [path = "", query = ""] = value.split("?");
  return { path, query };
};

const isHrefActive = (href: string | undefined, currentUrl: string) => {
  if (!href) return false;
  const current = splitUrl(currentUrl);
  const target = splitUrl(href);

  if (target.query) return currentUrl === href;
  return current.path === target.path || current.path.startsWith(`${target.path}/`);
};

const isHrefExact = (href: string | undefined, currentUrl: string) => {
  if (!href) return false;
  const current = splitUrl(currentUrl);
  const target = splitUrl(href);
  return target.query ? currentUrl === href : current.path === target.path && !current.query;
};

const isNodeActive = (node: SidebarNode, currentUrl: string): boolean => {
  const selfActive = isHrefActive(node.href, currentUrl);
  return selfActive || Boolean(node.children?.some((child) => isNodeActive(child, currentUrl)));
};

const collectActiveIds = (nodes: SidebarNode[], currentUrl: string, ids = new Set<string>()) => {
  nodes.forEach((node) => {
    if (isNodeActive(node, currentUrl)) {
      ids.add(node.id);
      if (node.children) collectActiveIds(node.children, currentUrl, ids);
    }
  });
  return ids;
};

const defaultOpenGroups = (currentUrl: string) => {
  const activeIds = collectActiveIds(sidebarItems, currentUrl);
  return new Set<string>(["dashboard", "commerce", "website-builder", ...activeIds]);
};

export function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const currentUrl = queryString ? `${pathname}?${queryString}` : pathname;
  const isWebsiteBuilderRoute = pathname.startsWith("/website-builder") || pathname === "/announcement-bar";
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => defaultOpenGroups(currentUrl));
  const user = getStoredUser();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        setOpenGroups(new Set([...JSON.parse(saved), ...defaultOpenGroups(currentUrl)]));
      } else {
        setOpenGroups(defaultOpenGroups(currentUrl));
      }
    } catch {
      setOpenGroups(defaultOpenGroups(currentUrl));
    }
  }, [currentUrl]);

  const toggleGroup = (id: string) => {
    setOpenGroups((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  };

 const sidebar = (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-[304px] border-r border-zinc-800 bg-[#0D031B] transition-transform duration-200 lg:translate-x-0 ${
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="flex h-[76px] items-center justify-between border-b border-zinc-800 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-950 text-sm font-black text-white shadow-sm ring-2 ring-emerald-500/30">
            SP
          </div>
          <div>
            <p className="text-[15px] font-black leading-none tracking-tight text-white">ShopPilot CMS</p>
            <p className="mt-1 text-xs font-medium text-zinc-400">Fashion admin suite</p>
          </div>
        </div>
        <button type="button" aria-label="Close sidebar" onClick={() => setIsSidebarOpen(false)} className="rounded-lg border border-zinc-700 p-2 text-zinc-400 lg:hidden hover:bg-zinc-900">
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="h-[calc(100vh-76px)] overflow-y-auto px-3 py-4 [scrollbar-color:#3f3f46_transparent] [scrollbar-width:thin]">
        <div className="space-y-2">
          {sidebarItems.map((node) => (
            <SidebarNodeItem
              key={node.id}
              node={node}
              depth={0}
              currentUrl={currentUrl}
              openGroups={openGroups}
              onToggle={toggleGroup}
              onNavigate={() => setIsSidebarOpen(false)}
            />
          ))}
        </div>
      </nav>
    </aside>
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0D031B] text-zinc-100">
      {sidebar}

      {isSidebarOpen ? (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      ) : null}

      <div className="min-w-0 lg:pl-[304px]">
        {/* Dark Header (already updated) */}
        <header className="sticky top-0 z-20 flex min-h-[76px] flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-[#0D031B] px-4 py-3 shadow-[0_1px_0_rgba(0,0,0,0.3)] backdrop-blur sm:flex-nowrap lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-bold text-zinc-300 hover:bg-zinc-800 lg:hidden"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="h-4 w-4" />
              Menu
            </button>
            <div className="min-w-0">
              <p className="text-[15px] font-black leading-none tracking-tight text-white">Admin Workspace</p>
              <p className="mt-1 hidden text-xs font-medium text-zinc-400 sm:block">Manage ecommerce content and operations</p>
            </div>
          </div>

          <div className="flex min-w-0 flex-wrap items-center justify-end gap-2 sm:flex-nowrap sm:gap-3">
            <div className="hidden items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 shadow-sm sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-xs font-black text-white">
                {(user?.name ?? "A").slice(0, 1)}
              </div>
              <div className="min-w-0 text-right">
                <p className="max-w-40 truncate text-sm font-bold leading-none text-white">{user?.name ?? "Admin"}</p>
                <p className="mt-1 max-w-40 truncate text-xs font-medium text-zinc-400">{user?.role ?? "admin"}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-bold text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800"
            >
              Logout
            </button>
          </div>
        </header>
        <main className={`admin-dark-surface min-w-0 overflow-x-hidden px-4 py-6 lg:px-6 xl:px-8 ${isWebsiteBuilderRoute ? "website-builder-surface" : ""}`}>{children}</main>
      </div>
    </div>
  );
}

function SidebarNodeItem({
  node,
  depth,
  currentUrl,
  openGroups,
  onToggle,
  onNavigate
}: {
  node: SidebarNode;
  depth: number;
  currentUrl: string;
  openGroups: Set<string>;
  onToggle: (id: string) => void;
  onNavigate: () => void;
}) {
  const hasChildren = Boolean(node.children?.length);
  const isOpen = openGroups.has(node.id);
  const isActive = isNodeActive(node, currentUrl);
  const exactActive = isHrefExact(node.href, currentUrl);
  const Icon = node.icon;

  const childIndent = depth > 0 ? "ml-4 border-l border-zinc-800 pl-2" : "";

  const buttonClass = useMemo(() => {
    if (exactActive) return "bg-zinc-900 text-white shadow-sm border-l-2 border-emerald-500";
    if (isActive) return "bg-zinc-900 text-white";
    return depth === 0
      ? "text-zinc-300 hover:bg-zinc-900 hover:text-white"
      : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200";
  }, [depth, exactActive, isActive]);

  const rowHeight = depth === 0 ? "min-h-11" : depth === 1 ? "min-h-10" : "min-h-9";

  const iconClass = exactActive
    ? "bg-emerald-500/10 text-emerald-400"
    : isActive
      ? "bg-zinc-800 text-white"
      : "bg-zinc-900 text-zinc-500 group-hover:text-zinc-300";

  const content = (
    <span className={`group relative flex ${rowHeight} w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold tracking-tight transition-all ${buttonClass}`}>
      {exactActive && (
        <span className="absolute left-0 top-2 h-6 w-1 rounded-r-full bg-emerald-500" aria-hidden="true" />
      )}

      {Icon ? (
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${iconClass}`}>
          <Icon className="h-4 w-4" />
        </span>
      ) : depth > 1 ? (
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${exactActive ? "bg-emerald-400" : "bg-zinc-700"}`} />
      ) : null}

      <span className="min-w-0 flex-1 truncate text-left">{node.label}</span>

      {hasChildren && (
        <ChevronRight className={`h-4 w-4 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-90 text-white" : "text-zinc-500"}`} />
      )}
    </span>
  );

  return (
    <div className={depth === 0 ? "rounded-xl" : childIndent}>
      {node.href && !hasChildren ? (
        <Link href={node.href} onClick={onNavigate} className="min-w-0 flex-1">
          {content}
        </Link>
      ) : (
        <button
          type="button"
          aria-expanded={hasChildren ? isOpen : undefined}
          onClick={() => hasChildren ? onToggle(node.id) : undefined}
          className="w-full"
        >
          {content}
        </button>
      )}

      {hasChildren && (
        <div className={`grid transition-[grid-template-rows,opacity] duration-200 ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
          <div className="min-h-0 overflow-hidden">
            <div className={`${depth === 0 ? "mt-1 space-y-1" : "mt-1 space-y-1"}`}>
              {node.children?.map((child) => (
                <SidebarNodeItem
                  key={child.id}
                  node={child}
                  depth={depth + 1}
                  currentUrl={currentUrl}
                  openGroups={openGroups}
                  onToggle={onToggle}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
