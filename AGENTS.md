<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

After making changes, run `pnpm lint` and fix all errors.

## Shared project rules

At the start of every task, read and follow all `.mdc` files in
[`.cursor/rules/`](.cursor/rules/) with `alwaysApply: true`. These files are
the source of truth for all agents working in this repository.

- [Commit messages](.cursor/rules/commit-message.mdc) — Commit only on explicit
  request. Use a single English Gitmoji line. For message suggestions, return
  only one plain text code block per message. Follow the file's authorship and
  trailer rules.
- [Tailwind classes](.cursor/rules/tailwind-classes.mdc) — Use canonical Tailwind
  CSS v4 utilities and existing design tokens for new classes. Preserve existing
  classes unless the user explicitly requests a rewrite.
