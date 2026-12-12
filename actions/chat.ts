"use server"

import { auth as triggerAuth } from "@trigger.dev/sdk"
import {
  chat,
  defaultStorage,
  type ChatStartSessionParams,
} from "@trigger.dev/sdk/ai"

import { getChat } from "@/queries/chats"
import type { chatAgent } from "@/trigger/chat"

// `chatId` arrives from the browser. Being signed in isn't enough: the caller
// must own this chat, or they could read or write someone else's conversation.
async function assertChatOwner(chatId: string) {
  // getChat requires a session and returns null for chats the user doesn't own.
  if (!(await getChat(chatId))) throw new Error("Chat not found")
}

const start = chat.createStartSessionAction<typeof chatAgent>("chat")
const load = chat.createLoadTranscriptAction(defaultStorage)

/** Creates the chat's session and first run. Idempotent per chat id. */
export async function startChatSession(
  params: ChatStartSessionParams<typeof chatAgent>
) {
  await assertChatOwner(params.chatId)
  return start(params)
}

/** Mints a token scoped to one chat; the transport calls it again on expiry. */
export async function mintChatAccessToken(chatId: string) {
  await assertChatOwner(chatId)
  return triggerAuth.createPublicToken({
    scopes: { read: { sessions: chatId }, write: { sessions: chatId } },
    expirationTime: "1h",
  })
}

/** Reads the chat's saved messages so a reload shows the conversation. */
export async function loadTranscript(params: {
  chatId: string
  limit?: number
}) {
  await assertChatOwner(params.chatId)
  return load(params)
}
