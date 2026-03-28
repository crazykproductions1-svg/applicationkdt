import { pgTable, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const codeStatusEnum = pgEnum("code_status", ["unused", "used"]);
export const applicationStatusEnum = pgEnum("application_status", ["pending", "reviewed"]);

export const accessCodesTable = pgTable("access_codes", {
  code: text("code").primaryKey(),
  status: codeStatusEnum("status").notNull().default("unused"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  usedAt: timestamp("used_at"),
});

export const applicationsTable = pgTable("applications", {
  id: text("id").primaryKey(),
  code: text("code").notNull().references(() => accessCodesTable.code),
  fullName: text("full_name").notNull(),
  age: integer("age").notNull(),
  country: text("country").notNull(),
  stateRegion: text("state_region").notNull(),
  whyJoin: text("why_join").notNull(),
  experience: text("experience"),
  submittedAt: timestamp("submitted_at").notNull().defaultNow(),
  status: applicationStatusEnum("status").notNull().default("pending"),
  confirmationNumber: text("confirmation_number").notNull(),
});

export const insertAccessCodeSchema = createInsertSchema(accessCodesTable);
export const insertApplicationSchema = createInsertSchema(applicationsTable);

export type AccessCode = typeof accessCodesTable.$inferSelect;
export type InsertAccessCode = typeof accessCodesTable.$inferInsert;
export type Application = typeof applicationsTable.$inferSelect;
export type InsertApplication = typeof applicationsTable.$inferInsert;
