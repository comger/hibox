/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@waterstation/shared'],
  experimental: {
    typedRoutes: false,
  },
  // Next.js dev server 把 /api/* 代理到后端 8787
  // 这样浏览器看到的全是同源 fetch，避免 CORS 问题
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:8787/api/:path*',
      },
      {
        source: '/exports/:path*',
        destination: 'http://localhost:8787/exports/:path*',
      },
    ];
  },
};

export default nextConfig;