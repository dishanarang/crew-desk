"use server"

import { auth } from "@clerk/nextjs/server"
import { and, eq, inArray } from "drizzle-orm"
import { revalidatePath } from "next/cache"

import { db } from "@/lib/db"
import {
  bots,
  chatMembers,
  chats,
  createBotSchema,
  insertBotSchema,
  updateBotSchema,
  type Bot,
  type Chat,
} from "@/lib/db/schema"

type CreateBotResult = { bot: Bot; chat: Chat } | { error: string }

export async function createBot(input: unknown): Promise<CreateBotResult> {
  // Server Actions are public endpoints: a signed-out caller gets a 401.
  const { userId } = await auth.protect()

  // Re-validate on the server; the form's client-side check can be bypassed.
  const parsed = createBotSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid bot details." }
  }

  const { instructions, ...rest } = parsed.data

  // Every new bot starts with a direct chat. One transaction, so a failure
  // leaves no bot without its chat (or chat without its member).
  const { bot, chat } = await db.transaction(async (tx) => {
    const [bot] = await tx
      .insert(bots)
      .values({
        ...rest,
        // Store an empty textarea as "no instructions".
        instructions: instructions || null,
        // The owner always comes from the session, never from the client.
        userId,
      })
      .returning()

    // Direct chats have no name of their own; they show the bot's name.
    const [chat] = await tx
      .insert(chats)
      .values({ userId, kind: "direct" })
      .returning()

    await tx.insert(chatMembers).values({ chatId: chat.id, botId: bot.id })

    return { bot, chat }
  })

  revalidatePath("/")
  return { bot, chat }
}

type UpdateBotResult = { bot: Bot } | { error: string }

export async function updateBot(
  botId: unknown,
  input: unknown
): Promise<UpdateBotResult> {
  // Server Actions are public endpoints: a signed-out caller gets a 401.
  const { userId } = await auth.protect()

  const parsedId = insertBotSchema.shape.id.unwrap().safeParse(botId)
  if (!parsedId.success) return { error: "Couldn't find that bot." }

  // Re-validate on the server; the form's client-side check can be bypassed.
  const parsed = updateBotSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid bot details." }
  }

  const { instructions, ...rest } = parsed.data

  const [bot] = await db
    .update(bots)
    // Store an empty textarea as "no instructions".
    .set({ ...rest, instructions: instructions || null })
    // Matching on the owner means nobody can edit another user's bot.
    .where(and(eq(bots.id, parsedId.data), eq(bots.userId, userId)))
    .returning()

  if (!bot) return { error: "Couldn't find that bot." }

  // The name and face show in the sidebar on every dashboard page.
  revalidatePath("/", "layout")
  return { bot }
}

type DeleteBotResult = { bot: Bot } | { error: string }

export async function deleteBot(botId: unknown): Promise<DeleteBotResult> {
  // Server Actions are public endpoints: a signed-out caller gets a 401.
  const { userId } = await auth.protect()

  const parsedId = insertBotSchema.shape.id.unwrap().safeParse(botId)
  if (!parsedId.success) return { error: "Couldn't find that bot." }

  const bot = await db.transaction(async (tx) => {
    // Matching on the owner means nobody can delete another user's bot.
    const owned = and(eq(bots.id, parsedId.data), eq(bots.userId, userId))
    const [found] = await tx.select({ id: bots.id }).from(bots).where(owned)
    if (!found) return null

    // Its direct chats would be left with no members, so they go too. This
    // runs first: deleting the bot cascades the membership rows it relies on.
    await tx
      .delete(chats)
      .where(
        and(
          eq(chats.userId, userId),
          eq(chats.kind, "direct"),
          inArray(
            chats.id,
            tx
              .select({ id: chatMembers.chatId })
              .from(chatMembers)
              .where(eq(chatMembers.botId, found.id))
          )
        )
      )

    // Group chats keep their other bots; this bot's memberships cascade.
    const [bot] = await tx.delete(bots).where(owned).returning()
    return bot
  })

  if (!bot) return { error: "Couldn't find that bot." }

  revalidatePath("/", "layout")
  return { bot }
}
