import { Navigate, type RouteObject } from "react-router-dom";

import { RootLayout } from "./components/RootLayout";
import RouteError from "./components/RouteError";
import { RouteProblem } from "./components/RouteProblem";
import { StorefrontLayout } from "./components/StorefrontLayout";
import { FirstLoadSkeleton } from "./components/FirstLoadSkeleton";
import ProductNotFound from "./pages/products/NotFound";
import CategoryNotFound from "./pages/categories/NotFound";
import CollectionNotFound from "./pages/collections/NotFound";
import CmsPageNotFound from "./pages/cms/NotFound";
import { homeLoader } from "./pages/home/loader";
import { productsLoader } from "./pages/products/loader";
import { productDetailLoader } from "./pages/products/detailLoader";
import { categoriesLoader } from "./pages/categories/loader";
import { categoryDetailLoader } from "./pages/categories/detailLoader";
import { collectionDetailLoader } from "./pages/collections/loader";
import { cmsPageLoader } from "./pages/cms/loader";
import { articleLoader, journalLoader } from "./pages/journal/loader";
import { searchLoader } from "./pages/search/loader";
import { faqsLoader } from "./pages/faqs/loader";
import { deliveryLoader } from "./pages/delivery/loader";
import { setsLoader } from "./pages/sets/loader";
import { finderLoader } from "./pages/finder/loader";
import { shortAddressLoader } from "./lib/shortAddress";

// Each page's code is a file of its own. Its loader is not: it is small, and like this the data is
// asked for while the page's code is still on its way.
export const routes: RouteObject[] = [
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
                loader: homeLoader,
                lazy: async () => ({ Component: (await import("./pages/home/Page")).default })
              },
              {
                path: "/products",
                loader: productsLoader,
                lazy: async () => ({ Component: (await import("./pages/products/Page")).default })
              },
              {
                path: "/products/:slug",
                errorElement: <RouteProblem notFound={<ProductNotFound />} />,
                loader: productDetailLoader,
                lazy: async () => ({ Component: (await import("./pages/products/DetailPage")).default })
              },
              {
                path: "/categories",
                loader: categoriesLoader,
                lazy: async () => ({ Component: (await import("./pages/categories/Page")).default })
              },
              {
                path: "/categories/:slug",
                errorElement: <RouteProblem notFound={<CategoryNotFound />} />,
                loader: categoryDetailLoader,
                lazy: async () => ({ Component: (await import("./pages/categories/DetailPage")).default })
              },
              {
                path: "/collections/:slug",
                errorElement: <RouteProblem notFound={<CollectionNotFound />} />,
                loader: collectionDetailLoader,
                lazy: async () => ({ Component: (await import("./pages/collections/Page")).default })
              },
              {
                path: "/pages/:slug",
                loader: cmsPageLoader,
                lazy: async () => ({ Component: (await import("./pages/cms/Page")).default })
              },
              {
                path: "/journal",
                loader: journalLoader,
                lazy: async () => ({ Component: (await import("./pages/journal/Page")).default })
              },
              {
                path: "/journal/:slug",
                loader: articleLoader,
                lazy: async () => ({ Component: (await import("./pages/journal/ArticlePage")).default })
              },
              {
                path: "/search",
                loader: searchLoader,
                lazy: async () => ({ Component: (await import("./pages/search/Page")).default })
              },
              {
                path: "/finder",
                loader: finderLoader,
                // The answers are in the address, and the questions stay the same.
                shouldRevalidate: ({ currentUrl, nextUrl }) => currentUrl.pathname !== nextUrl.pathname,
                lazy: async () => ({ Component: (await import("./pages/finder/Page")).default })
              },
              {
                path: "/sets",
                loader: setsLoader,
                lazy: async () => ({ Component: (await import("./pages/sets/Page")).default })
              },
              {
                path: "/faqs",
                loader: faqsLoader,
                lazy: async () => ({ Component: (await import("./pages/faqs/Page")).default })
              },
              {
                path: "/delivery",
                loader: deliveryLoader,
                lazy: async () => ({ Component: (await import("./pages/delivery/Page")).default })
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
                path: "/gift-card",
                lazy: async () => ({ Component: (await import("./pages/gift-card/Page")).default })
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
                path: "/rate/:code",
                lazy: async () => ({ Component: (await import("./pages/rate/Page")).default })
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
              // "/sale" or "/eid", as people write in a banner: leads to the collection, category or page of
              // that name, and is a 404 when there is none.
              { path: "/:word", loader: shortAddressLoader, element: null },
              // Anything else can be a link of the owner's old platform, such as "/product/lawn-kurta". Without a
              // page of that name it is a branded 404 inside the normal header/footer, like above.
              { path: "*", loader: shortAddressLoader, element: null }
            ]
          }
        ]
      }
    ]
  }
];
