import { createError } from 'h3'
import { getTronc } from '../../services/tronc.service'
import { requireNumberParam } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const data = await getTronc(id)
  if (!data) {
    throw createError({ statusCode: 404, statusMessage: 'Tronc introuvable' })
  }
  return data
})
