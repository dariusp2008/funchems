/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      { source: "/admindb", destination: "/Admin-Dashboard.dc.html" },
    ];
  },
  async redirects() {
    return [
      { source: "/Admin-Dashboard.dc.html", destination: "/admindb", permanent: true },
      { source: "/", destination: "/Funchems.dc.html", permanent: false },
    ];
  },
};

module.exports = nextConfig;
