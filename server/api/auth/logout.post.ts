import { clearJWTCookie } from '../../lib/auth/jwt'

export default defineEventHandler(async (event) => {
  try {
    // Clear JWT cookie
    clearJWTCookie(event)

    return {
      success: true
    }
  } catch (error) {
    console.error('[auth/logout] error', error)
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Internal Server Error'
    })
  }
})