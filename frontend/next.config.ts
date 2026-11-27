import path from "path";
import type { NextConfig } from "next";

const API_GATEWAY_URL = process.env.API_GATEWAY_URL || "http://localhost:8080";

const nextConfig: NextConfig = {
  // A stray package-lock.json in the user's home folder made Next treat the whole home folder as the root.
  outputFileTracingRoot: path.join(__dirname),
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${API_GATEWAY_URL}/api/v1/:path*` }];
  },
};

export default nextConfig;
