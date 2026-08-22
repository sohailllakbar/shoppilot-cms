import { createBrowserRouter } from "react-router-dom";

import { RootLayout } from "./components/RootLayout";
import { StorefrontLayout } from "./components/StorefrontLayout";
import ProductNotFound from "./pages/products/NotFound";
import CategoryNotFound from "./pages/categories/NotFound";
import CollectionNotFound from "./pages/collections/NotFound";
import CmsPageNotFound from "./pages/cms/NotFound";

// Every route is code-split via the router's `lazy` loading so the initial
// bundle only ships the app shell — each page's code and data loader arrive
// together right before that route renders, keyed off the *_lazy naming
// convention (see main.tsx) rather than a static import here.
export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    // Shown once, only while the very first route's loader is still running
    // (e.g. a hard refresh or a shared link) — subsequent client-side
    // navigations use the top progress bar in RootLayout instead.
    hydrateFallbackElement: <div className="min-h-screen bg-[#f6f7f9]" />,
    children: [
      {
        // /health is a bare uptime-check page (see pages/health/Page.tsx) and
        // deliberately renders no storefront header/footer, so it sits
        // outside StorefrontLayout rather than as one of its children.
        path: "/health",
        lazy: async () => ({ Component: (await import("./pages/health/Page")).default })
      },
      {
        // Every customer-facing route shares one persistently-mounted header
        // and footer via this layout route instead of each page mounting its
        // own — see components/StorefrontLayout.tsx for why.
        element: <StorefrontLayout />,
        children: [
          {
            path: "/",
            lazy: async () => {
              const module = await import("./pages/home/Page");
              return { Component: module.default, loader: module.homeLoader };
            }
          },
          {
            path: "/products",
            lazy: async () => {
              const module = await import("./pages/products/Page");
              return { Component: module.default, loader: module.productsLoader };
            }
          },
          {
            path: "/products/:slug",
            errorElement: <ProductNotFound />,
            lazy: async () => {
              const module = await import("./pages/products/DetailPage");
              return { Component: module.default, loader: module.productDetailLoader };
            }
          },
          {
            path: "/categories",
            lazy: async () => {
              const module = await import("./pages/categories/Page");
              return { Component: module.default, loader: module.categoriesLoader };
            }
          },
          {
            path: "/categories/:slug",
            errorElement: <CategoryNotFound />,
            lazy: async () => {
              const module = await import("./pages/categories/DetailPage");
              return { Component: module.default, loader: module.categoryDetailLoader };
            }
          },
          {
            path: "/collections/:slug",
            errorElement: <CollectionNotFound />,
            lazy: async () => {
              const module = await import("./pages/collections/Page");
              return { Component: module.default, loader: module.collectionDetailLoader };
            }
          },
          {
            path: "/pages/:slug",
            errorElement: <CmsPageNotFound />,
            lazy: async () => {
              const module = await import("./pages/cms/Page");
              return { Component: module.default, loader: module.cmsPageLoader };
            }
          },
          {
            path: "/search",
            lazy: async () => {
              const module = await import("./pages/search/Page");
              return { Component: module.default, loader: module.searchLoader };
            }
          },
          {
            path: "/faqs",
            lazy: async () => {
              const module = await import("./pages/faqs/Page");
              return { Component: module.default, loader: module.faqsLoader };
            }
          },
          {
            path: "/account",
            lazy: async () => ({ Component: (await import("./pages/account/Page")).default })
          },
          {
            path: "/cart",
            lazy: async () => ({ Component: (await import("./pages/cart/Page")).default })
          },
          {
            path: "/checkout",
            lazy: async () => ({ Component: (await import("./pages/checkout/Page")).default })
          },
          {
            path: "/contact",
            lazy: async () => ({ Component: (await import("./pages/contact/Page")).default })
          },
          {
            path: "/reviews",
            lazy: async () => ({ Component: (await import("./pages/reviews/Page")).default })
          },
          {
            path: "/wishlist",
            lazy: async () => ({ Component: (await import("./pages/wishlist/Page")).default })
          },
          {
            path: "/order-success",
            lazy: async () => ({ Component: (await import("./pages/order-success/Page")).default })
          }
        ]
      }
    ]
  }
]);
