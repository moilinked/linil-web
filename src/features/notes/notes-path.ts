export function notesPath({ after, tag }: { after?: string; tag?: string }) {
  const pageSize = 20
  const params = new URLSearchParams({ first: String(pageSize) })
  if (after) {
    params.set("after", after)
  }
  if (tag) {
    params.set("tag", tag)
  }

  return "/api/articles?" + params
}
