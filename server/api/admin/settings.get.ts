import { getSettings } from '../../lib/repositories/settings'
import { createDatabase } from '../../lib/database/adapter'
import { defineEventHandler, createError } from 'h3'

export default defineEventHandler(async (_event) => {
  try {
    const db = createDatabase()
    const settings = await getSettings(db)
    return settings
  } catch (error) {
    console.error('[api/admin/settings] error', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Internal Server Error'
    })
  }
})
