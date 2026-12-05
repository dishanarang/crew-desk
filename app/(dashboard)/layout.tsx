import { formatDistanceToNowStrict } from "date-fns"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { getChats } from "@/queries/bots"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const chats = await getChats()

  return (
    <SidebarProvider>
      <AppSidebar
        chats={chats.map(({ lastMessageAt, ...chat }) => ({
          ...chat,
          // Formatted here so server and client render the same text.
          lastMessageAgo: formatDistanceToNowStrict(lastMessageAt),
        }))}
      />
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  )
}
