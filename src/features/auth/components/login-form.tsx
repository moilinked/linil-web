"use client"

import { type SubmitEvent, useEffect, useId, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/features/auth/auth-context"
import {
  isTurnstileChallengeError,
  TurnstileScript,
  useTurnstileChallenge,
  type TurnstileChallengeError,
} from "@/features/auth/turnstile-challenge"

function challengeMessage(error: TurnstileChallengeError) {
  if (error === "loading") {
    return "Verification is still loading. Please try again."
  }
  if (error === "domain") {
    return "Verification is not allowed on this domain."
  }
  if (error === "expired") {
    return "Verification expired. Please try again."
  }
  if (error === "timeout") {
    return "Verification timed out. Please try again."
  }
  return "Verification failed. Please try again."
}

interface LoginFormProps {
  siteKey: string
  onSuccess?: () => void
}

export function LoginForm({ siteKey, onSuccess }: LoginFormProps) {
  const { login } = useAuth()
  const id = useId()
  const usernameId = `${id}-username`
  const passwordId = `${id}-password`
  const { containerRef, execute } = useTurnstileChallenge(siteKey)
  const submittingRef = useRef(false)
  const loginRef = useRef(login)
  const onSuccessRef = useRef(onSuccess)
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    loginRef.current = login
    onSuccessRef.current = onSuccess
  }, [login, onSuccess])

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submittingRef.current) {
      return
    }

    const formData = new FormData(event.currentTarget)
    const username = String(formData.get("username") ?? "").trim()
    const password = String(formData.get("password") ?? "")
    submittingRef.current = true
    setError("")
    setIsSubmitting(true)
    try {
      const token = await execute()
      await loginRef.current(username, password, token)
      onSuccessRef.current?.()
    } catch (requestError) {
      setError(
        isTurnstileChallengeError(requestError)
          ? challengeMessage(requestError)
          : requestError instanceof Error
            ? requestError.message
            : "Login failed",
      )
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <TurnstileScript />
      <div className="grid gap-2">
        <Label htmlFor={usernameId}>Username</Label>
        <Input
          id={usernameId}
          name="username"
          autoComplete="username"
          placeholder="Enter your username"
          required
          disabled={isSubmitting}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={passwordId}>Password</Label>
        <Input
          id={passwordId}
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          required
          disabled={isSubmitting}
        />
      </div>
      <p className="min-h-5 text-sm text-destructive" role="alert">
        {error}
      </p>
      <div ref={containerRef} />
      <Button type="submit" disabled={isSubmitting || !siteKey} className="w-full">
        {isSubmitting ? "Logging in…" : "Login"}
      </Button>
    </form>
  )
}
