import "server-only"

import { auth } from "@clerk/nextjs/server"
import { and, asc, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { chatMembers, chats, type Bot } from "@/lib/db/schema"

export type ChatBot = Pick<
  Bot,
  "id" | "name" | "avatar" | "job" | "instructions"
>

export type ChatDetail = {
  id: string
  name: string
  /** Direct chats have one bot. Group chats use their first bot for now. */
  bot: ChatBot
}

/** One of the signed-in user's chats, or null if it isn't theirs or doesn't exist. */
export async function getChat(chatId: string): Promise<ChatDetail | null> {
  // Scope the read to the session's user; signed-out callers are redirected.
  const { userId } = await auth.protect()

  const chat = await db.query.chats.findFirst({
    // Matching on userId too keeps other users' chats out of reach.
    where: and(eq(chats.id, chatId), eq(chats.userId, userId)),
    columns: { id: true, name: true },
    with: {
      members: {
        orderBy: asc(chatMembers.joinedAt),
        limit: 1,
        with: {
          bot: {
            columns: {
              id: true,
              name: true,
              avatar: true,
              job: true,
              instructions: true,
            },
          },
        },
      },
    },
  })

  const bot = chat?.members[0]?.bot
  // A chat whose bots were all deleted has no face or name to show.
  if (!chat || !bot) return null

  return { id: chat.id, name: chat.name ?? bot.name, bot }
}
