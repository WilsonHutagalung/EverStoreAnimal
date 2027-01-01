// Konfigurasi OpenNext untuk Cloudflare Workers
// Pasang paket saat siap deploy ke Cloudflare:
// npm install -D @opennextjs/cloudflare wrangler
//
// Setelah terpasang, ganti isi file ini dengan:
// import { defineCloudflareConfig } from "@opennextjs/cloudflare";
// export default defineCloudflareConfig({});

const openNextConfig = {
  default: {
    override: {
      wrapper: "cloudflare-node",
      converter: "edge",
      proxyExternalRequest: "fetch",
    },
  },
  edgeExternals: ["node:crypto"],
};

export default openNextConfig;
