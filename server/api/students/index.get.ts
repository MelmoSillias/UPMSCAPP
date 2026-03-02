import { getQuery } from 'h3'
import { listStudents } from '../../services/student.service'
import { searchStudents } from '../../services/student.service'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const q = query.q ? String(query.q) : undefined
  const baseId = query.baseId ? Number(query.baseId) : undefined
  if (q && q.trim().length >= 2) {
    return searchStudents(q, { baseId })
  }
  const classeId = query.classeId ? Number(query.classeId) : undefined
  const sortBy = (query.sortBy as 'nom' | 'prenom' | 'aleatoire') || 'nom'

  return listStudents({ classeId, sortBy })
})
