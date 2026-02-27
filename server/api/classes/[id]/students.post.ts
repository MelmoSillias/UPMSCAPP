import { createError, readBody } from 'h3'
import { addStudentsToClasse } from '../../../services/class.service'
import { requireNumberParam } from '../../../utils/http'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const body = await readBody<{ studentsText?: string; nameFormat?: 'nom_prenom' | 'prenom_nom' }>(event)
  if (!body.studentsText?.trim()) {
    throw createError({ statusCode: 400, statusMessage: 'studentsText requis' })
  }
  return addStudentsToClasse(id, body.studentsText, body.nameFormat || 'nom_prenom')
})
