import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  // @ts-ignore - Turbopack root configuration
  turbopack: {
    root: process.cwd(),
  }
};

export default nextConfig;
