import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: "/junseo/admin", destination: "/admin", permanent: true },
      { source: "/dohee/admin", destination: "/admin", permanent: true },
      { source: "/minjae/admin", destination: "/admin", permanent: true },
      { source: "/woosung/admin", destination: "/admin", permanent: true },
    ];
  },
};

export default nextConfig;
