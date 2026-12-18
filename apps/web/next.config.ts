import type { NextConfig } from "next";
import { resolve } from "node:path";

const config: NextConfig = {
  // The workspace packages ship TypeScript source.
  transpilePackages: ["@epicquest/core", "@epicquest/db", "@epicquest/shared"],
  // libSQL loads a native SQLite binding, so keep it out of the bundle.
  serverExternalPackages: ["@libsql/client", "libsql"],
  poweredByHeader: false,
  turbopack: { root: resolve(process.cwd(), "../..") },
  // Migrations run on startup (src/instrumentation.ts) and are read from disk,
  // so serverless bundles must ship them. The workspace file lets the server
  // find the repo root at runtime.
  outputFileTracingIncludes: {
    "/**": ["../../packages/db/migrations/**/*", "../../pnpm-workspace.yaml"],
    // Avatar art, stacked into pictures by /api/avatar.
    "/api/avatar/**": ["../../art/avatar/little/**/*"],
  },
  // The service worker must never be cached by the browser, or updates stall.
  headers: async () => [
    {
      source: "/sw.js",
      headers: [
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        { key: "Content-Type", value: "application/javascript; charset=utf-8" },
      ],
    },
  ],
};

export default config;
