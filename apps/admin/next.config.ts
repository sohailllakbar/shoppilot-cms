import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @shoppilot/shared ships TypeScript source rather than a build step, so Next
  // has to compile it the same way it compiles this app's own files.
  transpilePackages: ["@shoppilot/shared"],
  // Pages that became one screen. Bookmarks keep working.
  redirects: async () =>
    ["/site-builder", "/site-builder/home", "/page-builder/home", "/banners"].map((source) => ({ source, destination: "/website-builder", permanent: false }))
};

export default nextConfig;
