import type { NextConfig } from "next";
import { resolve } from "node:path";

const config: NextConfig = {
  // The workspace packages ship TypeScript source.
  transpilePackages: ["@epicquest/core", "@epicquest/db", "@epicquest/shared"],
  // libSQL loads a native SQLite binding, so keep it out of the bundle.
  serverExternalPackages: ["@libsql/client", "libsql"],
  poweredByHeader: false,
  turbopack: { root: resolve(process.cwd(), "../..") },
};

export default config;
