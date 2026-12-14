import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // RSVPs must be read on every request. Leave Cache Components off so
  // attendee counts are never frozen into a prerendered shell.
  allowedDevOrigins: ["127.0.0.1"],
  serverExternalPackages: ["postgres", "@libsql/client"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [{ source: "/calendar.ics", destination: "/api/calendar" }];
  },
};

export default nextConfig;
