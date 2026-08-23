import { pgTable, serial, text, timestamp, integer, boolean, doublePrecision } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role", { enum: ["STUDENT", "STAFF", "ADMIN"] }).notNull().default("STUDENT"),
  name: text("name").notNull(),
  specialty: text("specialty"),
  isAvailable: boolean("is_available").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const userFlags = pgTable("user_flags", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const incidents = pgTable("incidents", {
  id: text("id").primaryKey(), // e.g., CF-1042
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  location: text("location").notNull(),
  severity: text("severity", { enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] }).notNull(),
  safetyRisk: text("safety_risk", { enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] }).notNull(),
  priorityScore: integer("priority_score").notNull(),
  priorityReasons: text("priority_reasons").notNull(), // JSON string
  status: text("status", { enum: ["REPORTED", "AI ANALYZED", "VERIFIED", "ASSIGNED", "IN PROGRESS", "RESOLVED", "CLOSED"] }).notNull().default("REPORTED"),
  assignedTo: integer("assigned_to").references(() => users.id),
  resolutionNotes: text("resolution_notes"),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at"),
});

export const complaints = pgTable("complaints", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  description: text("description").notNull(),
  location: text("location"),
  imageUrl: text("image_url"),
  
  // AI Extracted fields
  aiCategory: text("ai_category"),
  aiObject: text("ai_object"),
  aiLocation: text("ai_location"),
  aiProblem: text("ai_problem"),
  aiDuration: text("ai_duration"),
  aiSafetyRisk: text("ai_safety_risk"),
  aiSeverity: text("ai_severity"),
  aiLat: doublePrecision("ai_lat"),
  aiLng: doublePrecision("ai_lng"),

  incidentId: text("incident_id").references(() => incidents.id), // If merged
  
  status: text("status").notNull().default("PENDING_ANALYSIS"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  complaints: many(complaints),
  assignedIncidents: many(incidents),
  flags: many(userFlags),
}));

export const userFlagsRelations = relations(userFlags, ({ one }) => ({
  user: one(users, {
    fields: [userFlags.userId],
    references: [users.id],
  }),
}));

export const complaintsRelations = relations(complaints, ({ one }) => ({
  user: one(users, {
    fields: [complaints.userId],
    references: [users.id],
  }),
  incident: one(incidents, {
    fields: [complaints.incidentId],
    references: [incidents.id],
  }),
}));

export const incidentsRelations = relations(incidents, ({ one, many }) => ({
  assignee: one(users, {
    fields: [incidents.assignedTo],
    references: [users.id],
  }),
  complaints: many(complaints),
}));
