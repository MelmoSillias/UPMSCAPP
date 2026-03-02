import { getQuery } from 'h3'
import { listClasses } from '../../services/class.service'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const baseId = query.baseId ? Number(query.baseId) : undefined
  return listClasses(baseId)
})
