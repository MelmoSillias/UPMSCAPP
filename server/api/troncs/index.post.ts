import { createError, readBody } from 'h3'
import { createTronc } from '../../services/tronc.service'

export default defineEventHandler(async (event) => {
  const body = await readBody<any>(event)
  if (!body.description || !body.baseId || !body.niveau) {
    throw createError({ statusCode: 400, statusMessage: 'Champs tronc requis' })
  }

  return createTronc({
    description: body.description,
    baseId: Number(body.baseId),
    niveau: body.niveau,
    classIds: Array.isArray(body.classIds) ? body.classIds.map(Number) : [],
  })
})
