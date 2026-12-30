import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
        pathname: '/storage/v1/**',
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  outputFileTracingIncludes: {
    '/api/scrape': ['../../node_modules/@sparticuz/chromium/bin/**/*'],
    '/api/event': ['../../node_modules/@sparticuz/chromium/bin/**/*'],
  },
}

export default nextConfig
