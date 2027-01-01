import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: ["192.168.56.1", "localhost", "127.0.0.1"],
  images: {
    // Disarankan untuk deployment Cloudflare Workers via OpenNext
    // karena optimizer bawaan Next.js tidak aktif tanpa Image Binding.
    unoptimized: true,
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
