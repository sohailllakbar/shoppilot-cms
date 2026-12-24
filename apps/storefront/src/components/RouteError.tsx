import { isRouteErrorResponse, useRouteError } from "react-router-dom";

/**
 * Last-resort screen for anything a route throws that no page handles itself. Customers see a calm
 * message and a way forward instead of the router's developer error page.
 */
export default function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <main className="grid min-h-screen place-items-center bg-[#f6f7f9] px-4 py-16 text-center">
      <div className="max-w-md rounded-3xl border border-[#e8dfd2] bg-white p-8 shadow-[0_20px_60px_rgba(69,48,27,0.08)] sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">{notFound ? "Page not found" : "Something went wrong"}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-slate-950">{notFound ? "We couldn't find that page" : "This page didn't load"}</h1>
        <p className="mt-4 text-sm leading-6 text-slate-600">
          {notFound ? "It may have moved or no longer exists." : "Please try again. If it keeps happening, come back in a few minutes."}
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <a href="/" className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-brand px-6 text-sm font-bold text-on-brand transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20">Back to home</a>
          {notFound ? null : (
            <button type="button" onClick={() => window.location.reload()} className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 text-sm font-bold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
              Try again
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
