import { createError } from 'h3'
import { removeStudent } from '../../services/student.service'
import { requireNumberParam } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const ok = await removeStudent(id)
  if (!ok) {
    throw createError({ statusCode: 404, statusMessage: 'Étudiant introuvable' })
  }
  return { success: true }
})
