import { getQuery } from 'h3'
import { listTroncs } from '../../services/tronc.service'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const baseId = query.baseId ? Number(query.baseId) : undefined
  return listTroncs(baseId)
})
