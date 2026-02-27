import { getQuery } from 'h3'
import { listStudents } from '../../services/student.service'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const classeId = query.classeId ? Number(query.classeId) : undefined
  const sortBy = (query.sortBy as 'nom' | 'prenom' | 'aleatoire') || 'nom'

  return listStudents({ classeId, sortBy })
})
