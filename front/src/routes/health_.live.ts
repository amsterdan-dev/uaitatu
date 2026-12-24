import { createFileRoute } from '@tanstack/solid-router'
import { live } from '../server/health'

export const Route = createFileRoute('/health_/live')({
  server: { handlers: { GET: () => live() } },
})
