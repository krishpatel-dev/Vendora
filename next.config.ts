import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Use standalone bundle for Docker/local Node servers, and native output on Vercel
  ...(process.env.VERCEL ? {} : { output: "standalone" as const }),
  images: {
    unoptimized: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
