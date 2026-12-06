import { MonitorIcon } from "lucide-react"

import { BotDialog } from "@/components/bot-dialog"
import { ChatAvatar } from "@/components/chat-avatar"
import { Button } from "@/components/ui/button"
import type { ChatBot } from "@/queries/chats"

type ChatHeaderProps = {
  name: string
  /** The bot shown in the header; clicking it opens its settings. */
  bot: ChatBot
}

export function ChatHeader({ name, bot }: ChatHeaderProps) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
      <BotDialog
        bot={bot}
        trigger={
          <Button variant="ghost" className="-ml-2 min-w-0 px-2">
            <ChatAvatar seed={bot.avatar} className="size-6" />
            <span className="truncate">{name}</span>
          </Button>
        }
      />
      {/* Not wired up yet. */}
      <Button
        variant="ghost"
        size="icon"
        aria-label="Desktop"
        className="ml-auto"
      >
        <MonitorIcon />
      </Button>
    </header>
  )
}
