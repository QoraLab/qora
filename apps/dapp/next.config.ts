import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@qora/sdk"],
  reactStrictMode: true,
  // Old name of the ColdNotes page.
  redirects: async () => [{ source: "/vouchers", destination: "/coldnotes", permanent: true }],
};

export default nextConfig;
