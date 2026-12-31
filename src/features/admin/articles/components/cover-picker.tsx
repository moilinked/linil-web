import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Check, Search, Upload, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { fileUrl, listFiles } from "@/features/admin/files/files-api"
import { isPreviewableImage, type FileSummary } from "@/features/admin/files/types"

interface CoverPickerProps {
  disabled: boolean
  currentKey: string
  currentFile: File | null
  onSelect: (selection: File | string) => void
}

export function CoverPicker({ disabled, previewUrl, ...props }: CoverPickerProps & { previewUrl: string }) {
  return (
    <Dialog>
      <DialogTrigger
        id="note-cover"
        disabled={disabled}
        render={<Button type="button" variant="outline" className="w-fit" />}
      >
        <Upload aria-hidden="true" className="size-4" />
        {previewUrl ? "Replace image" : "Choose image"}
      </DialogTrigger>
      {previewUrl && (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt="" className="max-h-72 w-full rounded-lg border object-contain" />
          {!disabled && (
            <button
              type="button"
              aria-label="Remove cover"
              title="Remove cover"
              className="absolute top-2 right-2 grid size-6 cursor-pointer place-items-center rounded-full bg-background/90 text-foreground shadow-sm ring-1 ring-border hover:bg-background focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => props.onSelect("")}
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          )}
        </div>
      )}
      <DialogContent className="flex h-[85dvh] w-[calc(100%-2rem)] flex-col sm:max-w-5xl">
        <DialogTitle className="pr-8">Select image</DialogTitle>
        <DialogDescription className="sr-only">Choose a cover from your files or upload an image.</DialogDescription>
        <PickerBody {...props} />
      </DialogContent>
    </Dialog>
  )
}

function PickerBody({ currentKey, currentFile, onSelect }: Omit<CoverPickerProps, "disabled">) {
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState("")
  const [local, setLocal] = useState(currentFile)
  const [selected, setSelected] = useState<File | string>(currentFile ?? currentKey)
  const [error, setError] = useState("")
  const [dragging, setDragging] = useState(false)

  function chooseFile(file?: File) {
    if (!file) return
    if (!isPreviewableImage(file.name) || file.type === "image/svg+xml") {
      setError("Choose a PNG, JPEG, GIF, WebP, AVIF, BMP, or ICO image.")
      return
    }
    setError("")
    setQuery("")
    setLocal(file)
    setSelected(file)
  }

  return (
    <>
      <div className="relative">
        <Search aria-hidden="true" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search files"
          placeholder="Search files"
          className="rounded-full pl-9"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">
        <div
          className="mb-5 flex flex-col items-center gap-2 rounded-xl border border-dashed border-muted-foreground/60 py-5 text-xs text-muted-foreground data-[dragging=true]:bg-muted"
          data-dragging={dragging}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            chooseFile(event.dataTransfer.files[0])
          }}
        >
          <input
            ref={input}
            hidden
            type="file"
            accept=".png,.jpg,.jpeg,.gif,.webp,.avif,.bmp,.ico"
            onChange={(event) => {
              chooseFile(event.target.files?.[0])
              event.target.value = ""
            }}
          />
          <Button type="button" variant="secondary" className="rounded-full" onClick={() => input.current?.click()}>
            <Upload aria-hidden="true" /> Upload image
          </Button>
          <span>Or drag and drop an image here</span>
          {error && (
            <span role="alert" className="text-destructive">
              {error}
            </span>
          )}
        </div>
        <ImageGrid key={query.trim()} name={query.trim()} local={local} selected={selected} onSelect={setSelected} />
      </div>
      <div className="flex items-center justify-end gap-2 border-t pt-3">
        {selected && (
          <span role="status" className="mr-auto min-w-0 text-xs text-muted-foreground">
            <span className="block truncate">
              {typeof selected === "string" ? selected.split("/").pop() : selected.name}
            </span>
            {typeof selected !== "string" && "Uploads when you save or publish"}
          </span>
        )}
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <DialogClose disabled={!selected} render={<Button type="button" />} onClick={() => onSelect(selected)}>
          Done
        </DialogClose>
      </div>
    </>
  )
}

function ImageGrid({
  name,
  local,
  selected,
  onSelect,
}: {
  name: string
  local: File | null
  selected: File | string
  onSelect: CoverPickerProps["onSelect"]
}) {
  const [images, setImages] = useState<FileSummary[]>([])
  const [after, setAfter] = useState<string>()
  const [next, setNext] = useState<string>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      try {
        let cursor = after
        // The files API also returns documents. Skip pages without any images.
        do {
          const page = await listFiles({ name, after: cursor, sort: "last_modified", order: "desc", signal })
          if (signal.aborted) return
          const batch = page.items.filter((file) => isPreviewableImage(file.name))
          cursor = page.has_next_page && page.end_cursor !== cursor ? page.end_cursor : undefined
          if (batch.length || !cursor) {
            setImages((previous) => [...previous, ...batch])
            setNext(cursor)
            break
          }
        } while (cursor)
      } catch (reason) {
        if (!signal.aborted) setError(reason instanceof Error ? reason.message : "Failed to load images")
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }
    const timer = window.setTimeout(load, name && !after ? 250 : 0)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [name, after, retry])

  const showLocal = local && local.name.toLowerCase().includes(name.toLowerCase())
  return (
    <>
      <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-7 lg:gap-6">
        {showLocal && (
          <ImageTile file={local} name={local.name} active={selected === local} onClick={() => onSelect(local)} />
        )}
        {images.map((image) => (
          <ImageTile
            key={image.key}
            file={image.key}
            name={image.name}
            active={selected === image.key}
            onClick={() => onSelect(image.key)}
          />
        ))}
      </div>
      <div role="status" className="mt-4 text-center text-sm text-muted-foreground">
        {loading ? "Loading images…" : error || (!showLocal && !images.length && "No images found")}
      </div>
      {!loading && (error || next) && (
        <Button
          type="button"
          variant="outline"
          className="mx-auto mt-2 flex"
          onClick={() => {
            setLoading(true)
            setError("")
            if (error) setRetry((value) => value + 1)
            else setAfter(next)
          }}
        >
          {error ? "Retry" : "Load more"}
        </Button>
      )}
    </>
  )
}

function ImageTile({
  file,
  name,
  active,
  onClick,
}: {
  file: string | File
  name: string
  active: boolean
  onClick: () => void
}) {
  const preview = useRef<HTMLImageElement>(null)
  useEffect(() => {
    if (typeof file === "string" || !preview.current) return
    const url = URL.createObjectURL(file)
    preview.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  return (
    <button
      type="button"
      title={name}
      aria-pressed={active}
      onClick={onClick}
      className="group min-w-0 cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="relative block aspect-square overflow-hidden rounded-xl bg-muted/50 shadow-sm ring-1 ring-border group-hover:ring-primary/60 group-aria-pressed:ring-2 group-aria-pressed:ring-primary">
        {typeof file === "string" ? (
          <Image src={fileUrl(file)} alt="" fill unoptimized className="object-contain" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={preview} alt="" className="size-full object-contain" />
        )}
        {active && (
          <Check
            aria-hidden="true"
            className="absolute top-1 right-1 size-5 rounded-full bg-primary p-1 text-primary-foreground"
          />
        )}
      </span>
      <span className="mt-2 block truncate text-xs">{name}</span>
    </button>
  )
}
