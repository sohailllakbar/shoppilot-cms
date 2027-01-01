import { dressCssVariables, inShopperLanguage, storeLook, t, wordsLanguage, type StoreDress } from "@shoppilot/shared";
import { AsyncLocalStorage } from "node:async_hooks";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router-dom";
import { appReadyEvent, firstAnswersId, type FirstAnswers } from "../src/lib/firstAnswers";
import { setPageLanguage } from "../src/lib/language";
import { setDrawing, type Drawing } from "../src/lib/storefront";
import { routes } from "../src/router";
import type { SeoPage } from "./html";

// Several shoppers, also of different stores, are served at the same moment. Each page only sees its own answers.
const drawing = new AsyncLocalStorage<Drawing>();
setDrawing(() => drawing.getStore());
setPageLanguage(() => drawing.getStore()?.language, () => drawing.getStore()?.words);

const handlers = new Map<string, ReturnType<typeof createStaticHandler>>();
const handlerFor = (prefix: string) => {
  const handler = handlers.get(prefix) ?? createStaticHandler(routes, prefix ? { basename: prefix } : undefined);
  handlers.set(prefix, handler);
  return handler;
};
const patienceMs = 1000;

/** Loads the code of every page, so the first shopper after a start does not have to wait for it. */
export const loadPages = async (pages = routes): Promise<void> => {
  await Promise.all(pages.flatMap((page) => [typeof page.lazy === "function" ? page.lazy() : undefined, page.children ? loadPages(page.children) : undefined]));
};

/** The answers with the owner's texts in the language of this page. In English they stay as they were written. */
export const translateAnswers = (page: Drawing) => drawing.run(page, () => (wordsLanguage() === "en" ? page.answers : inShopperLanguage(page.answers)));

/** What search engines read, in the language of this page. The API sends the owner's words in it already, and the shop's own are here. */
export const translateSeo = (seo: SeoPage, page: Drawing): SeoPage =>
  drawing.run(page, () => {
    const name = seo.titleStart;
    if (!page.words || !name) return seo;
    const usual: Record<string, string> = {
      [`Browse products in ${name}`]: t("Browse products in {name}", { name }),
      [`Browse ${name}`]: t("Browse {name}", { name }),
      [`Read ${name}.`]: t("Read {title}.", { title: name })
    };
    return { ...seo, title: `${t(name)} | ${seo.storeName}`, description: usual[seo.description] ?? seo.description };
  });

/** The page's HTML, or null when it cannot be drawn. The shopper's browser then draws it, as it does with every next page. */
export const drawPage = (address: string, page: Drawing): Promise<string | null> =>
  drawing.run(page, async () => {
    let timer: NodeJS.Timeout | undefined;
    const { query, dataRoutes } = handlerFor(page.language.prefix);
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

const dressOf = (answers: Record<string, unknown>) => (answers["/api/settings"] as { settings?: StoreDress } | undefined)?.settings;

/** The store's own look and colours, so the page does not start in the standard ones. */
const lookStyle = (dress: StoreDress) => {
  const css = Object.entries(dressCssVariables(dress)).map(([name, value]) => `${name}:${value}`);
  return `<style>:root{${css.join(";").replace(/</g, "")}}</style>`;
};

const photoPatienceMs = 1200;

/**
 * Runs in the shopper's browser, between the drawn page and the app.
 *
 * Everything comes to a phone through one narrow pipe. The page is already drawn, so its main photo goes first
 * and `files`, the app's code, follow: when the photo is there, at the first touch or key, or when it takes too long.
 *
 * A button that is tapped before the app can answer is remembered, and pressed again once the app is ready.
 * Links, and forms that lead to an address, work without the app.
 */
const beforeTheApp = `function (files, patienceMs) {
  var photo = document.querySelector('img[fetchpriority="high"]'), isStarted = false, isReady = false, tapped = null;
  function start() {
    if (isStarted) return;
    isStarted = true;
    files.forEach(function (file, index) {
      var tag = document.createElement(index ? "link" : "script");
      tag.crossOrigin = "";
      if (index) { tag.rel = "modulepreload"; tag.href = file; } else { tag.type = "module"; tag.src = file; }
      document.head.appendChild(tag);
    });
  }
  document.addEventListener("click", function (event) {
    var button = !isReady && event.target.closest && event.target.closest("#root button");
    if (!button || (button.type === "submit" && button.form && button.form.hasAttribute("action"))) return;
    event.preventDefault();
    if (tapped) tapped.style.opacity = "";
    tapped = button;
    button.style.opacity = "0.6";
  }, true);
  addEventListener("${appReadyEvent}", function () {
    isReady = true;
    if (!tapped) return;
    tapped.style.opacity = "";
    if (tapped.isConnected) tapped.click();
  }, { once: true });
  if (!photo || photo.complete) return start();
  photo.addEventListener("load", start);
  photo.addEventListener("error", start);
  addEventListener("pointerdown", start, { once: true, passive: true });
  addEventListener("keydown", start, { once: true });
  setTimeout(start, patienceMs);
}`.replace(/\n\s*/g, " ");

/** Puts into index.html what the page needs first: links to its code, the drawn page, and its data for the app (src/lib/firstAnswers.ts). */
export const fillPage = (indexHtml: string, answers: Record<string, unknown>, codeFiles: string[], drawn: string | null, words?: Record<string, string>) => {
  const app = /<script type="module"[^>]*\ssrc="([^"]+)"[^>]*><\/script>/;
  const appFile = drawn && /<img[^>]*fetchpriority="high"/i.test(drawn) ? app.exec(indexHtml)?.[1] : undefined;
  const preloads = appFile ? [] : codeFiles.map((file) => `<link rel="modulepreload" crossorigin fetchpriority="low" href="/${file}" />`);
  const dress = dressOf(answers);
  const head = [dress ? lookStyle(dress) : "", ...preloads].filter(Boolean).join("\n    ");
  const content: FirstAnswers = { at: Date.now(), answers, ...(words && Object.keys(words).length ? { words } : {}) };
  // "<" is escaped so that no text from the store can close the script.
  const data = `<script type="application/json" id="${firstAnswersId}">${JSON.stringify(content).replace(/</g, "\\u003c")}</script>`;
  const html = drawn ? indexHtml.replace(/<div id="root">[\s\S]*<!-- end of the first look -->\s*<\/div>/, () => `<div id="root" data-drawn>${drawn}</div>`) : indexHtml;
  // The shopper sees the page without the app, so its code may not hold up the photos.
  const start = appFile ? html.replace(app, "") : drawn ? html.replace(/<script type="module"/g, '<script type="module" fetchpriority="low"') : html;
  const code = drawn ? `<script>(${beforeTheApp})(${JSON.stringify(appFile ? [appFile, ...codeFiles.map((file) => `/${file}`)] : [])}, ${photoPatienceMs})</script>` : "";
  const coloured = dress ? start.replace(/(<meta name="theme-color" content=")[^"]*/, `$1${storeLook(dress.storeLook).colours.page}`) : start;
  return coloured.replace("</head>", () => `  ${head}\n  </head>`).replace(/<\/body>(?![\s\S]*<\/body>)/, () => `  ${data}${code}\n  </body>`);
};
