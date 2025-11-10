// Catch-all route handler
// This serves the Astro static build for client-side navigation

import { defineEventHandler } from 'h3'

export default defineEventHandler((_event) => {
  // Let Nitro's publicAssets handler serve the static files
  // This is just a fallback that should rarely be hit
  return null
})
