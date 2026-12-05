import { formatDistanceToNowStrict } from "date-fns"
import { cookies } from "next/headers"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { getChats } from "@/queries/bots"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [chats, cookieStore] = await Promise.all([getChats(), cookies()])
  // Written by SidebarProvider on every toggle (SIDEBAR_COOKIE_NAME in
  // components/ui/sidebar.tsx). No cookie yet means open.
  const sidebarOpen = cookieStore.get("sidebar_state")?.value !== "false"

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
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
