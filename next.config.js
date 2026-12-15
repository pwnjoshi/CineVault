const path = require('path');

const API_PORT = process.env.INTERNAL_API_PORT || '5000';
const isVercel = Boolean(process.env.VERCEL);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'archive.org' },
      { protocol: 'https', hostname: '*.us.archive.org' },
      { protocol: 'https', hostname: 'upload.wikimedia.org' },
      { protocol: 'https', hostname: 'images-assets.nasa.gov' },
      { protocol: 'https', hostname: 'www.loc.gov' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'img.clerk.com' }
    ]
  },
  webpack: (config) => {
    config.resolve.alias['@'] = path.resolve(__dirname, 'src');
    return config;
  },
  async rewrites() {
    if (isVercel) {
      return [
        { source: '/premiere', destination: '/premiere/index.html' }
      ];
    }
    return [
      { source: '/api/:path*', destination: `http://127.0.0.1:${API_PORT}/api/:path*` },
      { source: '/premiere', destination: `http://127.0.0.1:${API_PORT}/premiere/` },
      { source: '/premiere/:path*', destination: `http://127.0.0.1:${API_PORT}/premiere/:path*` }
    ];
  }
};
module.exports = nextConfig;
