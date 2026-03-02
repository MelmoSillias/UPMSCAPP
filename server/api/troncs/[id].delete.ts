import { createError } from 'h3'
import { removeTronc } from '../../services/tronc.service'
import { requireNumberParam } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const ok = await removeTronc(id)
  if (!ok) {
    throw createError({ statusCode: 404, statusMessage: 'Tronc introuvable' })
  }
  return { success: true }
})
