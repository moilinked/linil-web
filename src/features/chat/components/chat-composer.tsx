"use client"

import { type KeyboardEvent, type SubmitEvent, useState } from "react"
import {
  ArrowUpIcon,
  Eraser,
  GlobeIcon,
  ImageIcon,
  LoaderCircle,
  PaperclipIcon,
  PlusIcon,
  Square,
  TelescopeIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Textarea } from "@/components/ui/textarea"

interface ComposerProps {
  isAuthenticated: boolean
  isInputLocked: boolean
  isStreaming: boolean
  isClearing: boolean
  canClearConversation: boolean
  onSend: (content: string) => void
  onStop: () => void
  onClear: () => void
}

export function ChatComposer({
  isAuthenticated,
  isInputLocked,
  isStreaming,
  isClearing,
  canClearConversation,
  onSend,
  onStop,
  onClear,
}: ComposerProps) {
  const [input, setInput] = useState("")

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = input.trim()
    if (isInputLocked || isStreaming || !content) return
    onSend(content)
    setInput("")
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (isInputLocked || isStreaming) {
      return
    }

    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="shrink-0">
      <div className="flex w-full flex-col rounded-[20px] bg-muted px-3 py-2.5">
        <Textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isAuthenticated ? "Type a message…" : "Please log in to start a conversation"}
          aria-label="Chat message"
          rows={1}
          className="max-h-40 min-h-12 resize-none border-0 bg-transparent px-0 py-1 text-base leading-6 shadow-none placeholder:text-muted-foreground focus-visible:ring-0 disabled:bg-transparent disabled:opacity-70"
          disabled={isInputLocked}
        />
        <div className="mt-2 flex items-center justify-between">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  size="icon-sm"
                  variant="outline"
                  aria-label="Chat actions"
                  className="size-8 rounded-full border-border bg-background"
                  disabled={isInputLocked}
                />
              }
            >
              <PlusIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="w-44">
              <DropdownMenuItem>
                <PaperclipIcon />
                Add Photos & Files
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <ImageIcon />
                Create Image
              </DropdownMenuItem>
              <DropdownMenuItem>
                <TelescopeIcon />
                Deep Research
              </DropdownMenuItem>
              <DropdownMenuItem>
                <GlobeIcon />
                Web Search
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={!canClearConversation || isInputLocked}
                onClick={onClear}
              >
                {isClearing ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <Eraser />}
                Clear conversation
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {isStreaming ? (
            <Button
              type="button"
              size="icon"
              aria-label="Stop generating"
              className="size-8 cursor-pointer rounded-full bg-primary text-primary-foreground hover:bg-primary-hover"
              onClick={onStop}
            >
              <Square aria-hidden="true" className="size-3.5 fill-current" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              className="size-8 cursor-pointer rounded-full bg-primary text-primary-foreground hover:bg-primary-hover"
              disabled={isInputLocked || !input.trim()}
            >
              <ArrowUpIcon aria-hidden="true" className="size-4" />
            </Button>
          )}
        </div>
      </div>
    </form>
  )
}
