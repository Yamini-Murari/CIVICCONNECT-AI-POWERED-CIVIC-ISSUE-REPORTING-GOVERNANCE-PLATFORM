const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:5000'
).replace(/\/$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  allowedDevOrigins: [
    '10.123.212.8',
    '192.168.55.105',
    '192.168.68.107',
    '192.168.56.1',
    'localhost',
    '0.0.0.0',
    '*.ngrok-free.app',
    '*.ngrok.io',
  ],
  async rewrites() {
    return [
      {
        source: '/socket.io',
        destination: `${API_URL}/socket.io`,
      },
      {
        source: '/socket.io/',
        destination: `${API_URL}/socket.io/`,
      },
      {
        source: '/socket.io/:path*',
        destination: `${API_URL}/socket.io/:path*`,
      },
    ];
  },
};

// Auth gate: `src/proxy.js` with a narrow `config.matcher` (dashboard prefixes only).

export default nextConfig;
