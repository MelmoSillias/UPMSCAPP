import { createError, readBody } from 'h3'
import { createClasse } from '../../services/class.service'

export default defineEventHandler(async (event) => {
  const body = await readBody<any>(event)
  if (!body.description || !body.niveau || !body.filiere || !body.baseId) {
    throw createError({ statusCode: 400, statusMessage: 'Champs classe requis' })
  }
  return createClasse(
    {
      description: body.description,
      niveau: body.niveau,
      filiere: body.filiere,
      baseId: Number(body.baseId),
    },
    body.studentsText || '',
    body.nameFormat || 'nom_prenom',
  )
})
