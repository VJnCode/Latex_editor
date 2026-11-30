import { relations, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* ───────────────────────── Auth (Better Auth core schema) ───────────────────────── */

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  ...timestamps,
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (t) => [index("accounts_user_id_idx").on(t.userId)],
);

export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

/** Storage for Better Auth's built-in rate limiter (auth endpoints). */
export const authRateLimits = pgTable("auth_rate_limits", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* ───────────────────────────────── Application ───────────────────────────────── */

export const visibility = pgEnum("visibility", ["private", "public"]);

export const equations = pgTable(
  "equations",
  {
    id: varchar("id", { length: 21 }).primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 120 }).notNull(),
    latex: text("latex").notNull(),
    displayMode: boolean("display_mode").notNull().default(true),
    visibility: visibility("visibility").notNull().default("private"),
    ...timestamps,
  },
  (t) => [
    index("equations_user_updated_idx").on(t.userId, t.updatedAt.desc(), t.id.desc()),
    index("equations_public_idx")
      .on(t.id)
      .where(sql`${t.visibility} = 'public'`),
  ],
);

/**
 * Immutable content snapshots. A row is written whenever an equation's title, LaTeX or
 * display mode changes, so the full history can be browsed and any version restored.
 */
export const equationRevisions = pgTable(
  "equation_revisions",
  {
    id: varchar("id", { length: 21 }).primaryKey(),
    equationId: varchar("equation_id", { length: 21 })
      .notNull()
      .references(() => equations.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    title: varchar("title", { length: 120 }).notNull(),
    latex: text("latex").notNull(),
    displayMode: boolean("display_mode").notNull(),
    /** Optional human-readable reason, e.g. "Restored from version 3". */
    message: varchar("message", { length: 200 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("equation_revisions_equation_version_idx").on(t.equationId, t.version)],
);

/** Fixed-window counters for the public REST API rate limiter. */
export const apiRateLimits = pgTable("api_rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  equations: many(equations),
}));

export const equationsRelations = relations(equations, ({ one, many }) => ({
  owner: one(users, { fields: [equations.userId], references: [users.id] }),
  revisions: many(equationRevisions),
}));

export const equationRevisionsRelations = relations(equationRevisions, ({ one }) => ({
  equation: one(equations, {
    fields: [equationRevisions.equationId],
    references: [equations.id],
  }),
}));

export type Equation = typeof equations.$inferSelect;
export type NewEquation = typeof equations.$inferInsert;
export type EquationRevision = typeof equationRevisions.$inferSelect;
