/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    // We validate types with npm run build
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
