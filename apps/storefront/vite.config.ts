import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // Allow *.localhost subdomains (e.g. client1.localhost:3000) so local
    // multi-tenant testing works the same way it did behind Next middleware.
    allowedHosts: true
  },
  build: {
    outDir: "dist",
    sourcemap: true
  }
});
