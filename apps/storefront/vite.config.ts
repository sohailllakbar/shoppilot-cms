import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  server: {
    port: 3000,
    // Allow *.localhost subdomains (e.g. client1.localhost:3000) so local
    // multi-tenant testing works the same way it did behind Next middleware.
    allowedHosts: true
  },
  build: {
    outDir: "dist",
    sourcemap: true,
    copyPublicDir: !isSsrBuild
  },
  // The store's web server brings its packages along, so it runs without node_modules.
  ...(isSsrBuild ? { ssr: { noExternal: true as const }, define: { "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV ?? "production") } } : {})
}));
