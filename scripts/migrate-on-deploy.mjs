// Runs database migrations as part of a Vercel production build, so schema
// changes reach Neon without anyone running `npm run db:migrate` by hand.
// Skipped everywhere else (local builds, CI, preview deploys).
import { execSync } from "node:child_process";

if (process.env.VERCEL_ENV !== "production") {
  console.log("migrate-on-deploy: not a Vercel production build, skipping migrations");
} else if (!process.env.DATABASE_URL) {
  console.error("migrate-on-deploy: DATABASE_URL is not set for Production builds");
  process.exit(1);
} else {
  console.log("migrate-on-deploy: applying migrations");
  execSync("npx drizzle-kit migrate", { stdio: "inherit" });
}
