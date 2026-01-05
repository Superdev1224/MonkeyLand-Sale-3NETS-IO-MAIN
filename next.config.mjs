/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true, // ✅ Add this
  reactStrictMode: true,
  images: {
    unoptimized: true, // 👈 This disables built-in image optimization
  },
};

export default nextConfig;
