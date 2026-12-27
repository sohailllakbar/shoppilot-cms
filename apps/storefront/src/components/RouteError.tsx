import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { EmptyNote } from "./EmptyNote";

/**
 * Last-resort screen for anything a route throws that no page handles itself. Customers see a calm
 * message and a way forward instead of the router's developer error page.
 */
export default function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <main className="grid min-h-dvh place-items-center bg-white">
      <EmptyNote level={1} icon={notFound ? "search" : "alert"} title={notFound ? "We could not find that page" : "This page did not load"} text={notFound ? "It may have moved, or it is no longer here." : "Please try again. If it keeps happening, come back in a few minutes."}>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <a href="/" className="btn btn-primary">Go to the home page</a>
          {notFound ? null : <button type="button" onClick={() => window.location.reload()} className="btn btn-outline">Try again</button>}
        </div>
      </EmptyNote>
    </main>
  );
}
