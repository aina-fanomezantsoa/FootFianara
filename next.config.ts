import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Photo du hero : next/image la sert en WebP ; limité à notre compte Cloudinary.
  images: {
    remotePatterns: [
      new URL(
        `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME ?? "_"}/image/upload/**`,
      ),
    ],
  },
  // Formulaire club : logo + photo d'équipe de 2 Mo chacun, plus la marge multipart.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
