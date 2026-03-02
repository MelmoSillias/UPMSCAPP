import { createError } from 'h3'
import { swapStudentName } from '../../../services/student.service'
import { requireNumberParam } from '../../../utils/http'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const updated = await swapStudentName(id)
  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'Étudiant introuvable' })
  }
  return updated
})
