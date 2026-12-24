import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { applyBrandColors } from "./lib/brand";
import { router } from "./router";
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

// Loads the settings right away, so a closed store shows its message instead of flashing the shop first.
applyBrandColors();

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
