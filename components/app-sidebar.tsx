"use client"

import * as React from "react"
import { UserButton } from "@clerk/nextjs"
import { cn } from "cn"
import { PlusIcon, SearchIcon, UsersIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"

import { BotDialog } from "@/components/bot-dialog"
import { ChatAvatar } from "@/components/chat-avatar"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  sidebarMenuButtonVariants,
  useSidebar,
} from "@/components/ui/sidebar"
import type { ChatListItem } from "@/queries/bots"

export type SidebarChat = Omit<ChatListItem, "lastMessageAt"> & {
  /** Relative time of the last message, e.g. "2 days". */
  lastMessageAgo: string
}

function chatHref(chatId: string) {
  return `/chats/${chatId}`
}

export function AppSidebar({ chats }: { chats: SidebarChat[] }) {
  // The dialog lives outside the menu: a closing menu unmounts its items.
  const [botDialogOpen, setBotDialogOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const router = useRouter()
  const pathname = usePathname()
  // Collapsed to icons on desktop; the mobile sheet always shows everything.
  const { state, isMobile } = useSidebar()
  const iconMode = state === "collapsed" && !isMobile

  // Cmd+K on macOS, Ctrl+K elsewhere, toggles chat search.
  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setSearchOpen((open) => !open)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label="Create"
                className="self-end"
              />
            }
          >
            <PlusIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => setBotDialogOpen(true)}>
                <PlusIcon />
                Create new bot
              </DropdownMenuItem>
              <DropdownMenuItem>
                <UsersIcon />
                Create group chat
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <BotDialog open={botDialogOpen} onOpenChange={setBotDialogOpen} />
        {/* Expanded: looks like an Input (its default classes) with the
            button hover. Collapsed: an icon button like the one above. */}
        <Button
          variant={iconMode ? "ghost" : "outline"}
          size={iconMode ? "icon" : "default"}
          aria-label="Search"
          className={cn(
            !iconMode &&
              "h-8 w-full min-w-0 justify-start rounded-lg border border-input bg-transparent px-2.5 py-1 text-base font-normal text-muted-foreground transition-colors md:text-sm dark:bg-input/30"
          )}
          onClick={() => setSearchOpen(true)}
        >
          <SearchIcon data-icon="inline-start" />
          {!iconMode && (
            <>
              Search
              <KbdGroup className="ml-auto">
                <Kbd>⌘</Kbd>
                <Kbd>K</Kbd>
              </KbdGroup>
            </>
          )}
        </Button>
        <CommandDialog
          open={searchOpen}
          onOpenChange={setSearchOpen}
          title="Search chats"
          description="Find a chat by name."
        >
          <Command>
            <CommandInput placeholder="Search chats..." />
            <CommandList>
              <CommandEmpty>No chats found.</CommandEmpty>
              <CommandGroup heading="Chats">
                {chats.map((chat) => (
                  <CommandItem
                    key={chat.id}
                    // Ids keep same-named chats apart; search matches the name.
                    value={chat.id}
                    keywords={[chat.name]}
                    onSelect={() => {
                      setSearchOpen(false)
                      router.push(chatHref(chat.id))
                    }}
                  >
                    <ChatAvatar seed={chat.avatar} className="size-6" />
                    <span className="truncate">{chat.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </CommandDialog>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {chats.map((chat) => {
                const href = chatHref(chat.id)
                const isActive = pathname === href

                return (
                  <SidebarMenuItem key={chat.id}>
                    <SidebarMenuButton
                      size="lg"
                      tooltip={chat.name}
                      isActive={isActive}
                      render={
                        <Link
                          href={href}
                          aria-current={isActive ? "page" : undefined}
                        />
                      }
                    >
                      <ChatAvatar seed={chat.avatar} />
                      <div className="grid min-w-0 flex-1 text-left leading-tight">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate font-medium">
                            {chat.name}
                          </span>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {chat.lastMessageAgo}
                          </span>
                        </div>
                        {chat.lastMessagePreview && (
                          <span className="truncate text-xs text-muted-foreground">
                            {chat.lastMessagePreview}
                          </span>
                        )}
                      </div>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <UserButton
              showName
              appearance={{
                elements: {
                  rootBox: "flex w-full",
                  // Same classes as a large SidebarMenuButton, plus the open state.
                  userButtonTrigger: cn(
                    sidebarMenuButtonVariants({ size: "lg" }),
                    "aria-expanded:bg-sidebar-accent aria-expanded:text-sidebar-accent-foreground"
                  ),
                  userButtonBox: "w-full min-w-0 justify-start",
                  // Clerk renders the name before the avatar; show the avatar first.
                  userButtonAvatarBox: "order-first size-8 rounded-lg",
                  userButtonOuterIdentifier:
                    "truncate ps-0 text-sm font-medium text-inherit",
                },
              }}
            />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
