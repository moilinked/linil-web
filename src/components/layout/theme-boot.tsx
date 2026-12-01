"use client"

import { useRef } from "react"
import { useServerInsertedHTML } from "next/navigation"

const themeBootScript =
  '(function(){try{var stored=localStorage.getItem("site-theme");if(stored==="light"||stored==="dark"){var meta=document.querySelector(\'meta[name="color-scheme"]\');if(meta)meta.setAttribute("content",stored)}}catch(e){}if(location.pathname.indexOf("/admin")!==0)document.documentElement.classList.add("site-theme")})()'

export function ThemeBoot() {
  const inserted = useRef(false)

  useServerInsertedHTML(() => {
    if (inserted.current) {
      return null
    }

    inserted.current = true
    return <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
  })

  return null
}
