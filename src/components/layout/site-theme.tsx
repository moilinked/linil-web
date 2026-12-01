"use client"

import { useLayoutEffect, type ReactNode } from "react"
import { Moon, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"

const storageKey = "site-theme"

function readStoredTheme(): "light" | "dark" | null {
  try {
    const value = localStorage.getItem(storageKey)
    return value === "light" || value === "dark" ? value : null
  } catch {
    return null
  }
}

function systemTheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

function applyColorSchemeMeta(content: string) {
  document.querySelector('meta[name="color-scheme"]')?.setAttribute("content", content)
}

function applyStoredTheme() {
  const stored = readStoredTheme()
  applyColorSchemeMeta(stored ?? "light dark")
}

export function SiteThemeProvider({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    document.documentElement.classList.add("site-theme")
    applyStoredTheme()

    function onStorage(event: StorageEvent) {
      if (event.key !== storageKey) {
        return
      }
      applyStoredTheme()
    }

    window.addEventListener("storage", onStorage)
    return () => {
      document.documentElement.classList.remove("site-theme")
      window.removeEventListener("storage", onStorage)
    }
  }, [])

  return children
}

export function SiteThemeToggle() {
  function toggleTheme() {
    const rendered = readStoredTheme() ?? systemTheme()
    const target = rendered === "dark" ? "light" : "dark"
    const system = systemTheme()

    try {
      if (target === system) {
        localStorage.removeItem(storageKey)
      } else {
        localStorage.setItem(storageKey, target)
      }
    } catch {
      // Preference stays for this page view when storage is unavailable.
    }

    applyColorSchemeMeta(target === system ? "light dark" : target)
  }

  return (
    <Button type="button" variant="ghost" size="icon" onClick={toggleTheme}>
      <span className="theme-when-dark">
        <Moon aria-hidden="true" />
        <span className="sr-only">切换到浅色主题</span>
      </span>
      <span className="theme-when-light">
        <Sun aria-hidden="true" />
        <span className="sr-only">切换到深色主题</span>
      </span>
    </Button>
  )
}
