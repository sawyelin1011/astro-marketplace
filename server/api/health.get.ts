import { defineEventHandler } from 'h3'

export default defineEventHandler(async (_event) => {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    runtime: process.env.NODE_ENV || 'development'
  }
})
