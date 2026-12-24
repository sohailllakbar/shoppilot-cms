import { createBrowserRouter, Navigate } from "react-router-dom";

import { RootLayout } from "./components/RootLayout";
import RouteError from "./components/RouteError";
import { RouteProblem } from "./components/RouteProblem";
import { StorefrontLayout } from "./components/StorefrontLayout";
import { FirstLoadSkeleton } from "./components/FirstLoadSkeleton";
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
    errorElement: <RouteError />,
    // Shown once, only while the very first route's loader is still running
    // (e.g. a hard refresh or a shared link) — subsequent client-side
    // navigations use the top progress bar in RootLayout instead.
    hydrateFallbackElement: <FirstLoadSkeleton />,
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
            // Catches a failed page here, below the layout, so the header and footer stay.
            errorElement: <RouteProblem notFound={<CmsPageNotFound />} />,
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
                errorElement: <RouteProblem notFound={<ProductNotFound />} />,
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
                errorElement: <RouteProblem notFound={<CategoryNotFound />} />,
                lazy: async () => {
                  const module = await import("./pages/categories/DetailPage");
                  return { Component: module.default, loader: module.categoryDetailLoader };
                }
              },
              {
                path: "/collections/:slug",
                errorElement: <RouteProblem notFound={<CollectionNotFound />} />,
                lazy: async () => {
                  const module = await import("./pages/collections/Page");
                  return { Component: module.default, loader: module.collectionDetailLoader };
                }
              },
              {
                path: "/pages/:slug",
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
                path: "/track-order",
                lazy: async () => ({ Component: (await import("./pages/track-order/Page")).default })
              },
              {
                path: "/forgot-password",
                lazy: async () => ({ Component: (await import("./pages/forgot-password/Page")).default })
              },
              {
                path: "/reset-password",
                lazy: async () => ({ Component: (await import("./pages/reset-password/Page")).default })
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
              },
              // There is no collections index page, only /collections/:slug, so a bare /collections
              // (a very common thing to type or link) goes to the full catalogue.
              { path: "/collections", element: <Navigate to="/products" replace /> },
              // Anything else is a branded 404 inside the normal header/footer, never the router's
              // developer error screen.
              { path: "*", element: <CmsPageNotFound /> }
            ]
          }
        ]
      }
    ]
  }
]);
