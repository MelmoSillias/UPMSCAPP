import { createError } from 'h3'
import { getBase } from '../../services/base.service'
import { requireNumberParam } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const data = await getBase(id)
  if (!data) {
    throw createError({ statusCode: 404, statusMessage: 'Base introuvable' })
  }
  return data
})
