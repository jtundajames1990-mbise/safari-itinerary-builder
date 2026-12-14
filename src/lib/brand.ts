export const MARKETPLACE_BRAND = {
  name: "Things To Do and Safaris",
  descriptor: "Marketplace",
  fullName: "Things To Do and Safaris Marketplace",
  logoPath: "/brand/things-to-do-and-safaris.png",
  tagline: "Curated journeys · Verified tour operators",
} as const;

export function appBaseUrl(): string {
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  return (process.env.APP_URL ?? (vercelHost ? `https://${vercelHost}` : "http://localhost:3000")).replace(/\/$/, "");
}
