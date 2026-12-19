"use client"

import { useState } from "react"
import Image from "next/image"
import { Check, Download, FileIcon, Link2, Trash2, ZoomIn } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { TableCell, TableRow } from "@/components/ui/table"
import { fileUrl } from "@/features/admin/files/files-api"
import { formatFileSize, isPreviewableImage, type FileSummary } from "@/features/admin/files/types"
import { formatDate } from "@/lib/datetime"

function FileThumbnail({ file, url }: { file: FileSummary; url: string }) {
  const [open, setOpen] = useState(false)
  const previewable = isPreviewableImage(file.name)

  return (
    <>
      <span className="group relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
        {previewable ? (
          <>
            <Image src={url} alt="" width={32} height={32} unoptimized className="size-8 object-cover" />
            <button
              type="button"
              aria-label={`Preview ${file.name}`}
              onClick={() => setOpen(true)}
              className="absolute inset-0 flex items-center justify-center bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
            >
              <ZoomIn aria-hidden="true" className="size-3.5" />
            </button>
          </>
        ) : (
          <FileIcon aria-hidden="true" className="size-4 text-muted-foreground" />
        )}
      </span>
      {previewable ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle className="truncate pr-8">{file.name}</DialogTitle>
              <DialogDescription className="sr-only">Enlarged preview of {file.name}</DialogDescription>
            </DialogHeader>
            <div className="relative h-[min(70vh,720px)] w-full">
              <Image
                src={url}
                alt={file.name}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 768px"
                className="object-contain"
              />
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  )
}

export function FileRow({
  file,
  copied,
  onCopy,
  onDelete,
}: {
  file: FileSummary
  copied: boolean
  onCopy: () => void
  onDelete: () => void
}) {
  const url = fileUrl(file.key)

  return (
    <TableRow>
      <TableCell className="overflow-hidden">
        <div className="flex min-w-0 items-center gap-3">
          <FileThumbnail file={file} url={url} />
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate font-medium hover:underline"
            title={file.name}
          >
            {file.name}
          </a>
        </div>
      </TableCell>
      <TableCell>{formatFileSize(file.size)}</TableCell>
      <TableCell>{formatDate(file.last_modified) || "Unknown date"}</TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1">
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Copy link" onClick={onCopy}>
            {copied ? (
              <Check aria-hidden="true" className="size-4 text-primary" />
            ) : (
              <Link2 aria-hidden="true" className="size-4" />
            )}
          </Button>
          {isPreviewableImage(file.name) ? (
            <Button
              nativeButton={false}
              render={<a href={url} download={file.name} />}
              variant="ghost"
              size="icon-sm"
              aria-label={`Download ${file.name}`}
            >
              <Download aria-hidden="true" className="size-4" />
            </Button>
          ) : null}
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Delete file" onClick={onDelete}>
            <Trash2 aria-hidden="true" className="size-4 text-destructive" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  )
}
