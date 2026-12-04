// Drizzle schema: define tables here, then run `npm run db:push` to apply them.
// Schema changes are pushed directly; this project does not use migrations.

import { boolean, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const todos = pgTable(
  "todos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Clerk user ID (from `auth().userId`); every todo belongs to one user.
    userId: text("user_id").notNull(),
    title: text("title").notNull(),
    completed: boolean("completed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  // Todos are always listed per user, newest first.
  (t) => [index("todos_user_id_created_at_idx").on(t.userId, t.createdAt)],
);

export type Todo = typeof todos.$inferSelect;
export type NewTodo = typeof todos.$inferInsert;
