import { createError, getQuery } from 'h3'
import { listTroncStudents } from '../../../services/tronc.service'
import { requireNumberParam } from '../../../utils/http'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const query = getQuery(event)
  const data = await listTroncStudents(id, {
    sortBy: (query.sortBy as 'nom' | 'prenom' | 'aleatoire') || 'nom',
    groupByClass: query.groupByClass === '1' || query.groupByClass === 'true',
  })

  if (!data) {
    throw createError({ statusCode: 404, statusMessage: 'Tronc introuvable' })
  }

  return data
})
