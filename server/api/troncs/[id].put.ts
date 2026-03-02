import { createError, readBody } from 'h3'
import { updateTronc } from '../../services/tronc.service'
import { requireNumberParam } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const body = await readBody<any>(event)
  const updated = await updateTronc(id, {
    ...body,
    classIds: Array.isArray(body.classIds) ? body.classIds.map(Number) : undefined,
  })

  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'Tronc introuvable' })
  }

  return updated
})
