import { getIntegrationSettings } from '../../lib/repositories/integrations'
import { createDatabase } from '../../lib/database/adapter'
import { defineEventHandler, createError } from 'h3'

export default defineEventHandler(async (_event) => {
  try {
    const db = createDatabase()
    const config = await getIntegrationSettings(db)
    return config
  } catch (error) {
    console.error('[api/admin/config] error', error)
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Internal Server Error'
    })
  }
})
