import { notFound } from "next/navigation"

import { Chat } from "@/components/chat"
import { ChatHeader } from "@/components/chat-header"
import { getChat } from "@/queries/chats"

export default async function Page(props: PageProps<"/chats/[chatId]">) {
  const { chatId } = await props.params
  const chat = await getChat(chatId)
  // Missing and someone else's chat look the same: a 404.
  if (!chat) notFound()

  return (
    <div className="flex h-svh flex-col">
      <ChatHeader name={chat.name} bot={chat.bot} />
      {/* Keyed so switching chats starts with a fresh input and message list. */}
      <Chat key={chat.id} chatId={chat.id} />
    </div>
  )
}
