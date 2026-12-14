// Sentry managed tunnel: browser events are relayed through our own domain so
// ad blockers do not drop them. Committed (instead of generated at build time
// on Vercel) so it is type-checked like the rest of the app.
export { POST } from "@sentry/nextjs/tunnel";
