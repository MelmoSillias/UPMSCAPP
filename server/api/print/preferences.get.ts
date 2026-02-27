import { createError, getQuery } from 'h3'
import { getPrintPreference } from '../../services/print.service'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  if (!query.listType || !query.targetType || !query.targetId) {
    throw createError({ statusCode: 400, statusMessage: 'Paramètres requis' })
  }

  const options = await getPrintPreference(
    query.listType as any,
    query.targetType as any,
    Number(query.targetId),
  )

  return { options }
})
