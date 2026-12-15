import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { CostLevel } from "@/lib/constants";
import type { IdeaList } from "@/lib/filters";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* ------------------------------------------------------------------ */
/* Better Auth tables (user, session, account, verification)           */
/* ------------------------------------------------------------------ */

export const user = pgTable("user", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  // App fields (Better Auth additionalFields)
  displayName: text("display_name"),
  color: text("color"),
  phone: text("phone"),
  requestTemplate: text("request_template"),
});

export const session = pgTable(
  "session",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/* ------------------------------------------------------------------ */
/* App tables                                                          */
/* ------------------------------------------------------------------ */

export const category = pgTable("category", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  emoji: text("emoji"),
  color: text("color"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdBy: uuid("created_by").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: createdAt(),
});


export const idea = pgTable(
  "idea",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    description: text("description"),
    costLevel: text("cost_level").$type<CostLevel>(),
    estCost: numeric("est_cost", { precision: 10, scale: 2 }),
    locationName: text("location_name"),
    address: text("address"),
    mapsUrl: text("maps_url"),
    linkUrl: text("link_url"),
    /** Which list the idea lives on: the everyday date jar or the big-ticket bucket list. */
    list: text("list").$type<IdeaList>().notNull().default("jar"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => user.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    check("idea_list_check", sql`${t.list} in ('jar','bucket')`),
    check(
      "idea_cost_level_check",
      sql`${t.costLevel} in ('free','cheap','moderate','splurge')`,
    ),
    index("idea_created_at_idx")
      .on(t.createdAt.desc())
      .where(sql`${t.deletedAt} is null`),
  ],
);

export const ideaCategory = pgTable(
  "idea_category",
  {
    ideaId: uuid("idea_id")
      .notNull()
      .references(() => idea.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => category.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.ideaId, t.categoryId] }),
    index("idea_category_category_id_idx").on(t.categoryId),
  ],
);

export const completion = pgTable(
  "completion",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ideaId: uuid("idea_id")
      .notNull()
      .references(() => idea.id, { onDelete: "cascade" }),
    doneOn: date("done_on").notNull(),
    rating: smallint("rating"),
    notes: text("notes"),
    markedBy: uuid("marked_by")
      .notNull()
      .references(() => user.id),
    createdAt: createdAt(),
  },
  (t) => [
    check("completion_rating_check", sql`${t.rating} between 1 and 5`),
    index("completion_idea_done_on_idx").on(t.ideaId, t.doneOn.desc()),
  ],
);

export const photo = pgTable(
  "photo",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ideaId: uuid("idea_id")
      .notNull()
      .references(() => idea.id, { onDelete: "cascade" }),
    completionId: uuid("completion_id").references(() => completion.id, {
      onDelete: "cascade",
    }),
    blobUrl: text("blob_url").notNull(),
    width: integer("width"),
    height: integer("height"),
    uploadedBy: uuid("uploaded_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
  },
  (t) => [index("photo_idea_id_idx").on(t.ideaId)],
);

export const pushSubscription = pgTable("push_subscription", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent"),
  createdAt: createdAt(),
});

export const notificationPref = pgTable("notification_pref", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(true),
  onNewIdea: boolean("on_new_idea").notNull().default(true),
  onCompletion: boolean("on_completion").notNull().default(true),
  onDateRequest: boolean("on_date_request").notNull().default(true),
});

export const dateRequest = pgTable("date_request", {
  id: uuid("id").primaryKey().defaultRandom(),
  ideaId: uuid("idea_id")
    .notNull()
    .references(() => idea.id, { onDelete: "cascade" }),
  fromUser: uuid("from_user")
    .notNull()
    .references(() => user.id),
  toUser: uuid("to_user").references(() => user.id),
  proposedFor: date("proposed_for"),
  message: text("message"),
  createdAt: createdAt(),
});

/* ------------------------------------------------------------------ */
/* Relations                                                           */
/* ------------------------------------------------------------------ */

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const ideaRelations = relations(idea, ({ one, many }) => ({
  author: one(user, { fields: [idea.createdBy], references: [user.id] }),
  categories: many(ideaCategory),
  completions: many(completion),
  photos: many(photo),
}));

export const categoryRelations = relations(category, ({ many }) => ({
  ideas: many(ideaCategory),
}));

export const ideaCategoryRelations = relations(ideaCategory, ({ one }) => ({
  idea: one(idea, { fields: [ideaCategory.ideaId], references: [idea.id] }),
  category: one(category, {
    fields: [ideaCategory.categoryId],
    references: [category.id],
  }),
}));

export const completionRelations = relations(completion, ({ one, many }) => ({
  idea: one(idea, { fields: [completion.ideaId], references: [idea.id] }),
  markedByUser: one(user, {
    fields: [completion.markedBy],
    references: [user.id],
  }),
  photos: many(photo),
}));

export const photoRelations = relations(photo, ({ one }) => ({
  idea: one(idea, { fields: [photo.ideaId], references: [idea.id] }),
  completion: one(completion, {
    fields: [photo.completionId],
    references: [completion.id],
  }),
}));
