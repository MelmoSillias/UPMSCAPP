import { createError, readBody } from 'h3'
import { createBase } from '../../services/base.service'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ description?: string }>(event)
  if (!body.description?.trim()) {
    throw createError({ statusCode: 400, statusMessage: 'description requise' })
  }
  return createBase(body.description.trim())
})
