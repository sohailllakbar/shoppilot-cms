import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveStoreSlugFromHost, storeSlugHeaderName } from "./app/lib/store-slug";

export function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const slug = resolveStoreSlugFromHost(host);

  if (!slug) {
    return NextResponse.next();
  }

  const headers = new Headers(request.headers);
  headers.set(storeSlugHeaderName, slug);

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
