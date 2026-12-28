import { t } from "@shoppilot/shared";
import { useEffect, type ReactNode } from "react";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { useDocumentMeta } from "../lib/useDocumentMeta";
import { EmptyNote } from "./EmptyNote";

/**
 * Error screen for pages inside the normal header and footer. A page that does not exist gets its own
 * "not found" view; anything else means the store could not be reached, which must never look like
 * a missing product or an empty shop.
 */
export function RouteProblem({ notFound }: { notFound: ReactNode }) {
  const error = useRouteError();
  return isRouteErrorResponse(error) && error.status === 404 ? notFound : <LoadFailedView />;
}

function LoadFailedView() {
  useDocumentMeta({ title: t("Page did not load"), noindex: true });

  // A full reload, so the header and footer recover too. It happens by itself when a phone gets its signal back.
  const reload = () => window.location.reload();
  useEffect(() => {
    window.addEventListener("online", reload);
    return () => window.removeEventListener("online", reload);
  }, []);

  return (
    <div role="alert">
      <EmptyNote level={1} icon="alert" title={t("This page did not load")} text={t("We could not reach the store just now. Check your connection, or try again in a moment. Anything in your bag is safe.")}>
        <button type="button" onClick={reload} className="btn btn-primary">{t("Try again")}</button>
      </EmptyNote>
    </div>
  );
}
