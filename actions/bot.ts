"use server"

import { auth } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"

import { db } from "@/lib/db"
import {
  bots,
  chatMembers,
  chats,
  createBotSchema,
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
