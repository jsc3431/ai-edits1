// Admin access uses a bearer token rather than cookies, so allowing preview origins
// never lets a foreign page borrow an existing login.
const ALLOWED_ORIGIN_PATTERNS = [
  "(?<allowedOrigin>https://jscaiedits7956\\.pinet\\.com)",
  "(?<allowedOrigin>https://demo-[a-z0-9]+\\.vusercontent\\.net)",
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    return ALLOWED_ORIGIN_PATTERNS.map((pattern) => ({
      source: "/api/:path*",
      has: [{ type: "header", key: "origin", value: pattern }],
      headers: [
        { key: "Access-Control-Allow-Origin", value: ":allowedOrigin" },
        { key: "Access-Control-Allow-Methods", value: "GET, POST, DELETE, PATCH, OPTIONS" },
        { key: "Access-Control-Allow-Headers", value: "Content-Type, Authorization, x-admin-request" },
        { key: "Access-Control-Max-Age", value: "86400" },
        { key: "Vary", value: "Origin" },
      ],
    }))
  },
}

export default nextConfig
