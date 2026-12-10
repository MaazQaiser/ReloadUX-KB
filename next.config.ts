import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // e2e runs its own dev server beside yours; a separate build folder keeps them apart.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  cacheComponents: true,
  // PGlite loads WASM and data files from its own package folder; bundling it would break those paths.
  serverExternalPackages: ["@electric-sql/pglite", "@electric-sql/pglite-pgvector"],
  partialPrefetching: true,
  experimental: {
    // Going back to a page seen in the last 30 s reuses it instead of asking the
    // server again; saving through a server action clears this at once.
    staleTimes: { dynamic: 30 },
  },
  // Google sign-in opens a popup. This lets that popup call back into the page;
  // otherwise Chrome reports that Cross-Origin-Opener-Policy would block window.closed.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
