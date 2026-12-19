"use client"

import { memo, useEffect, useEffectEvent, useState } from "react"
import { LoaderCircle } from "lucide-react"

import { MessageScrollerItem } from "@/components/ui/message-scroller"
import { ChatMarkdown } from "@/features/chat/components/chat-markdown"
import type { ChatMessage } from "@/features/chat/types"
import { cn } from "@/lib/utils"

// Bound full Markdown parses during streaming. The final row renders the complete response immediately.
function StreamingMarkdown({ content }: { content: string }) {
  const [preview, setPreview] = useState(content)
  const refresh = useEffectEvent(() => setPreview(content))
  useEffect(() => {
    const timer = window.setInterval(() => refresh(), 150)
    return () => window.clearInterval(timer)
  }, [])
  return <ChatMarkdown content={preview} className="text-foreground" />
}

interface ChatMessageRowProps {
  message: ChatMessage
  isStreaming?: boolean
  status?: string
}

// Only the streaming row receives changing props, so the rest of the transcript stays mounted as-is.
export const ChatMessageRow = memo(function ChatMessageRow({ message, isStreaming, status }: ChatMessageRowProps) {
  const isUser = message.role === "user"
  const isWaiting = !isUser && isStreaming && !message.content

  return (
    <MessageScrollerItem messageId={message.id} scrollAnchor={isUser}>
      <article className={cn("flex w-full items-start", isUser && "justify-end", isWaiting && "justify-center")}>
        {isUser ? (
          <div className="max-w-[85%] rounded-[20px] bg-primary px-4 py-2.5 text-sm leading-6 whitespace-pre-wrap text-primary-foreground">
            {message.content}
          </div>
        ) : isWaiting ? (
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            {status || "Thinking…"}
          </div>
        ) : (
          <div className="flex max-w-[85%] flex-col gap-2">
            {isStreaming ? (
              <StreamingMarkdown content={message.content} />
            ) : message.content ? (
              <ChatMarkdown content={message.content} className="text-foreground" />
            ) : null}
          </div>
        )}
      </article>
    </MessageScrollerItem>
  )
})
