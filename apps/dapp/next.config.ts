import type { NextConfig } from "next";

const isExport = process.env.QORA_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(isExport ? { output: "export" as const, trailingSlash: true, images: { unoptimized: true } } : {}),
  transpilePackages: ["@qora/sdk"],
  reactStrictMode: true,
  // Old name of the ColdNotes page (not available in a static export).
  ...(isExport ? {} : { redirects: async () => [{ source: "/vouchers", destination: "/coldnotes", permanent: true }] }),
};

export default nextConfig;
