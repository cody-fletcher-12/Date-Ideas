import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/db";
import { isAllowedEmail } from "@/lib/allowlist";

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  advanced: {
    database: { generateId: "uuid" },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      prompt: "select_account",
    },
  },
  session: {
    // Stay signed in on the phones for a long time.
    expiresIn: 60 * 60 * 24 * 90,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  user: {
    additionalFields: {
      displayName: { type: "string", required: false, input: false },
      color: { type: "string", required: false, input: false },
      phone: { type: "string", required: false, input: false },
      requestTemplate: { type: "string", required: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!isAllowedEmail(user.email)) {
            throw new APIError("FORBIDDEN", { message: "not_allowed" });
          }
          return { data: user };
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          // Re-check on every sign-in, so removing an email from
          // ALLOWED_EMAILS locks that person out too.
          const u = await db.query.user.findFirst({
            where: (t, { eq }) => eq(t.id, session.userId),
            columns: { email: true },
          });
          if (!isAllowedEmail(u?.email)) {
            throw new APIError("FORBIDDEN", { message: "not_allowed" });
          }
          return { data: session };
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
