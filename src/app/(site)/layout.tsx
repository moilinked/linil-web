import Script from "next/script"

import { SiteFooter } from "@/components/layout/site-footer"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteThemeProvider } from "@/components/layout/site-theme"
import { Toaster } from "@/components/ui/sonner"
import { getUmamiTracking } from "@/config/umami"
import { AuthProvider } from "@/features/auth/components/auth-provider"
import { getSessionUser } from "@/features/auth/session"
import { ChatLauncher } from "@/features/chat/components/chat-launcher"

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const user = await getSessionUser()
  const umami = getUmamiTracking()

  return (
    <AuthProvider initialUser={user}>
      <SiteThemeProvider>
        <div className="flex flex-col">
          <SiteHeader />
          <main className="flex flex-col">{children}</main>
          <SiteFooter />
          <ChatLauncher />
          <Toaster
            position="top-center"
            visibleToasts={3}
            offset={{ top: "6.5rem" }}
            containerAriaLabel="提示"
            toastOptions={{ closeButtonAriaLabel: "关闭" }}
          />
        </div>
      </SiteThemeProvider>
      <Script defer src={umami.scriptSrc} data-website-id={umami.websiteId} strategy="afterInteractive" />
    </AuthProvider>
  )
}
