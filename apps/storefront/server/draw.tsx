import { brandCssVariables, brandPalette } from "@shoppilot/shared";
import { AsyncLocalStorage } from "node:async_hooks";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router-dom";
import { firstAnswersId, type FirstAnswers } from "../src/lib/firstAnswers";
import { setDrawing, type Drawing, type SiteSettings } from "../src/lib/storefront";
import { routes } from "../src/router";

// Several shoppers, also of different stores, are served at the same moment. Each page only sees its own answers.
const drawing = new AsyncLocalStorage<Drawing>();
setDrawing(() => drawing.getStore());

const { query, dataRoutes } = createStaticHandler(routes);
const patienceMs = 1000;

/** Loads the code of every page, so the first shopper after a start does not have to wait for it. */
export const loadPages = async (pages = routes): Promise<void> => {
  await Promise.all(pages.flatMap((page) => [typeof page.lazy === "function" ? page.lazy() : undefined, page.children ? loadPages(page.children) : undefined]));
};

/** The page's HTML, or null when it cannot be drawn. The shopper's browser then draws it, as it does with every next page. */
export const drawPage = (address: string, page: Drawing): Promise<string | null> =>
  drawing.run(page, async () => {
    let timer: NodeJS.Timeout | undefined;
    try {
      // Every answer is already here. Waiting longer means the page asked for something it did not get.
      const tooLate = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("It asks for more than src/lib/firstAnswers.ts lists.")), patienceMs);
      });
      const context = await Promise.race([query(new Request(`${page.origin}${address}`)), tooLate]);
      if (context instanceof Response || context.errors) return null;
      return renderToString(
        <StrictMode>
          <StaticRouterProvider router={createStaticRouter(dataRoutes, context)} context={context} hydrate={false} />
        </StrictMode>
      );
    } catch (error) {
      console.error(`Could not draw ${address}:`, error);
      return null;
    } finally {
      clearTimeout(timer);
    }
  });

/** The store's own colours, so the page does not start in the standard ones. */
const brandStyle = (answers: Record<string, unknown>) => {
  const { primaryColor, secondaryColor } = (answers["/api/settings"] as { settings?: SiteSettings } | undefined)?.settings ?? {};
  if (!primaryColor && !secondaryColor) return "";
  const css = Object.entries(brandCssVariables(brandPalette(primaryColor, secondaryColor))).map(([name, value]) => `${name}:${value}`);
  return `<style>:root{${css.join(";").replace(/</g, "")}}</style>`;
};

/** Puts into index.html what the page needs first: links to its code, the drawn page, and its data for the app (src/lib/firstAnswers.ts). */
export const fillPage = (indexHtml: string, answers: Record<string, unknown>, codeFiles: string[], drawn: string | null) => {
  const head = [brandStyle(answers), ...codeFiles.map((file) => `<link rel="modulepreload" crossorigin fetchpriority="low" href="/${file}" />`)].filter(Boolean).join("\n    ");
  const content: FirstAnswers = { at: Date.now(), answers };
  // "<" is escaped so that no text from the store can close the script.
  const data = `<script type="application/json" id="${firstAnswersId}">${JSON.stringify(content).replace(/</g, "\\u003c")}</script>`;
  const html = drawn ? indexHtml.replace(/<div id="root">[\s\S]*<!-- end of the first look -->\s*<\/div>/, () => `<div id="root" data-drawn>${drawn}</div>`) : indexHtml;
  // The shopper sees the page without the app, so its code may not hold up the photos.
  const start = drawn ? html.replace(/<script type="module"/g, '<script type="module" fetchpriority="low"') : html;
  return start.replace("</head>", () => `  ${head}\n  </head>`).replace(/<\/body>(?![\s\S]*<\/body>)/, () => `  ${data}\n  </body>`);
};
