/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // 直接消费 workspace 内的 TS 源码包，避免每次改组件都要先 build
  transpilePackages: ['@ai-lowcode/screen-core', '@ai-lowcode/screen-kit'],
  experimental: {
    scrollRestoration: true,
  },
}

module.exports = nextConfig
