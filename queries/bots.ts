import "server-only"

import { auth } from "@clerk/nextjs/server"
import { asc, desc, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { chatMembers, chats } from "@/lib/db/schema"

export type ChatListItem = {
  id: string
  name: string
  avatar: string
  lastMessagePreview: string | null
  lastMessageAt: Date
}

/** The signed-in user's chats, most recent first, each with its bot's face. */
export async function getChats(): Promise<ChatListItem[]> {
  // Scope every read to the session's user; signed-out callers are redirected.
  const { userId } = await auth.protect()

  const rows = await db.query.chats.findMany({
    where: eq(chats.userId, userId),
    orderBy: desc(chats.lastMessageAt),
    columns: {
      id: true,
      name: true,
      lastMessagePreview: true,
      lastMessageAt: true,
    },
    with: {
      // Direct chats have one bot. Group chats use their first bot for now.
      members: {
        orderBy: asc(chatMembers.joinedAt),
        limit: 1,
        with: { bot: { columns: { name: true, avatar: true } } },
      },
    },
  })

  return rows.flatMap(({ members, ...chat }) => {
    const bot = members[0]?.bot
    // A chat whose bots were all deleted has no face or name to show.
    if (!bot) return []
    return {
      id: chat.id,
      name: chat.name ?? bot.name,
      avatar: bot.avatar,
      lastMessagePreview: chat.lastMessagePreview,
      lastMessageAt: chat.lastMessageAt,
    }
  })
}
