// Next.js loads this configuration as CommonJS.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { withSentryConfig } = require("@sentry/nextjs/config");

/** @type {import('next').NextConfig} */
const baseSecurityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    // Allow microphone on same-origin for Web Speech voice dictation; block unused sensors.
    value: "camera=(), geolocation=(), payment=(), usb=(), microphone=(self)",
  },
];

const strictFrameHeaders = [
  ...baseSecurityHeaders,
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  },
];

const residentPortalEmbedHeaders = [
  ...baseSecurityHeaders,
  {
    key: "Content-Security-Policy",
    // Allow HOA websites over HTTPS (and localhost dev) to embed /c/[slug]?embed=1.
    value: "frame-ancestors https: http://localhost:*; base-uri 'self'; form-action 'self'",
  },
];

const nextConfig = {
  turbopack: {
    root: __dirname,
  },
  async headers() {
    return [
      {
        source: "/((?!c(?:/|$)).*)",
        headers: strictFrameHeaders,
      },
      {
        source: "/c/:path*",
        missing: [{ type: "query", key: "embed", value: "1" }],
        headers: strictFrameHeaders,
      },
      {
        source: "/c/:path*",
        has: [{ type: "query", key: "embed", value: "1" }],
        headers: residentPortalEmbedHeaders,
      },
    ];
  },
};

module.exports = withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
});
