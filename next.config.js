const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");
module.exports = (phase) => ({
  ...(phase === PHASE_DEVELOPMENT_SERVER
    ? {
        allowedDevOrigins: ["127.0.0.1"],
        async redirects() {
          return [{ source: "/", destination: "/fr/", permanent: false }];
        },
      }
    : {
        output: "export",
        // Export the TSX and JSX pages only. The Node server owns /api in production.
        pageExtensions: ["tsx", "jsx"],
      }),
  outputFileTracingRoot: __dirname,
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
  experimental: { cpus: 3 },
});
