import { createFileRoute } from '@tanstack/solid-router'
import { checkApi } from '../server/health'

export const Route = createFileRoute('/health_/ready')({
  server: { handlers: { GET: ({ request }) => checkApi('/health/ready', request) } },
})
