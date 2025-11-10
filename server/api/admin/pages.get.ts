import { getPages } from '../../lib/repositories/pages'
import { createDatabase } from '../../lib/database/adapter'
import { defineEventHandler, createError } from 'h3'

export default defineEventHandler(async (_event) => {
  try {
    const db = createDatabase()
    const pages = await getPages(db)
    return pages
  } catch (error) {
    console.error('[api/admin/pages] error', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Internal Server Error'
    })
  }
})
