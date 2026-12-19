"use client"

import { useState } from "react"
import Image from "next/image"
import { StickyNote } from "lucide-react"
import { fileUrl } from "@/lib/file-url"

export function NoteCover({ fileKey, grid = false }: { fileKey: string; grid?: boolean }) {
  const [failed, setFailed] = useState(false)
  const visible = fileKey && !failed
  if (!visible && !grid) return null
  return (
    <div
      className={
        grid
          ? "relative aspect-16/10 bg-muted"
          : "relative hidden aspect-square w-28 shrink-0 overflow-hidden rounded-xl bg-muted sm:block"
      }
    >
      {visible ? (
        <Image
          src={fileUrl(fileKey)}
          alt=""
          fill
          unoptimized
          sizes={grid ? "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" : "112px"}
          className="object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <StickyNote aria-hidden="true" className="size-8" />
        </div>
      )}
    </div>
  )
}
