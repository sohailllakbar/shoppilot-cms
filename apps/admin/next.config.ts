import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @shoppilot/shared ships TypeScript source rather than a build step, so Next
  // has to compile it the same way it compiles this app's own files.
  transpilePackages: ["@shoppilot/shared"]
};

export default nextConfig;
