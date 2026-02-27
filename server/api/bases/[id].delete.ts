import { createError } from 'h3'
import { requireNumberParam } from '../../utils/http'
import { removeBase } from '../../services/base.service'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const ok = await removeBase(id)
  if (!ok) {
    throw createError({ statusCode: 404, statusMessage: 'Base introuvable' })
  }
  return { success: true }
})
