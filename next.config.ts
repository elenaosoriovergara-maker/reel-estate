import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/**": ["./data/buildings/**/*.json", "./data/live/**/*.json", "./data/raw/cache/**/*.json"],
  },
};

export default nextConfig;
