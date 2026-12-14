import { config } from "dotenv";
import { randomBytes, createHmac } from "node:crypto";
import { Pool } from "pg";
import type { BrowserContext } from "@playwright/test";

config({ path: [".env.local", ".env"], quiet: true });

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export const CODY = { email: "cody@example.com", name: "Cody Tester" };
export const PARTNER = { email: "partner@example.com", name: "Sam Partner" };
export const STRANGER = { email: "stranger@example.com", name: "Not Allowed" };

/** Wipes app data (keeps categories table re-seeded) so each test starts clean. */
export async function resetDb() {
  await pool.query(`truncate date_request, push_subscription, notification_pref, photo, completion, idea_category, idea, category, session, account, verification, "user" cascade`);
  await pool.query(`insert into category (name, emoji, color, sort_order) values
    ('Activity','🎳','tangerine',0), ('Food spot','🍜','tomato',1), ('Photography','📸','sky',2), ('Chill night','🕯️','lilac',3)`);
}

async function ensureUser(u: { email: string; name: string }): Promise<string> {
  const found = await pool.query(`select id from "user" where email = $1`, [u.email]);
  if (found.rows[0]) return found.rows[0].id;
  const res = await pool.query(`insert into "user" (name, email, email_verified) values ($1, $2, true) returning id`, [u.name, u.email]);
  return res.rows[0].id;
}

/** Creates a session row and puts the signed Better Auth cookie in the browser context. */
export async function signInAs(context: BrowserContext, u: { email: string; name: string }) {
  const userId = await ensureUser(u);
  const token = randomBytes(24).toString("hex");
  await pool.query(`insert into session (token, user_id, expires_at) values ($1, $2, now() + interval '7 days')`, [token, userId]);
  const signature = createHmac("sha256", process.env.BETTER_AUTH_SECRET!).update(token).digest("base64");
  await context.addCookies([
    {
      name: "better-auth.session_token",
      value: encodeURIComponent(`${token}.${signature}`),
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  return userId;
}
