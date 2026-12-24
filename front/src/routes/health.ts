import { createFileRoute } from '@tanstack/solid-router'
import { checkApi } from '../server/health'

export const Route = createFileRoute('/health')({
  server: { handlers: { GET: ({ request }) => checkApi('/health', request) } },
})
