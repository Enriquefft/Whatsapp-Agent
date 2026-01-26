import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["whatsagent"],
  serverExternalPackages: ["better-sqlite3"],
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Externalize bun:sqlite for server-side builds
      config.externals = config.externals || [];
      if (Array.isArray(config.externals)) {
        config.externals.push("bun:sqlite");
      }
    }
    return config;
  },
};

export default nextConfig;
