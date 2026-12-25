import { useEffect, type ReactNode } from "react";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { useDocumentMeta } from "../lib/useDocumentMeta";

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
  useDocumentMeta({ title: "Page did not load", noindex: true });

  // A full reload, so the header and footer recover too. It happens by itself when a phone gets its signal back.
  const reload = () => window.location.reload();
  useEffect(() => {
    window.addEventListener("online", reload);
    return () => window.removeEventListener("online", reload);
  }, []);

  return (
    <section role="alert" className="bg-white px-4 py-16 text-center sm:py-24">
      <h1 className="text-2xl font-semibold text-slate-950 sm:text-3xl">This page did not load</h1>
      <p className="mx-auto mt-3 max-w-md text-base leading-7 text-slate-600">We could not reach the store just now. Check your connection, or try again in a moment. Anything in your bag is safe.</p>
      <button type="button" onClick={reload} className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover">Try again</button>
    </section>
  );
}
