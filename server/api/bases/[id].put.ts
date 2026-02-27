import { createError, readBody } from 'h3'
import { requireNumberParam } from '../../utils/http'
import { updateBase } from '../../services/base.service'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const body = await readBody<{ description?: string }>(event)
  if (!body.description?.trim()) {
    throw createError({ statusCode: 400, statusMessage: 'description requise' })
  }

  const updated = await updateBase(id, body.description.trim())
  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'Base introuvable' })
  }
  return updated
})
