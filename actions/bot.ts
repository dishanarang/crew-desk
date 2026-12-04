"use server"

import { auth } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"

import { db } from "@/lib/db"
import { bots, createBotSchema, type Bot } from "@/lib/db/schema"

type CreateBotResult = { bot: Bot } | { error: string }

export async function createBot(input: unknown): Promise<CreateBotResult> {
  // Server Actions are public endpoints: a signed-out caller gets a 401.
  const { userId } = await auth.protect()

  // Re-validate on the server; the form's client-side check can be bypassed.
  const parsed = createBotSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid bot details." }
  }

  const { instructions, ...rest } = parsed.data
  const [bot] = await db
    .insert(bots)
    .values({
      ...rest,
      // Store an empty textarea as "no instructions".
      instructions: instructions || null,
      // The owner always comes from the session, never from the client.
      userId,
    })
    .returning()

  revalidatePath("/")
  return { bot }
}
