import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: { "/**": ["./data/buildings/**/*.json"] },
};

export default nextConfig;
