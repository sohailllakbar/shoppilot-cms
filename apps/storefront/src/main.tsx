import { StrictMode, useEffect } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { applyLook } from "./lib/look";
import { appReadyEvent, readFirstAnswers } from "./lib/firstAnswers";
import { routes } from "./router";
import "./index.css";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/bodoni-moda";
import "@fontsource-variable/inter";
import "@fontsource-variable/montserrat";
import "@fontsource-variable/dm-sans";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element #root was not found in index.html");
}

// A followed link or typed address opens at the top. Only reload and Back keep the old position.
const [navigationEntry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
if (navigationEntry?.type === "navigate") window.sessionStorage.removeItem("react-router-scroll-positions");

function App({ router }: { router: ReturnType<typeof createBrowserRouter> }) {
  useEffect(() => void window.dispatchEvent(new Event(appReadyEvent)), []);
  return <RouterProvider router={router} />;
}

/** Server drawing leaves out what comes later, such as related products. That is planned, so no error in the console. */
const isLeftOut = (error: unknown) => error instanceof Error && /#419|could not finish this Suspense/.test(error.message);

const start = () => {
  // Loads the settings right away, so a closed store shows its message instead of flashing the shop first.
  applyLook();
  const router = createBrowserRouter(routes);
  const app = (
    <StrictMode>
      <App router={router} />
    </StrictMode>
  );

  // The store's server already drew this page (server/draw.tsx), with the answers that came along. The app
  // takes that page over once its own code and data are ready, and until then the shopper simply sees it.
  if (rootElement.hasAttribute("data-drawn") && Object.keys(readFirstAnswers()).length) {
    const takeOver = () =>
      hydrateRoot(rootElement, app, {
        onRecoverableError: (error) => {
          if (!isLeftOut(error)) console.error(error);
        }
      });
    if (router.state.initialized) takeOver();
    else {
      const stop = router.subscribe(({ initialized }) => {
        if (!initialized) return;
        stop();
        takeOver();
      });
    }
  } else {
    createRoot(rootElement).render(app);
  }
};

// The owner looks at a design before it is put on. Shoppers never load the code for it.
const design = window.location.pathname === "/" ? new URLSearchParams(window.location.search).get("design") : null;
if (design) {
  // The server drew the store as it is now.
  rootElement.replaceChildren();
  rootElement.removeAttribute("data-drawn");
  void import("./lib/triedDesign").then(({ tryOn }) => tryOn(design)).finally(start);
} else {
  start();
}
