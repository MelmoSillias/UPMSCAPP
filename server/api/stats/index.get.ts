import { getQuery } from 'h3'
import { getStats } from '../../services/stats.service'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const baseId = query.baseId ? Number(query.baseId) : undefined
  return getStats(baseId)
})
