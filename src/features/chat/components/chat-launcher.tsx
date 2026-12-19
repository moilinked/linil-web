"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import { MessageSquare } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { ChatPanel } from "@/features/chat/components/chat-panel"

export function ChatLauncher() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [hasOpened, setHasOpened] = useState(false)

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setHasOpened(true)
    }
    setOpen(nextOpen)
  }

  if (pathname === "/chat" || pathname.startsWith("/chat/")) {
    return null
  }

  return (
    <>
      <Button
        type="button"
        size="icon-lg"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="chat-launcher-panel"
        aria-label="Open chat"
        className="fixed bottom-16 left-4 z-40 size-12 rounded-full shadow-(--shadow-panel) hover:bg-primary-hover"
        onClick={() => handleOpenChange(true)}
      >
        <MessageSquare aria-hidden="true" className="size-5" />
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          id="chat-launcher-panel"
          showCloseButton={false}
          overlayClassName="bg-black/30"
          className="fixed top-15! right-0! bottom-0! left-0! z-50 flex h-[calc(100dvh-3.75rem)]! w-full! max-w-none! translate-x-0! translate-y-0! flex-col gap-0 overflow-hidden rounded-none border-0 bg-transparent p-0! shadow-none ring-0 sm:top-auto! sm:right-auto! sm:bottom-32! sm:left-4! sm:h-[min(36rem,calc(100dvh-10rem))]! sm:w-[min(26rem,calc(100vw-2rem))]! sm:max-w-none!"
        >
          <DialogTitle className="sr-only">Chat</DialogTitle>
          <DialogDescription className="sr-only">Chat with the site assistant.</DialogDescription>
          {hasOpened ? (
            <ChatPanel
              className="h-full min-h-0 px-0! pb-0! sm:px-0! [&_form]:px-0 [&_form>div]:rounded-b-none! [&_textarea]:px-3!"
              panelClassName="max-sm:rounded-b-none p-0! sm:p-0!"
              onClose={() => handleOpenChange(false)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}
