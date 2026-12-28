import { t } from "@shoppilot/shared";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { pageAddress } from "../lib/language";
import { EmptyNote } from "./EmptyNote";

/**
 * Last-resort screen for anything a route throws that no page handles itself. Customers see a calm
 * message and a way forward instead of the router's developer error page.
 */
export default function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <main className="grid min-h-dvh place-items-center bg-page">
      <EmptyNote level={1} icon={notFound ? "search" : "alert"} title={notFound ? t("We could not find that page") : t("This page did not load")} text={notFound ? t("It may have moved, or it is no longer here.") : t("Please try again. If it keeps happening, come back in a few minutes.")}>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <a href={pageAddress("/")} className="btn btn-primary">{t("Go to the home page")}</a>
          {notFound ? null : <button type="button" onClick={() => window.location.reload()} className="btn btn-outline">{t("Try again")}</button>}
        </div>
      </EmptyNote>
    </main>
  );
}
