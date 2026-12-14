import type { NextConfig } from "next";

const staticPreview = process.env.STATIC_PREVIEW === "1";

const nextConfig: NextConfig = {
  // RSVPs must be read on every request. Leave Cache Components off so
  // attendee counts are never frozen into a prerendered shell.
  allowedDevOrigins: ["127.0.0.1"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "pbs.twimg.com" },
      { protocol: "https", hostname: "unavatar.io" },
    ],
  },
  serverExternalPackages: ["postgres", "@libsql/client"],
  ...(staticPreview
    ? {
        output: "export" as const,
        basePath: "/aniclub",
        trailingSlash: true,
      }
    : {}),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  ...(staticPreview
    ? {}
    : {
        async rewrites() {
          return [{ source: "/calendar.ics", destination: "/api/calendar" }];
        },
      }),
};

export default nextConfig;
